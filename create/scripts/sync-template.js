/**
 * Copies the starter project (the repository root) into create/template/,
 * ready to be published. Runs automatically before `npm pack` / `npm publish`
 * (the "prepack" script), or manually with `npm run sync`.
 *
 * The file list comes from git (tracked + untracked, minus everything in
 * .gitignore), so node_modules, dist, coverage, .env, src/generated, ... are
 * never copied. A few extra paths that only matter to this repository are
 * excluded below.
 */
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

const CREATE_DIR = join(import.meta.dirname, "..");
const ROOT = join(CREATE_DIR, "..");
const TEMPLATE_DIR = join(CREATE_DIR, "template");

/** Paths (relative to the repo root) that must never end up in the template. */
const EXCLUDE = [
  /^create\//, // this package itself
  /^\.agents\//, // AI-assistant skill files added by tooling
  /^\.claude\//,
  /^\.windsurf\//,
  /^skills-lock\.json$/,
];

/** Files that must never be published, even if someone un-ignores them. */
const FORBIDDEN = [/(^|\/)\.env$/, /(^|\/)\.env\.(?!example$)[^/]+$/, /(^|\/)\.npmrc$/];

/**
 * npm never publishes files called .gitignore, so they are stored as
 * _gitignore and renamed back by the CLI (index.js).
 */
const RENAME = { ".gitignore": "_gitignore" };

/**
 * Blocks between a line containing ">>> repo-only" and a line containing
 * "<<< repo-only" (any comment style) configure this repository only, e.g.
 * linting the create/ folder, and are removed from the template copy.
 */
const REPO_ONLY_START = ">>> repo-only";
const REPO_ONLY_END = "<<< repo-only";

function stripRepoOnly(text, file) {
  if (!text.includes(REPO_ONLY_START)) return text;
  const kept = [];
  let skipping = false;
  for (const line of text.split("\n")) {
    if (line.includes(REPO_ONLY_START)) skipping = true;
    else if (line.includes(REPO_ONLY_END)) skipping = false;
    else if (!skipping) kept.push(line);
  }
  if (skipping) {
    console.error(`✖ ${file}: "${REPO_ONLY_START}" block is never closed.`);
    process.exit(1);
  }
  return kept.join("\n").replace(/\n{3,}/g, "\n\n");
}

function listProjectFiles() {
  let output;
  try {
    output = execFileSync(
      "git",
      ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
      { cwd: ROOT, encoding: "utf8" },
    );
  } catch {
    console.error(
      "✖ sync-template needs git and must run inside the starter repository.",
    );
    process.exit(1);
  }
  return output
    .split("\0")
    .filter(Boolean)
    .filter((file) => !EXCLUDE.some((pattern) => pattern.test(file)))
    .filter(
      (file) => existsSync(join(ROOT, file)) && statSync(join(ROOT, file)).isFile(),
    );
}

const files = listProjectFiles();

const forbidden = files.filter((file) => FORBIDDEN.some((pattern) => pattern.test(file)));
if (forbidden.length > 0) {
  console.error(`✖ Refusing to publish secret files: ${forbidden.join(", ")}`);
  process.exit(1);
}

rmSync(TEMPLATE_DIR, { recursive: true, force: true });

for (const file of files) {
  const parts = file.split("/");
  const base = parts.pop() ?? "";
  const target = join(TEMPLATE_DIR, ...parts, RENAME[base] ?? base);
  mkdirSync(dirname(target), { recursive: true });
  const source = join(ROOT, file);
  const content = readFileSync(source, "utf8");
  if (content.includes(REPO_ONLY_START)) {
    writeFileSync(target, stripRepoOnly(content, file));
  } else {
    copyFileSync(source, target);
  }
}

console.log(`✔ Synced ${files.length} files into create/template/`);
