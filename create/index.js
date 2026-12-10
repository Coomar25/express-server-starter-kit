#!/usr/bin/env node
/**
 * create-express-server-starter-kit
 *
 *   npm create express-server-starter-kit@latest my-api
 *   npm create express-server-starter-kit@latest my-api -- --skip-install --skip-git
 *
 * Copies the template, names the project, creates .env with a fresh
 * JWT_SECRET, runs `git init` and installs dependencies.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  cpSync,
  existsSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

const TEMPLATE_DIR = join(import.meta.dirname, "template");
const SELF = JSON.parse(readFileSync(join(import.meta.dirname, "package.json"), "utf8"));
const DEFAULT_NAME = "my-api";

/** npm never publishes .gitignore, so the template stores it under another name. */
const RENAME = { _gitignore: ".gitignore" };

// ── Output helpers ────────────────────────────────────────────────────────────
const useColor = Boolean(process.stdout.isTTY) && !process.env.NO_COLOR;
const paint = (code) => (text) => (useColor ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = paint(1);
const dim = paint(2);
const red = paint(31);
const green = paint(32);
const yellow = paint(33);
const cyan = paint(36);

class CliError extends Error {}

const USAGE = `
${bold("Usage")}
  npm create express-server-starter-kit@latest ${cyan("<project-name>")} ${dim("[-- options]")}
  npx create-express-server-starter-kit ${cyan("<project-name>")} ${dim("[options]")}

${bold("Options")}
  --skip-install   Don't install dependencies
  --skip-git       Don't run git init
  -h, --help       Show this help
  -v, --version    Show the version

${bold("Example")}
  npm create express-server-starter-kit@latest my-api
`;

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Suggests a valid npm package name for an invalid one ("My API!" → "my-api"). */
function toPackageName(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9._~-]/g, "")
    .replace(/^[._]+/, "");
}

function isValidPackageName(name) {
  return name.length > 0 && name.length <= 214 && /^[a-z0-9][a-z0-9._~-]*$/.test(name);
}

function isEmptyDir(dir) {
  return !existsSync(dir) || readdirSync(dir).length === 0;
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, data) {
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
}

function run(command, args, cwd, { quiet = false } = {}) {
  return spawnSync(command, args, {
    cwd,
    stdio: quiet ? "ignore" : "inherit",
    shell: process.platform === "win32",
  });
}

/** The package manager that launched us (npm / pnpm / yarn / bun). */
function detectPackageManager() {
  const agent = process.env.npm_config_user_agent ?? "";
  for (const pm of ["pnpm", "yarn", "bun"]) {
    if (agent.startsWith(pm)) return pm;
  }
  return "npm";
}

async function askProjectName() {
  if (!process.stdin.isTTY) return DEFAULT_NAME;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const answer = await rl.question(
      `${bold("Project name:")} ${dim(`(${DEFAULT_NAME})`)} `,
    );
    return answer.trim() || DEFAULT_NAME;
  } finally {
    rl.close();
  }
}

// ── Steps ─────────────────────────────────────────────────────────────────────

function copyTemplate(targetDir) {
  if (!existsSync(TEMPLATE_DIR)) {
    throw new CliError(
      "The template is missing from this package. Please report this issue.",
    );
  }
  cpSync(TEMPLATE_DIR, targetDir, { recursive: true });
  for (const [from, to] of Object.entries(RENAME)) {
    const source = join(targetDir, from);
    if (existsSync(source)) renameSync(source, join(targetDir, to));
  }
}

function renameProject(targetDir, projectName) {
  const pkgPath = join(targetDir, "package.json");
  const pkg = readJson(pkgPath);
  pkg.name = projectName;
  pkg.version = "0.1.0";
  delete pkg.description;
  writeJson(pkgPath, pkg);

  const lockPath = join(targetDir, "package-lock.json");
  if (existsSync(lockPath)) {
    const lock = readJson(lockPath);
    lock.name = projectName;
    lock.version = "0.1.0";
    if (lock.packages?.[""]) {
      lock.packages[""].name = projectName;
      lock.packages[""].version = "0.1.0";
    }
    writeJson(lockPath, lock);
  }
}

/** .env from .env.example, with a freshly generated JWT secret. */
function createEnvFile(targetDir) {
  const example = join(targetDir, ".env.example");
  if (!existsSync(example)) return false;
  const secret = randomBytes(48).toString("base64url");
  const content = readFileSync(example, "utf8").replace(
    /^JWT_SECRET=.*$/m,
    `JWT_SECRET=${secret}`,
  );
  writeFileSync(join(targetDir, ".env"), content);
  return true;
}

/** Returns a note for the summary, or undefined when the repo was created. */
function initGit(targetDir) {
  if (run("git", ["--version"], targetDir, { quiet: true }).status !== 0) {
    return "git is not installed: run `git init` later (the pre-commit hook needs it)";
  }
  const inside = run("git", ["rev-parse", "--is-inside-work-tree"], targetDir, {
    quiet: true,
  });
  if (inside.status === 0) {
    return "created inside an existing git repository: skipped `git init`";
  }
  if (run("git", ["init", "-q", "-b", "main"], targetDir, { quiet: true }).status !== 0) {
    return "`git init` failed: run it yourself";
  }
  return undefined;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        help: { type: "boolean", short: "h" },
        version: { type: "boolean", short: "v" },
        "skip-install": { type: "boolean" },
        "skip-git": { type: "boolean" },
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message.split(".")[0] : String(error);
    throw new CliError(`${message}.\n${USAGE}`);
  }
  const { values, positionals } = parsed;

  if (values.help) {
    console.log(USAGE);
    return;
  }
  if (values.version) {
    console.log(SELF.version);
    return;
  }

  const input = positionals[0] ?? (await askProjectName());
  const targetDir = resolve(input);
  const folderName = basename(targetDir);
  // npm package names can't contain capitals, but "MyApi" → "myapi" is harmless
  const projectName = folderName.toLowerCase();
  const displayDir = relative(process.cwd(), targetDir) || ".";

  if (!isValidPackageName(projectName)) {
    const suggestion = toPackageName(folderName);
    throw new CliError(
      `"${folderName}" can't be used as a project name. Use lowercase letters, numbers and dashes` +
        (isValidPackageName(suggestion) && suggestion !== projectName
          ? `, e.g. ${suggestion}.`
          : `, e.g. ${DEFAULT_NAME}.`),
    );
  }
  if (!isEmptyDir(targetDir)) {
    throw new CliError(`The folder "${displayDir}" already exists and is not empty.`);
  }

  console.log(`\n${bold("Creating")} ${cyan(projectName)} in ${dim(targetDir)}\n`);
  const notes = [];

  copyTemplate(targetDir);
  renameProject(targetDir, projectName);
  console.log(`${green("✔")} Copied the template`);

  if (createEnvFile(targetDir)) {
    console.log(`${green("✔")} Created .env with a new JWT_SECRET`);
  }

  if (!values["skip-git"]) {
    const note = initGit(targetDir);
    if (note) notes.push(note);
    else console.log(`${green("✔")} Initialised a git repository`);
  }

  const pm = detectPackageManager();
  let installed = false;
  if (!values["skip-install"]) {
    console.log(`${dim(`\n$ ${pm} install`)}\n`);
    installed = run(pm, ["install"], targetDir).status === 0;
    if (installed) console.log(`\n${green("✔")} Installed dependencies`);
    else notes.push(`\`${pm} install\` failed: run it yourself inside ${displayDir}`);
  }

  const runCmd = (script) =>
    pm === "npm" || pm === "bun" ? `${pm} run ${script}` : `${pm} ${script}`;
  console.log(`\n${green(bold("Done!"))} Your API is ready.\n`);
  for (const note of notes) console.log(`${yellow("!")} ${note}`);
  if (notes.length) console.log("");
  console.log(bold("Next steps:"));
  if (displayDir !== ".") console.log(`  cd ${displayDir}`);
  if (!installed) console.log(`  ${pm} install`);
  console.log(`  ${runCmd("dev")}`);
  console.log(
    `\nThen open ${cyan("http://localhost:3000/docs")}. The full guide is in ${bold("README.md")}.\n`,
  );
}

main().catch((error) => {
  if (error instanceof CliError) {
    console.error(`\n${red("✖")} ${error.message}\n`);
  } else if (error?.code === "ABORT_ERR") {
    console.error(`\n${red("✖")} Cancelled\n`);
  } else {
    console.error(`\n${red("✖")} Unexpected error:`, error);
  }
  process.exit(1);
});
