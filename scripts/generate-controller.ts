/**
 * Scaffolds a new controller following the project conventions and wires it up.
 *
 *   npm run gen:controller -- <feature> <name> [--method get|post|put|patch|delete] [--path /custom]
 *
 * Examples:
 *   npm run gen:controller -- monitor positions
 *   npm run gen:controller -- orders create-order --method post --path /
 *   npm run gen:controller -- orders update-order --method patch --path /:id
 *
 * Input sources: path params (/:id) → <name>ParamsSchema from req.params;
 * POST/PUT/PATCH → <name>BodySchema from req.body; GET/DELETE without path
 * params → <name>QuerySchema from req.query. The service method takes one
 * argument per source, in that order (e.g. updateOrder(params, body)).
 *
 * Creates (in src/controllers/<feature>/sub/):
 *   <name>.controller.ts
 *   services/<name>.service.ts  + services/<name>.service.test.ts
 *   types/<name>.types.ts
 *   validators/<name>.validator.ts
 *
 * And wires it into: container.ts, <feature>.controller.ts, routes/<feature>.route.ts
 * (creating the feature controller + route file + mount in routes/index.ts if the
 * feature is new). All edits happen at the `// @gen:...` marker comments.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { parseArgs } from "node:util";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");

const METHODS = ["get", "post", "put", "patch", "delete"] as const;
type Method = (typeof METHODS)[number];

const VERB: Record<Method, string> = {
  get: "get",
  post: "create",
  put: "replace",
  patch: "update",
  delete: "delete",
};

// ── Naming helpers ─────────────────────────────────────────────────────────────
const KEBAB = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const camel = (s: string) => s.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const pascal = (s: string) => camel(s).replace(/^./, (c) => c.toUpperCase());
const title = (s: string) => s.split("-").map(pascal).join(" ");

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

// ── File helpers ───────────────────────────────────────────────────────────────
const created: string[] = [];
const updated: string[] = [];

function createFile(path: string, content: string) {
  if (existsSync(path)) fail(`${relative(ROOT, path)} already exists`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content.trimStart());
  created.push(path);
}

/** Inserts `code` on the line(s) just above the line containing `marker`. */
function insertAtMarker(path: string, marker: string, code: string) {
  const source = readFileSync(path, "utf8");
  const lines = source.split("\n");
  const index = lines.findIndex((line) => line.includes(`// ${marker}`));
  if (index === -1) {
    fail(
      `Marker "// ${marker}" not found in ${relative(ROOT, path)} — add it back and retry`,
    );
  }
  const indent = /^\s*/.exec(lines[index] ?? "")?.[0] ?? "";
  const block = code
    .replace(/\n+$/, "")
    .split("\n")
    .map((line) => (line ? indent + line : line));
  lines.splice(index, 0, ...block);
  writeFileSync(path, lines.join("\n"));
  if (!updated.includes(path) && !created.includes(path)) updated.push(path);
}

// ── Arguments ──────────────────────────────────────────────────────────────────
const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    method: { type: "string", default: "get" },
    path: { type: "string" },
  },
});

const [feature, name] = positionals;
if (!feature || !name) {
  fail(
    "Usage: npm run gen:controller -- <feature> <name> [--method get|post|put|patch|delete] [--path /custom]",
  );
}
if (!KEBAB.test(feature)) fail(`Feature "${feature}" must be kebab-case (e.g. "orders")`);
if (!KEBAB.test(name)) fail(`Name "${name}" must be kebab-case (e.g. "open-positions")`);

const method = values.method.toLowerCase() as Method;
if (!METHODS.includes(method)) fail(`--method must be one of: ${METHODS.join(", ")}`);

const routePath = values.path ?? `/${name}`;
if (!routePath.startsWith("/")) fail("--path must start with /");

// ── Names used in templates ────────────────────────────────────────────────────
const n = {
  feature,
  featureCamel: camel(feature),
  featureTitle: title(feature),
  name,
  camel: camel(name),
  pascal: pascal(name),
  // "create-order" + POST → createOrder (not createCreateOrder); "positions" + GET → getPositions
  handler: Object.values(VERB).some((verb) => name.startsWith(`${verb}-`))
    ? camel(name)
    : `${VERB[method]}${pascal(name)}`,
};

// Which parts of the request carry input:
//   path params (/:id)          → params schema, validated from req.params
//   POST/PUT/PATCH              → body schema,   validated from req.body
//   GET/DELETE without params   → query schema,  validated from req.query
type Source = "params" | "body" | "query";
const PARAM = /:([A-Za-z_][A-Za-z0-9_]*)/g;
const pathParams = [...routePath.matchAll(PARAM)].map((match) => match[1] ?? "");
const hasBody = ["post", "put", "patch"].includes(method);
const inputs: { source: Source; schema: string }[] = [
  ...(pathParams.length ? [{ source: "params" as const }] : []),
  ...(hasBody ? [{ source: "body" as const }] : []),
  ...(!hasBody && !pathParams.length ? [{ source: "query" as const }] : []),
].map(({ source }) => ({ source, schema: `${n.camel}${pascal(source)}Schema` }));
const inputSchemaNames = inputs.map((input) => input.schema);

const responseSchema = `${n.camel}ResponseSchema`;
const status = method === "post" ? 201 : 200;
const sendFn = method === "post" ? "sendCreated" : "sendSuccess";
const fullPath = `/api/v1/${feature}${routePath === "/" ? "" : routePath}`;
/** OpenAPI writes path params as {id}, Express as :id */
const docsPath = fullPath.replace(PARAM, "{$1}");
/**
 * The service method takes one argument per input source, in this order:
 * params, then body or query, e.g. updateTodo(params: UpdateTodoParams, body: UpdateTodoBody)
 */
const inputTypes = inputs.map(({ source }) => `${n.pascal}${pascal(source)}`);
/** Sample arguments for the generated test, e.g. { id: "1" }, {} */
const sampleArgs = inputs
  .map(({ source }) =>
    source === "params"
      ? `{ ${pathParams.map((param) => `${param}: "1"`).join(", ")} }`
      : "{}",
  )
  .join(", ");

const featureDir = join(SRC, "controllers", feature);
const subDir = join(featureDir, "sub");
const featureControllerFile = join(featureDir, `${feature}.controller.ts`);
const routeFile = join(SRC, "routes", `${feature}.route.ts`);
const isNewFeature = !existsSync(featureControllerFile);

// ── 1. Sub-controller files ────────────────────────────────────────────────────
createFile(
  join(subDir, "validators", `${name}.validator.ts`),
  `
import { z } from "zod";
${inputs
  .map(({ source, schema }) =>
    source === "params"
      ? `
/** Validates the path params of ${method.toUpperCase()} ${fullPath}. */
export const ${schema} = z.object({
${pathParams.map((param) => `  ${param}: z.string().min(1),`).join("\n")}
});`
      : `
/** Validates the ${source} of ${method.toUpperCase()} ${fullPath}. */
export const ${schema} = z.object({
  // e.g. ${source === "body" ? "name: z.string().min(1)," : "search: z.string().min(1).optional(),"}
});`,
  )
  .join("\n")}
`,
);

createFile(
  join(subDir, "types", `${name}.types.ts`),
  `
import { z } from "zod";
import type { ${inputSchemaNames.join(", ")} } from "../validators/${name}.validator.js";

${inputs.map(({ schema }, i) => `export type ${inputTypes[i]} = z.infer<typeof ${schema}>;`).join("\n")}

/** Response shape of ${method.toUpperCase()} ${fullPath} (also used for the API docs). */
export const ${responseSchema} = z
  .object({
    message: z.string(),
  })
  .meta({ id: "${n.pascal}Response" });

export type ${n.pascal}Response = z.infer<typeof ${responseSchema}>;
`,
);

createFile(
  join(subDir, "services", `${name}.service.ts`),
  `
import type { ${[...inputTypes, `${n.pascal}Response`].join(", ")} } from "../types/${name}.types.js";

// Add dependencies here (e.g. db, API clients) and pass them in container.ts
type Deps = Record<string, never>;

/** Business logic for the ${name} controller. Knows nothing about HTTP. */
export default function ${n.camel}Service(_deps: Deps = {}) {
  function ${n.handler}(${inputs.map(({ source }, i) => `_${source}: ${inputTypes[i]}`).join(", ")}): Promise<${n.pascal}Response> {
    // TODO: implement
    return Promise.resolve({ message: "${name} works" });
  }

  return { ${n.handler} };
}

export type ${n.pascal}Service = ReturnType<typeof ${n.camel}Service>;
`,
);

createFile(
  join(subDir, "services", `${name}.service.test.ts`),
  `
import { describe, expect, it } from "vitest";
import ${n.camel}Service from "./${name}.service.js";

describe("${n.camel}Service.${n.handler}", () => {
  it("returns a response", async () => {
    const service = ${n.camel}Service();
    await expect(service.${n.handler}(${sampleArgs})).resolves.toEqual({
      message: "${name} works",
    });
  });
});
`,
);

createFile(
  join(subDir, `${name}.controller.ts`),
  `
import type { Request, Response } from "express";
import { ${sendFn} } from "#utils/response.js";
import { validate } from "#utils/validate.js";
import type { ${n.pascal}Service } from "./services/${name}.service.js";
import { ${inputSchemaNames.join(", ")} } from "./validators/${name}.validator.js";

interface Deps {
  ${n.camel}Service: ${n.pascal}Service;
}

/** HTTP layer only: validate input, call the service, send the response. */
export default function ${n.camel}Controller({ ${n.camel}Service }: Deps) {
  async function ${n.handler}(req: Request, res: Response) {
${inputs.map(({ source, schema }) => `    const ${source} = validate(${schema}, req.${source});`).join("\n")}
    const data = await ${n.camel}Service.${n.handler}(${inputs.map(({ source }) => source).join(", ")});
    ${sendFn}(res, data);
  }

  return { ${n.handler} };
}
`,
);

// ── 2. New feature: aggregator controller + route file + mount ─────────────────
if (isNewFeature) {
  createFile(
    featureControllerFile,
    `
import type { Container } from "#container.js";
// @gen:imports — new sub-controller imports are added above this line

/** Combines every sub-controller of the ${feature} feature. */
export default function ${n.featureCamel}Controller(container: Container) {
  return {
    // @gen:controllers — new sub-controllers are added above this line
  };
}
`,
  );

  createFile(
    routeFile,
    `
import { Router } from "express";
import type { Container } from "#container.js";
import ${n.featureCamel}Controller from "#controllers/${feature}/${feature}.controller.js";
import { errorResponses, jsonContent, registry } from "#docs/openapi.js";
import { successSchema } from "#utils/response.js";
// @gen:imports — new schema imports are added above this line

// ── API docs (shown at /docs) ─────────────────────────────────────────────────
// @gen:docs — new endpoint docs are added above this line

export default function ${n.featureCamel}Router(container: Container): Router {
  const controller = ${n.featureCamel}Controller(container);
  const router = Router();

  // @gen:routes — new routes are added above this line

  return router;
}
`,
  );

  const routesIndex = join(SRC, "routes", "index.ts");
  insertAtMarker(
    routesIndex,
    "@gen:imports",
    `import ${n.featureCamel}Router from "./${feature}.route.js";`,
  );
  insertAtMarker(
    routesIndex,
    "@gen:routes",
    `v1.use("/${feature}", ${n.featureCamel}Router(container));`,
  );
}

// ── 3. Wire everything up ──────────────────────────────────────────────────────
const containerFile = join(SRC, "container.ts");
insertAtMarker(
  containerFile,
  "@gen:imports",
  `import ${n.camel}Service from "#controllers/${feature}/sub/services/${name}.service.js";`,
);
insertAtMarker(containerFile, "@gen:services", `${n.camel}Service: ${n.camel}Service(),`);

insertAtMarker(
  featureControllerFile,
  "@gen:imports",
  `import ${n.camel}Controller from "./sub/${name}.controller.js";`,
);
insertAtMarker(
  featureControllerFile,
  "@gen:controllers",
  `...${n.camel}Controller(container),`,
);

insertAtMarker(
  routeFile,
  "@gen:imports",
  [
    `import { ${responseSchema} } from "#controllers/${feature}/sub/types/${name}.types.js";`,
    `import { ${inputSchemaNames.join(", ")} } from "#controllers/${feature}/sub/validators/${name}.validator.js";`,
  ].join("\n"),
);
const requestDoc = `request: { ${inputs
  .map(({ source, schema }) =>
    source === "body"
      ? `body: { content: jsonContent(${schema}) }`
      : `${source}: ${schema}`,
  )
  .join(", ")} },`;
insertAtMarker(
  routeFile,
  "@gen:docs",
  `registry.registerPath({
  method: "${method}",
  path: "${docsPath}",
  tags: ["${n.featureTitle}"],
  summary: "TODO: describe ${name}",
  ${requestDoc}
  responses: {
    ${status}: { description: "OK", content: jsonContent(successSchema(${responseSchema})) },
    ...errorResponses,
  },
});
`,
);
insertAtMarker(
  routeFile,
  "@gen:routes",
  `router.${method}("${routePath}", controller.${n.handler});`,
);

// ── 4. Format and report ───────────────────────────────────────────────────────
const touched = [...created, ...updated];
try {
  execFileSync(join(ROOT, "node_modules", ".bin", "prettier"), ["--write", ...touched], {
    stdio: "ignore",
  });
} catch {
  console.warn("⚠ Prettier failed — files were generated but not formatted");
}

console.log(
  `\n✔ ${method.toUpperCase()} ${fullPath} → ${n.camel}Controller.${n.handler}\n`,
);
console.log("Created:");
for (const file of created) console.log(`  + ${relative(ROOT, file)}`);
console.log("Updated:");
for (const file of updated) console.log(`  ~ ${relative(ROOT, file)}`);
console.log(
  `\nNext: implement the service, adjust the validator/types, and update the docs summary in routes/${feature}.route.ts\n`,
);
