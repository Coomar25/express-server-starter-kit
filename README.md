# Express Server Starter Kit

A production-ready starter template for building REST APIs with **Node.js 24**, **Express 5** and **TypeScript**.

You get a working server with everything a professional API needs already set up: validated configuration, a clear folder structure, request validation, consistent responses and errors, structured logging, authentication, interactive API docs, metrics, health checks, rate limiting, an optional database, background jobs, tests, linting, Docker and CI. There's also a code generator that creates new endpoints for you, already wired in.

This README is the complete manual. It explains **every folder and file**, the **ideas behind the structure**, and walks you **step by step** from installing the template to building your own API. No prior experience with this template is needed. If you're new to Express or TypeScript, read section 5 first.

---

## Table of contents

1. [What is this template?](#1-what-is-this-template)
2. [Features at a glance](#2-features-at-a-glance)
3. [Prerequisites: what to install first](#3-prerequisites-what-to-install-first)
4. [Getting started step by step](#4-getting-started-step-by-step)
5. [Core concepts (read this if you are new)](#5-core-concepts-read-this-if-you-are-new)
6. [How a request travels through the app](#6-how-a-request-travels-through-the-app)
7. [Folder and file reference](#7-folder-and-file-reference)
8. [Environment variables reference](#8-environment-variables-reference)
9. [npm scripts reference](#9-npm-scripts-reference)
10. [Tutorial: build a Todos API from scratch](#10-tutorial-build-a-todos-api-from-scratch)
11. [How-to recipes](#11-how-to-recipes)
12. [Code generator reference](#12-code-generator-reference)
13. [Testing guide](#13-testing-guide)
14. [Code quality: linting, formatting, git hooks, editor](#14-code-quality-linting-formatting-git-hooks-editor)
15. [Docker and deployment](#15-docker-and-deployment)
16. [Continuous integration (CI)](#16-continuous-integration-ci)
17. [Conventions cheat sheet](#17-conventions-cheat-sheet)
18. [Troubleshooting and FAQ](#18-troubleshooting-and-faq)
19. [Known limitations and notes](#19-known-limitations-and-notes)

---

## 1. What is this template?

A **template** is a ready-made project you copy and build on, instead of starting from an empty folder. This one is a complete Express server written in TypeScript. It already contains:

- **The plumbing**: configuration, logging, error handling, security headers, docs, tests, Docker. Most projects otherwise spend their first weeks writing this.
- **A folder structure and conventions** that tell you exactly where each new piece of code goes.
- **Working examples** to learn from:
  - `monitor`: two endpoints that read portfolio data from the Trading 212 brokerage API. This shows how to call an external API.
  - `auth`: a protected endpoint that shows how JWT authentication works.
  - `health`: health-check endpoints used by Docker, Kubernetes and load balancers.
- **A code generator** (`npm run gen:controller`) that creates new endpoints following the conventions.

You can keep the examples as references or remove them (see [11.14](#1114-remove-the-example-trading-212-code)).

---

## 2. Features at a glance

| Area            | What you get                                                                                          | Where                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Language        | TypeScript 6 in strict mode, native ES modules                                                        | `tsconfig.json`                                             |
| Framework       | Express 5. Errors thrown in async handlers are caught automatically                                   | `src/app.ts`                                                |
| Configuration   | Every environment variable is validated at startup with zod. The app refuses to start with bad config | `src/config/env.ts`                                         |
| Structure       | Route → controller → service → integration/database, with dependency injection                        | `src/`                                                      |
| Validation      | `validate(schema, req.query)` returns typed data, or a 400 listing every invalid field                | `src/utils/validate.ts`                                     |
| Responses       | One success shape `{ data }` / `{ data, meta }` and one error shape `{ error: {...} }`                | `src/utils/response.ts`, `src/middlewares/error-handler.ts` |
| Errors          | Typed error classes (`NotFoundError`, ...) mapped to HTTP status codes                                | `src/errors/app-error.ts`                                   |
| Logging         | Structured logs (pino): one line per request, a request ID on every response, secret headers hidden   | `src/utils/logger.ts`, `src/middlewares/request-logger.ts`  |
| Security        | Helmet headers, CORS allowlist, body size limits, rate limiting, trust-proxy setting                  | `src/app.ts`, `src/middlewares/rate-limit.ts`               |
| Auth            | JWT bearer tokens, `requireAuth`, `requireRole`, a dev-token script                                   | `src/middlewares/auth.ts`, `scripts/dev-token.ts`           |
| API docs        | OpenAPI 3.1 + Swagger UI at `/docs`, generated from the same zod schemas that validate requests       | `src/docs/openapi.ts`, `src/routes/*.route.ts`              |
| Observability   | Prometheus metrics at `/metrics`; liveness and readiness probes at `/health/*`                        | `src/middlewares/metrics.ts`, `src/controllers/health`      |
| Database        | Optional PostgreSQL via Prisma 7. The app runs fine without one                                       | `prisma/`, `src/db/prisma.ts`                               |
| Background jobs | Cron-style scheduled jobs                                                                             | `src/jobs/`                                                 |
| Testing         | Vitest + Supertest, coverage thresholds, a test-container helper for fakes                            | `vitest.config.ts`, `src/**/*.test.ts`                      |
| Code quality    | ESLint (type-aware), Prettier, EditorConfig, pre-commit hook (husky + lint-staged)                    | root config files                                           |
| Scaffolding     | `npm run gen:controller` creates and wires new endpoints                                              | `scripts/generate-controller.ts`                            |
| Docker          | Multi-stage Dockerfile, non-root user, health check, Compose with PostgreSQL                          | `Dockerfile`, `docker-compose.yml`                          |
| CI              | GitHub Actions: lint, format, typecheck, tests + coverage, build, audit, Docker build                 | `.github/workflows/ci.yml`                                  |

---

## 3. Prerequisites: what to install first

| Tool                          | Version                     | Why you need it                                                 | Check with         |
| ----------------------------- | --------------------------- | --------------------------------------------------------------- | ------------------ |
| **Node.js**                   | 24 (anything ≥ 22.12 works) | Runs JavaScript/TypeScript on your machine                      | `node -v`          |
| **npm**                       | Comes with Node             | Installs packages and runs scripts                              | `npm -v`           |
| **git**                       | Any recent version          | Version control; the pre-commit hook needs it                   | `git --version`    |
| **VS Code**                   | Optional but recommended    | The project includes editor settings and recommended extensions | —                  |
| **Docker**                    | Optional                    | To run PostgreSQL locally or build the production image         | `docker --version` |
| **curl**, Postman or Insomnia | Optional                    | To send requests to your API (Swagger UI at `/docs` also works) | `curl --version`   |

### Installing Node.js with nvm (recommended)

`nvm` (Node Version Manager) lets you install and switch Node versions per project. This project contains a `.nvmrc` file, so `nvm use` picks the right version automatically.

**Linux / macOS:**

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# close and reopen your terminal, then:
nvm install 24
nvm use 24
node -v        # should print v24.x.x
```

**Windows:** install [nvm-windows](https://github.com/coreybutler/nvm-windows/releases), then run `nvm install 24` and `nvm use 24` in a new terminal.

### Recommended VS Code extensions

When you open the project, VS Code suggests these extensions from `.vscode/extensions.json`. Install them all:

- **ESLint** (`dbaeumer.vscode-eslint`): shows lint errors while you type and fixes them on save.
- **Prettier** (`esbenp.prettier-vscode`): formats files on save.
- **Prisma** (`prisma.prisma`): syntax highlighting for `schema.prisma`.
- **EditorConfig** (`editorconfig.editorconfig`): applies `.editorconfig`.
- **Vitest** (`vitest.explorer`): run and debug tests from the sidebar.

---

## 4. Getting started step by step

### Step 1: Get the code

**Fastest way (recommended):** one command creates the project for you.

```bash
npm create express-server-starter-kit@latest my-api
cd my-api
```

`my-api` is your project's folder name. Leave it out and you will be asked for one. This command:

1. copies every template file into `my-api/`;
2. sets `"name"` in `package.json` to your project name and `"version"` to `0.1.0`;
3. creates `.env` from `.env.example`, with a freshly generated random `JWT_SECRET`;
4. runs `git init` (needed for the pre-commit hook);
5. runs `npm install`.

So if you used it, **Steps 3 and 4 below are already done** and you can go straight to Step 5. Options: `--skip-install` (don't run `npm install`), `--skip-git` (don't run `git init`), `--help`. It also works with `pnpm create`, `yarn create` and `bun create`.

**Or do it by hand.** Choose one:

```bash
# A) Clone the repository
git clone https://github.com/Coomar25/express-server-starter-kit.git my-api
cd my-api

# B) Copy the folder without its git history, then start fresh
cp -r express-server-starter-kit my-api
cd my-api
rm -rf .git && git init -b main
```

On GitHub, you can also mark the repository as a **template repository** and click **"Use this template"**.

Then make the project your own:

1. In `package.json`, change `"name"`, `"description"` and `"version"`.
2. In `src/docs/openapi.ts`, change the API `title` and `description` (shown on the docs page).
3. In this README, change the title.

### Step 2: Use the right Node version

```bash
nvm use            # reads .nvmrc → Node 24
```

### Step 3: Install dependencies

```bash
npm install
```

What happens:

1. npm downloads every package listed in `package.json` into `node_modules/`, at the exact versions recorded in `package-lock.json`.
2. The `postinstall` script runs `prisma generate`, which creates the typed database client in `src/generated/prisma/`. It runs even if you don't use a database, because the code imports it.
3. The `prepare` script runs `husky`, which installs the git **pre-commit hook** (it needs a git repository; see Step 1).

> In CI and production, use `npm ci` instead of `npm install`. It installs exactly what is in `package-lock.json` and fails if the two files disagree.

### Step 4: Create your `.env` file

The app reads its configuration from environment variables. In development they come from a file called `.env`, which is **never committed** because it holds secrets.

```bash
cp .env.example .env
```

Then generate a secret for signing login tokens and paste it into `.env` as `JWT_SECRET=...`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Everything else can keep its default for now. Section 8 explains every variable.

### Step 5: Start the development server

```bash
npm run dev
```

You should see something like:

```
[09:26:01] INFO (607802): Server listening on http://localhost:3000
    port: 3000
    env: "development"
    database: false
    docs: true
    jobs: false
```

`npm run dev` uses **tsx watch**: it runs TypeScript directly, with no build step, and **restarts automatically when you save a file**. Stop it with `Ctrl + C`.

If the app prints `Invalid environment configuration` and exits, a value in `.env` is wrong. The message names the variable (see [Troubleshooting](#18-troubleshooting-and-faq)).

### Step 6: Check that it works

Open a second terminal (keep the server running in the first):

```bash
curl localhost:3000/health/live
# {"status":"ok","uptimeSeconds":12,"timestamp":"2026-12-10T09:25:15.056Z"}

curl localhost:3000/health/ready
# {"status":"ready","checks":{"database":"skipped"},"timestamp":"..."}
```

In your browser, open:

| URL                                     | What you see                                               |
| --------------------------------------- | ---------------------------------------------------------- |
| http://localhost:3000/docs              | **Swagger UI**: every endpoint, with a "Try it out" button |
| http://localhost:3000/docs/openapi.json | The raw OpenAPI specification (JSON)                       |
| http://localhost:3000/metrics           | Prometheus metrics (plain text)                            |

### Step 7: Try the example endpoints

**A protected endpoint (auth):**

```bash
# 1. Create a test token for user "alice" with role "admin"
TOKEN=$(npm run -s token:dev -- alice admin)

# 2. Call the protected route with it
curl -H "Authorization: Bearer $TOKEN" localhost:3000/api/v1/auth/me
# {"data":{"id":"alice","roles":["admin"]}}

# 3. Without a token you get a 401
curl localhost:3000/api/v1/auth/me
# {"error":{"code":"UNAUTHORIZED","message":"Missing bearer token","requestId":"..."}}
```

**The Trading 212 example (external API):**

```bash
curl localhost:3000/api/v1/monitor/market-value
# Without T212_API_KEY in .env:
# {"error":{"code":"SERVICE_UNAVAILABLE","message":"Trading 212 API key is not configured (set T212_API_KEY)",...}}

curl "localhost:3000/api/v1/monitor/positions?limit=500"
# Validation runs before any API call:
# {"error":{"code":"VALIDATION_ERROR","message":"Request validation failed",
#   "details":[{"path":"limit","message":"Too big: expected number to be <=100"}],...}}
```

To use real Trading 212 data, put your API key in `.env` (`T212_API_KEY`, plus `T212_API_SECRET` if your key came with one). Keep `T212_ENV=demo` (paper money) until you're sure.

### Step 8: Run the quality checks

```bash
npm test             # run all tests once
npm run lint         # find code problems
npm run typecheck    # find type errors
npm run format       # auto-format every file
```

### Step 9: Build and run like production

```bash
npm run build        # compiles src/ → dist/ (JavaScript)
npm start            # runs dist/server.js with plain Node
```

You're ready. Next, read [section 5](#5-core-concepts-read-this-if-you-are-new) for the ideas behind the code, or jump to the [tutorial](#10-tutorial-build-a-todos-api-from-scratch) to build your first feature.

---

## 5. Core concepts (read this if you are new)

### 5.1 Express in two minutes

**Express** is a library that turns HTTP requests into JavaScript function calls.

- A **request** (`req`) is what the client sends: method (`GET`, `POST`, ...), URL path (`/api/v1/todos/42`), **query string** (`?page=2`), **headers** (`Authorization: Bearer ...`) and **body** (JSON data, usually with POST/PUT/PATCH).
- A **response** (`res`) is what you send back: a **status code** (`200` OK, `201` Created, `204` No Content, `400` Bad Request, `401` Unauthorized, `403` Forbidden, `404` Not Found, `429` Too Many Requests, `500` Server Error, `502` Bad Gateway, `503` Service Unavailable) and usually a JSON body.
- A **route** connects a method and path to a function: `router.get("/todos", handler)`.
- A **route parameter** is a variable part of the path: `/todos/:id` matches `/todos/42`, and `req.params.id` is `"42"`.
- **Middleware** is a function that runs _before_ your route handler, for every request or a group of them. It can inspect or change the request (e.g. parse JSON, check a token), send a response early (e.g. "401"), or call `next()` to pass control on. Order matters: middleware runs in the order it is registered.
- A **Router** is a mini-app with its own routes, mounted under a prefix: `app.use("/api/v1/todos", todosRouter)`.
- **Error handling middleware** has four arguments `(err, req, res, next)` and runs when something throws. In this template, one central error handler turns every error into a clean JSON response.
- **Express 5** (used here) catches errors thrown inside `async` handlers automatically, so you don't need `try/catch` in your controllers. Just `throw`.

### 5.2 TypeScript and ES modules in this project

- **TypeScript** is JavaScript with types. `tsc` (the compiler) checks the types and turns `.ts` files into `.js` files in `dist/`.
- The project uses **native ES modules** (`"type": "module"` in `package.json`), so you write `import x from "..."`, not `require(...)`.
- **Always end relative imports with `.js`**, even though the file on disk is `.ts`:

  ```ts
  import { validate } from "#utils/validate.js"; // ✅ correct
  import { validate } from "#utils/validate"; // ❌ fails at runtime (ERR_MODULE_NOT_FOUND)
  ```

  Why: TypeScript does **not** rewrite import paths when compiling. After the build, only `.js` files exist in `dist/`, so the import must name the `.js` file. TypeScript understands that `./x.js` means `./x.ts` while you're editing. VS Code adds the extension automatically when it auto-imports.

- **`import type`** imports something that exists only as a type and disappears when compiled. The linter enforces it (`consistent-type-imports`) and fixes it automatically:

  ```ts
  import type { Request, Response } from "express";
  ```

### 5.3 The `#` import aliases

Deep folders make relative imports ugly (`../../../../utils/validate.js`). Instead, the project defines **aliases** in `package.json` → `"imports"`:

```ts
import { validate } from "#utils/validate.js"; // → src/utils/validate.ts
import { NotFoundError } from "#errors/app-error.js"; // → src/errors/app-error.ts
import { env } from "#config/env.js"; // → src/config/env.ts
import type { Container } from "#container.js"; // → src/container.ts
```

Any path under `src/` works: `#` + the path inside `src/` + `.js`.

How it works: `"#*"` maps to `./src/*` for TypeScript (`types`), and in development and tests (`development` condition, which `npm run dev` and Vitest enable). It maps to `./dist/*` everywhere else, i.e. in production with `npm start`. This is a standard Node.js feature (subpath imports), so no extra tooling is involved.

**Rule of thumb:** use `#` for anything outside the current feature folder. Use relative paths (`./services/x.service.js`, `../types/x.types.js`) between files of the same feature.

### 5.4 The layers: route → controller → service → integration / repository

Every request goes through the same layers. Each layer has **one job**:

```
HTTP request
    │
    ▼
┌──────────────┐  routes/todos.route.ts
│    Route     │  "GET /api/v1/todos/:id → controller.getTodo" + API docs
└──────┬───────┘
       ▼
┌──────────────┐  controllers/todos/sub/get-todo.controller.ts
│  Controller  │  HTTP only: validate input → call service → send response
└──────┬───────┘
       ▼
┌──────────────┐  controllers/todos/sub/services/get-todo.service.ts
│   Service    │  Business logic only: rules, calculations, "not found" decisions.
└──────┬───────┘  Knows NOTHING about req/res
       ▼
┌──────────────────────────────┐  integrations/... , shared/*.repository.ts , db
│ Integration / Repository / DB │  Talks to the outside world: other APIs, databases
└──────────────────────────────┘
```

Why split it like this?

- **Reuse:** a service can be called by a controller, a background job or a script, because it doesn't depend on HTTP.
- **Testing:** you can test a service by calling a function. No server needed.
- **Changeability:** to switch from an external API to a database, you only change the bottom layer.
- **Findability:** you always know where a piece of code belongs.

### 5.5 Dependency injection and the container

Services don't create or import the things they depend on (database, API clients). **They receive them as parameters.** This pattern is called _dependency injection_:

```ts
// The service says what it needs...
interface Deps {
  todosRepository: TodosRepository;
}
export default function getTodoService({ todosRepository }: Deps) {
  async function getTodo(params: GetTodoParams) {
    /* uses todosRepository */
  }
  return { getTodo };
}
```

```ts
// ...and src/container.ts is the ONE place that creates the real things and passes them in.
const todosRepository = createTodosRepository();
return {
  getTodoService: getTodoService({ todosRepository }),
};
```

Controllers receive the whole container and pick what they need. In tests, you pass **fakes** instead of real dependencies (see [Testing](#13-testing-guide)).

Everything is built with **factory functions** (plain functions that return an object of functions) and `export default`, never classes. `ReturnType<typeof factory>` gives you the type for free:

```ts
export type GetTodoService = ReturnType<typeof getTodoService>;
```

### 5.6 Validation with zod

[zod](https://zod.dev) lets you describe the shape of data once and get two things from it: **runtime validation** and a **TypeScript type**.

```ts
import { z } from "zod";

export const createTodoBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
});

export type CreateTodoBody = z.infer<typeof createTodoBodySchema>; // { title: string }
```

In a controller:

```ts
const body = validate(createTodoBodySchema, req.body); // typed { title: string }, or throws a 400
```

Useful zod tools for request input:

| You need                        | Use                                                    | Why                                                             |
| ------------------------------- | ------------------------------------------------------ | --------------------------------------------------------------- |
| A number from the query string  | `z.coerce.number()`                                    | Query values are always strings (`"2"`); `coerce` converts them |
| A boolean from the query string | `z.stringbool()`                                       | Converts `"true"/"false"/"1"/"0"/"yes"/"no"`                    |
| A default value                 | `.default(20)`                                         | Used when the field is missing                                  |
| An optional field               | `.optional()`                                          |                                                                 |
| Trim whitespace                 | `z.string().trim()`                                    |                                                                 |
| Limits                          | `.min(1)`, `.max(200)`, `.int()`, `.positive()`        |                                                                 |
| Fixed choices                   | `z.enum(["value", "pnl"])`                             |                                                                 |
| A UUID / email / URL / ISO date | `z.uuid()`, `z.email()`, `z.url()`, `z.iso.datetime()` |                                                                 |
| Cross-field rules               | `.refine((v) => ..., { message })`                     | e.g. "at least one field"                                       |
| Reuse and extend                | `paginationQuerySchema.extend({ ... })`                |                                                                 |
| API docs info                   | `.meta({ description, example, id })`                  | Shown in Swagger UI; `id` names the schema                      |

### 5.7 Responses and errors: always the same shape

Successful responses:

```jsonc
// one item                     sendSuccess(res, todo)        → 200
{ "data": { "id": "...", "title": "Buy milk" } }

// a created item               sendCreated(res, todo)        → 201
{ "data": { ... } }

// a list                       sendPaginated(res, page)      → 200
{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 57, "totalPages": 3 } }

// nothing to return            sendNoContent(res)            → 204 (empty body)
```

Errors (sent automatically when you `throw`):

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [{ "path": "title", "message": "Title is required" }],
    "requestId": "7431fee7-e174-43dc-8ed9-d2ee3e9299e6"
  }
}
```

`requestId` matches the `x-request-id` response header and the server log line, so a user can report it and you can find the exact log.

### 5.8 Environment variables

Configuration such as ports, secrets and URLs comes from **environment variables**, never from hard-coded values. In development they're loaded from `.env` by `dotenv`. In production you set them in your hosting platform. `src/config/env.ts` reads and validates them all at startup and exports a typed `env` object. **Never read `process.env` anywhere else**; import `env` instead:

```ts
import { env } from "#config/env.js";
env.PORT; // number, already validated
```

---

## 6. How a request travels through the app

Here is the exact path of `GET /api/v1/monitor/positions?limit=500`. The middleware order is defined in `src/app.ts`:

| #   | Step                   | File                                                  | What happens                                                                                                                                                                                          |
| --- | ---------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Trust proxy            | `src/app.ts`                                          | Express decides whether to trust `X-Forwarded-*` headers, based on `TRUST_PROXY`. This affects `req.ip`, which the rate limiter uses                                                                  |
| 2   | `helmet()`             | `src/app.ts`                                          | Adds security headers (Content-Security-Policy, X-Content-Type-Options, ...) and removes `X-Powered-By`                                                                                               |
| 3   | `cors()`               | `src/app.ts`                                          | Lets browsers on `CORS_ORIGINS` call the API (with cookies/credentials) and blocks other origins                                                                                                      |
| 4   | `requestLogger`        | `src/middlewares/request-logger.ts`                   | Gives the request an ID (reuses an incoming `x-request-id` header or creates a UUID), sets the `x-request-id` response header, attaches `req.log`, and writes one log line when the response finishes |
| 5   | `metricsMiddleware`    | `src/middlewares/metrics.ts`                          | Starts a timer. When the response finishes, it records the duration labelled with the method, the route pattern and the status (only if `METRICS_ENABLED`)                                            |
| 6   | `express.json()`       | `src/app.ts`                                          | Parses JSON bodies up to 100 KB into `req.body`. Malformed JSON becomes a 400                                                                                                                         |
| 7   | `express.urlencoded()` | `src/app.ts`                                          | Parses HTML-form bodies up to 100 KB                                                                                                                                                                  |
| 8   | `apiRateLimit`         | `src/middlewares/rate-limit.ts`                       | Only for paths under `/api`: counts requests per IP, returns 429 when over `RATE_LIMIT_MAX` per `RATE_LIMIT_WINDOW_MS`, and sets `RateLimit` headers                                                  |
| 9   | Router                 | `src/routes/index.ts` → `src/routes/monitor.route.ts` | `/api/v1` → `/monitor` → `GET /positions` → `controller.getPositions`                                                                                                                                 |
| 10  | Controller             | `src/controllers/monitor/sub/positions.controller.ts` | `validate(positionsQuerySchema, req.query)` → `limit=500` breaks `max(100)`, so it **throws** `ValidationError`                                                                                       |
| 11  | Error handler          | `src/middlewares/error-handler.ts`                    | Catches the error, stores it on `res.err` for the logger, and sends `400 { error: { code: "VALIDATION_ERROR", details: [...] } }`                                                                     |
| 12  | Log line               | `src/middlewares/request-logger.ts`                   | Writes one `warn` line (4xx) containing the request, the response and the error                                                                                                                       |

With a valid request, step 10 continues: the controller calls `positionsService.getPositions(query)`. The service calls the Trading 212 client, filters, sorts and paginates the data, and the controller sends it with `sendPaginated`.

A request that matches no route reaches `notFoundHandler`, which throws `NotFoundError`, and the error handler turns that into a 404 response.

---

## 7. Folder and file reference

### 7.1 The full tree

```
.
├── .github/workflows/ci.yml      # CI pipeline (GitHub Actions)
├── .husky/pre-commit             # Git hook: lint + format staged files before each commit
├── .vscode/
│   ├── extensions.json           # Recommended VS Code extensions
│   └── settings.json             # Editor settings (format on save, workspace TypeScript, ...)
├── prisma/
│   └── schema.prisma             # Database models (Prisma)
├── scripts/
│   ├── dev-token.ts              # Prints a JWT for local testing
│   └── generate-controller.ts    # The code generator (npm run gen:controller)
├── src/                          # ← all application code
│   ├── server.ts                 # Entry point: starts the HTTP server, jobs, graceful shutdown
│   ├── app.ts                    # Builds the Express app (middleware order)
│   ├── app.test.ts               # HTTP tests for cross-cutting behaviour
│   ├── container.ts              # Creates every service and injects dependencies
│   ├── config/
│   │   └── env.ts                # Environment variables, validated
│   ├── routes/
│   │   ├── index.ts              # Mounts everything
│   │   ├── auth.route.ts         # /api/v1/auth/*
│   │   ├── docs.route.ts         # /docs (Swagger UI)
│   │   ├── health.route.ts       # /health/*
│   │   └── monitor.route.ts      # /api/v1/monitor/*
│   ├── controllers/
│   │   ├── auth/
│   │   │   ├── auth.controller.ts
│   │   │   └── sub/
│   │   │       ├── me.controller.ts
│   │   │       └── types/me.types.ts
│   │   ├── health/
│   │   │   └── health.controller.ts
│   │   └── monitor/
│   │       ├── monitor.controller.ts
│   │       └── sub/
│   │           ├── market-value.controller.ts
│   │           ├── positions.controller.ts
│   │           ├── services/
│   │           │   ├── market-value.service.ts
│   │           │   ├── market-value.service.test.ts
│   │           │   ├── positions.service.ts
│   │           │   └── positions.service.test.ts
│   │           ├── types/
│   │           │   ├── market-value.types.ts
│   │           │   └── positions.types.ts
│   │           └── validators/
│   │               └── positions.validator.ts
│   ├── integrations/
│   │   └── trading212/
│   │       ├── trading212.client.ts
│   │       ├── trading212.client.test.ts
│   │       └── trading212.types.ts
│   ├── middlewares/
│   │   ├── auth.ts
│   │   ├── error-handler.ts
│   │   ├── metrics.ts
│   │   ├── rate-limit.ts
│   │   └── request-logger.ts
│   ├── jobs/
│   │   ├── index.ts
│   │   └── market-value-snapshot.job.ts
│   ├── docs/
│   │   └── openapi.ts
│   ├── db/
│   │   └── prisma.ts
│   ├── errors/
│   │   └── app-error.ts
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── pagination.ts
│   │   ├── response.ts
│   │   └── validate.ts
│   ├── types/
│   │   ├── auth.ts
│   │   └── express.d.ts
│   ├── test/
│   │   └── test-container.ts
│   └── generated/prisma/         # Generated by `prisma generate` (git-ignored, do not edit)
├── .dockerignore
├── .editorconfig
├── .env                          # Your local config (git-ignored, never commit)
├── .env.example                  # Template for .env (committed)
├── .gitignore
├── .nvmrc
├── .prettierignore
├── .prettierrc.json
├── docker-compose.yml
├── Dockerfile
├── eslint.config.js
├── package.json
├── package-lock.json
├── prisma.config.ts
├── README.md
├── tsconfig.build.json
├── tsconfig.json
└── vitest.config.ts
```

Created when you run commands (all git-ignored): `node_modules/` (installed packages), `dist/` (build output), `coverage/` (test coverage report), `src/generated/` (Prisma client).

### 7.2 Root files

#### `package.json`

The project manifest. Each part:

- **`name`, `version`, `description`**: identify the project. Change them for your API.
- **`private: true`**: prevents accidentally publishing the project to the npm registry.
- **`type: "module"`**: all `.js` files are ES modules (`import`/`export`). This is why imports need `.js` extensions.
- **`main: "dist/server.js"`**: the compiled entry point.
- **`engines.node: ">=22.12"`**: the minimum Node version the code needs. `.nvmrc` pins the version you should actually use (24).
- **`imports`**: the `#` aliases (see [5.3](#53-the--import-aliases)):

  ```json
  "#*": { "types": "./src/*", "development": "./src/*", "default": "./dist/*" }
  ```

- **`scripts`**: commands you run with `npm run <name>`. Each one is explained in [section 9](#9-npm-scripts-reference).
- **`lint-staged`**: what the pre-commit hook runs on staged files. `*.ts/js/mjs/cjs` files get `eslint --fix` then `prettier --write`; `*.json/md/yml/yaml` files get `prettier --write`.
- **`dependencies`**: packages needed **at runtime** (installed in the production image):

  | Package                                      | Purpose                                      |
  | -------------------------------------------- | -------------------------------------------- |
  | `express`                                    | The web framework                            |
  | `cors`                                       | CORS headers for browser clients             |
  | `helmet`                                     | Security headers                             |
  | `express-rate-limit`                         | Rate limiting                                |
  | `dotenv`                                     | Loads `.env` into `process.env`              |
  | `zod`                                        | Validation and types                         |
  | `pino`, `pino-http`                          | Fast structured logging, request logging     |
  | `jsonwebtoken`                               | Sign and verify JWTs                         |
  | `prom-client`                                | Prometheus metrics                           |
  | `@asteasolutions/zod-to-openapi`             | Builds the OpenAPI document from zod schemas |
  | `swagger-ui-express`                         | Serves Swagger UI at `/docs`                 |
  | `node-cron`                                  | Schedules background jobs                    |
  | `@prisma/client`, `@prisma/adapter-pg`, `pg` | Prisma runtime + PostgreSQL driver           |

- **`devDependencies`**: packages needed only **while developing, testing or building**:

  | Package                                                                          | Purpose                                                                              |
  | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
  | `typescript`                                                                     | The compiler (`tsc`), pinned to 6.0.x (see [notes](#19-known-limitations-and-notes)) |
  | `tsx`                                                                            | Runs TypeScript directly; powers `npm run dev` and the scripts                       |
  | `@types/*`                                                                       | Type definitions for packages written in JavaScript                                  |
  | `vitest`, `@vitest/coverage-v8`                                                  | Test runner + coverage                                                               |
  | `supertest`, `@types/supertest`                                                  | Sends HTTP requests to the app in tests without starting a server                    |
  | `eslint`, `@eslint/js`, `typescript-eslint`, `globals`, `eslint-config-prettier` | Linting                                                                              |
  | `prettier`                                                                       | Formatting                                                                           |
  | `husky`, `lint-staged`                                                           | Git pre-commit hook                                                                  |
  | `pino-pretty`                                                                    | Coloured, human-readable logs in development                                         |
  | `prisma`                                                                         | Prisma CLI (generate, migrate, studio)                                               |

#### `package-lock.json`

Records the **exact version of every installed package**, including packages of packages, so everyone and every server installs identical code. It's generated by npm. **Commit it and never edit it by hand.** It changes when you `npm install <pkg>` or `npm uninstall <pkg>`.

#### `tsconfig.json`

TypeScript settings used by your **editor**, by `npm run typecheck` and by ESLint. It covers `src/`, `scripts/` and the root `.ts` files (`vitest.config.ts`, `prisma.config.ts`).

| Option                                    | Meaning                                                                                 |
| ----------------------------------------- | --------------------------------------------------------------------------------------- |
| `target: "ES2023"`, `lib: ["ES2023"]`     | Output modern JavaScript and allow modern built-ins (Node 24 supports them)             |
| `module` / `moduleResolution: "NodeNext"` | Follow Node's real ES module rules (requires `.js` extensions, understands `"imports"`) |
| `types: ["node"]`                         | Load Node.js type definitions (`process`, `Buffer`, ...)                                |
| `noEmit: true`                            | Only check, don't write files. Building is done by `tsconfig.build.json`                |
| `strict: true`                            | All strict type checks on (e.g. `null`/`undefined` must be handled)                     |
| `noUncheckedIndexedAccess: true`          | `array[0]` has type `T \| undefined`, which forces you to handle missing items          |
| `noImplicitOverride: true`                | Overriding a class method requires the `override` keyword                               |
| `noFallthroughCasesInSwitch: true`        | Error if a `switch` case forgets `break`/`return`                                       |
| `verbatimModuleSyntax: true`              | Type-only imports must use `import type`, so the compiled output is predictable         |
| `isolatedModules: true`                   | Every file can be compiled on its own (needed by tsx/Vitest)                            |
| `forceConsistentCasingInFileNames: true`  | `import "./Foo.js"` vs `foo.ts` is an error (prevents bugs on Linux)                    |
| `skipLibCheck: true`                      | Don't type-check `node_modules` `.d.ts` files (faster)                                  |

#### `tsconfig.build.json`

Extends `tsconfig.json`, used **only by `npm run build`**. It turns emitting back on (`noEmit: false`), compiles only `src/` (`rootDir: "src"`) into `dist/` (`outDir`), writes `.map` source maps (so stack traces point to your `.ts` lines), and **excludes tests** (`src/**/*.test.ts`, `src/test`).

#### `vitest.config.ts`

Test runner configuration:

- `resolve.conditions` / `ssr.resolve.conditions: ["development"]`: make `#` imports resolve to `src/` during tests.
- `test.include`: test files are `src/**/*.test.ts` and `scripts/**/*.test.ts`.
- `test.env`: environment variables for tests. `NODE_ENV=test`, `LOG_LEVEL=silent` (no log noise), a fixed `JWT_SECRET` (so tests can sign tokens), `DATABASE_URL=""` (no database) and `JOBS_ENABLED=false`.
- `test.coverage`: uses V8 coverage over `src/**/*.ts`, excluding tests, generated code, `server.ts` and `src/types`. **Thresholds**: lines 70%, functions 70%, branches 60%, statements 70%. `npm run test:coverage` (and CI) fails below these.

#### `eslint.config.js`

Linter configuration (ESLint 10 "flat config"):

- Ignores `dist/`, `coverage/`, `node_modules/`, `src/generated/`.
- Uses the recommended JavaScript rules plus **typescript-eslint `recommendedTypeChecked`**, which uses type information to catch real bugs (e.g. a forgotten `await`).
- `projectService` lets ESLint use `tsconfig.json` for types; `allowDefaultProject: ["*.js"]` covers `eslint.config.js` itself.
- Custom rules:
  - `@typescript-eslint/no-unused-vars`: error, but names starting with `_` are allowed (e.g. `_req` for a parameter you must accept but don't use).
  - `@typescript-eslint/consistent-type-imports`: use `import type` for types (auto-fixable).
  - `@typescript-eslint/no-floating-promises`: you must `await` (or explicitly `void`) promises.
  - `@typescript-eslint/no-misused-promises` with `checksVoidReturn.arguments: false`: allows async route handlers, which Express 5 supports.
  - `no-console`: warning. Use the logger instead. It's turned off for `scripts/` and `src/config/env.ts`.
- Test files (`*.test.ts`) relax `no-unsafe-member-access`, `no-unsafe-assignment` and `require-await`, because test code reads untyped JSON response bodies.
- `eslint-config-prettier` comes last and turns off rules that would conflict with Prettier.

#### `.prettierrc.json`

Code formatting rules: semicolons on, double quotes, trailing commas everywhere possible, lines wrap at 90 characters, 2-space indentation. Formatting is automatic (on save, on commit, `npm run format`), so you never format by hand.

#### `.prettierignore`

Files Prettier must not touch: `dist/`, `coverage/`, `node_modules/`, `src/generated/`, `package-lock.json`, and the AI-assistant folders (`.agents/`, `.claude/`, `.windsurf/`, `skills-lock.json`).

#### `.editorconfig`

Basic editor settings that work in almost any editor: UTF-8, LF line endings, 2-space indentation, final newline, trim trailing whitespace (except in Markdown, where trailing spaces can mean a line break).

#### `.nvmrc`

Contains `24`. `nvm use` reads it, and CI uses it too (`node-version-file`), so everyone runs the same Node version.

#### `.gitignore`

Files git must never commit: `node_modules/`, `dist/`, `coverage/`, `*.log`, **`.env` and `.env.*` (secrets!)** except `.env.example`, and `/src/generated/` (regenerated on install).

#### `.env.example` and `.env`

`.env.example` is the **committed template** that lists every variable with safe defaults and comments. `.env` is **your local copy** with real values. It's git-ignored and must never be committed. When you add a new variable, add it to `.env.example` **and** to `src/config/env.ts`. Every variable is described in [section 8](#8-environment-variables-reference).

#### `prisma.config.ts`

Configuration for the Prisma CLI. It loads `.env` (`import "dotenv/config"`), tells Prisma where the schema is (`prisma/schema.prisma`) and where migrations go (`prisma/migrations`), and reads the database URL from `DATABASE_URL`.

#### `Dockerfile`, `.dockerignore`, `docker-compose.yml`

These build and run the app in containers. Each stage and service is explained in [section 15](#15-docker-and-deployment). `.dockerignore` keeps `node_modules`, `dist`, `.env`, `.git` and other local files out of the image build.

#### `README.md`

This file.

### 7.3 Root folders

#### `.github/workflows/ci.yml`

The GitHub Actions pipeline that runs on every push to `main` and every pull request. See [section 16](#16-continuous-integration-ci).

#### `.husky/pre-commit`

A git hook script containing `npx lint-staged`. Before every `git commit`, it lints and formats **only the files you staged**. If ESLint finds an error it can't auto-fix, the commit is stopped so you can fix it. (`.husky/_/` is husky's internal folder; ignore it.)

#### `.vscode/settings.json`

Workspace settings that apply to everyone who opens the project in VS Code:

- `typescript.tsdk: "node_modules/typescript/lib"` with `enablePromptUseWorkspaceTsdk`: use the **project's TypeScript version**, not VS Code's built-in one, so the editor shows the same errors as `npm run typecheck`. Accept the prompt "Use workspace version" if asked.
- `editor.formatOnSave` with Prettier as the default formatter, and `prettier.requireConfig: true` so Prettier only runs where a config exists.
- `editor.codeActionsOnSave` → `source.fixAll.eslint`: auto-fix lint problems on save.
- Hides `dist/` and `coverage/` in the file explorer and excludes `src/generated/` from search.

#### `.vscode/extensions.json`

The recommended extensions VS Code offers to install (see [section 3](#recommended-vs-code-extensions)).

#### `prisma/schema.prisma`

Your **database models**. It contains:

- `generator client`: generates the TypeScript client with `provider = "prisma-client"` into `../src/generated/prisma`.
- `datasource db`: `provider = "postgresql"` (the URL comes from `prisma.config.ts`).
- A commented-out example `User` model.

After changing models, run `npm run db:migrate` (see [11.10](#1110-add-a-database-table)).

#### `prisma/migrations/` (created by your first migration)

SQL files that move the database schema from one version to the next. They're generated by `npm run db:migrate`. **Commit them and never edit applied migrations.**

#### `scripts/generate-controller.ts`

The code generator. Full reference in [section 12](#12-code-generator-reference).

#### `scripts/dev-token.ts`

Prints a signed JWT for testing protected routes locally:

```bash
npm run token:dev                  # user "dev-user", no roles
npm run token:dev -- alice admin   # user "alice" with role "admin"
npm run -s token:dev -- alice      # -s = silent: prints ONLY the token (good for TOKEN=$(...))
```

It refuses to run with `NODE_ENV=production`, and it exits with a message if `JWT_SECRET` is missing. Tokens expire after `JWT_EXPIRES_IN` (default `1h`).

#### `.agents/`, `.claude/`, `.windsurf/`, `skills-lock.json`

Instruction files ("skills") for AI coding assistants, added by Prisma's tooling. They don't affect the app. Keep them if your team uses AI assistants; otherwise you can delete them or add them to `.gitignore`.

### 7.4 `src/`: application code, file by file

#### `src/server.ts`: the entry point

The file that starts everything (`npm run dev` and `npm start` run it). In order, it:

1. Creates the **container** (`createContainer(env)`), i.e. all services.
2. Builds the **app** (`createApp(container)`).
3. Starts **background jobs** if `JOBS_ENABLED=true`.
4. Starts listening on `PORT` and logs the port, environment, whether a database is configured, and whether docs and jobs are enabled. If the port can't be used (e.g. already in use), it logs a fatal error and exits.
5. Sets up **graceful shutdown** on `SIGINT` (Ctrl + C) and `SIGTERM` (sent by Docker/Kubernetes when stopping). It stops scheduling jobs, stops accepting new connections, lets in-flight requests finish, closes idle connections, closes the database (`container.close()`) and exits with code 0. If this takes longer than **10 seconds**, it force-exits with code 1. A second signal during shutdown is ignored.
6. **Crash safety**: an unhandled promise rejection or uncaught exception is logged as `fatal`, and the process exits with code 1. A process in an unknown state is dangerous, so it's better for the process manager (Docker, PM2, Kubernetes) to restart it cleanly.

You rarely need to edit this file.

#### `src/app.ts`: builds the Express app

`createApp(container)` creates and configures the Express app **without starting it**, so tests can drive it in memory. It registers, in this order: `trust proxy`, `helmet`, `cors` (origins from `CORS_ORIGINS`, `credentials: true`), the request logger, the metrics middleware (if enabled), the JSON and urlencoded body parsers (100 KB limit each), the rate limiter on `/api`, all routes, the 404 handler, and finally the error handler. The whole flow is in [section 6](#6-how-a-request-travels-through-the-app).

Edit this file to add **global** middleware (e.g. compression, cookies). Put it in the right place in the order.

#### `src/container.ts`: the composition root

`createContainer(env)` is the **only place where real dependencies are created and connected**:

- `db`: a Prisma client, **only if `DATABASE_URL` is set**, otherwise `undefined`.
- `t212`: the Trading 212 API client (example integration).
- One entry per service, e.g. `marketValueService: marketValueService({ t212 })`.
- `close()`: releases resources during shutdown (disconnects the database).

`export type Container = ReturnType<typeof createContainer>` is the type every controller and route receives.

The two comments `// @gen:imports` and `// @gen:services` are **markers for the code generator**. Don't delete them; new lines are inserted above them.

#### `src/config/env.ts`: configuration

Loads `.env` (`import "dotenv/config"`), validates `process.env` against a zod schema, and exports `env` (typed, with defaults applied) plus the `Env` type. If validation fails, it prints every problem, e.g.:

```
Invalid environment configuration:
✖ JWT_SECRET must be at least 32 characters
  → at JWT_SECRET
```

Then it exits with code 1. Details:

- An empty value (`KEY=`) counts as **not set** (the `optional()` helper).
- `TRUST_PROXY` is converted: `"true"`/`"false"` → boolean, digits → number, anything else stays a string.
- `CORS_ORIGINS` is split on commas, trimmed, and each origin must be a valid URL.
- `DOCS_ENABLED`, when not set, becomes `true` unless `NODE_ENV=production`.
- Booleans (`METRICS_ENABLED`, `JOBS_ENABLED`, `DOCS_ENABLED`) accept `true/false/1/0/yes/no`.

#### `src/routes/`: one route file per feature

A route file does three things: (1) registers each endpoint's **API docs** with `registry.registerPath(...)` (top of the file, runs once when imported), (2) creates the feature's controller, and (3) connects paths to controller functions. Each route file exports a default function `xRouter(container): Router`.

- **`index.ts`**: mounts everything:
  - `/health` → `healthRouter(container)` (always on).
  - `/metrics` → `metricsHandler` (if `METRICS_ENABLED`).
  - `/docs` → `docsRouter()` (if `DOCS_ENABLED`).
  - `/api/v1` → a router containing every feature: `/auth`, `/monitor`, and anything the generator adds.
  - The `// @gen:imports` and `// @gen:routes` markers are used by the generator.
  - Infrastructure routes are **unversioned**. The API is under **`/api/v1`**, so breaking changes can later go in a `/api/v2` router without breaking existing clients.
- **`health.route.ts`**: `GET /health` and `GET /health/live` → liveness; `GET /health/ready` → readiness.
- **`docs.route.ts`**: `GET /docs/openapi.json` returns the generated OpenAPI document; `/docs` serves Swagger UI (self-hosted assets, compatible with Helmet's Content-Security-Policy).
- **`auth.route.ts`**: documents and serves `GET /api/v1/auth/me`, protected by `requireAuth`. Its docs include `security: [{ bearerAuth: [] }]` and `authErrorResponses` (401/403), which makes Swagger UI show the lock icon and the "Authorize" button.
- **`monitor.route.ts`**: documents and serves `GET /api/v1/monitor/market-value` and `GET /api/v1/monitor/positions`.

Markers in feature route files: `// @gen:imports` (schema imports), `// @gen:docs` (docs blocks), `// @gen:routes` (route lines).

#### `src/controllers/`: one folder per feature

```
controllers/<feature>/
├── <feature>.controller.ts          # aggregator: combines all sub-controllers into one object
└── sub/
    ├── <name>.controller.ts         # one controller per endpoint (HTTP layer)
    ├── services/<name>.service.ts   # its business logic
    ├── services/<name>.service.test.ts
    ├── types/<name>.types.ts        # its types and response schemas
    └── validators/<name>.validator.ts  # its request schemas
```

- **The aggregator** (`<feature>.controller.ts`) spreads every sub-controller: `return { ...marketValueController(container), ...positionsController(container) }`. The route file only needs one controller, and **every handler name in a feature must be unique**. Markers: `// @gen:imports`, `// @gen:controllers`.
- **A sub-controller** is a factory that receives its service(s) and returns handler functions. A handler **validates input → calls the service → sends the response**. It has no business logic and no `try/catch`.
- **Code shared by several sub-controllers of one feature** (a common schema, a repository) goes one level up, e.g. `controllers/todos/shared/` (see the tutorial). Code shared by several **features** goes in `utils/`, `integrations/`, `errors/` or `types/`.

**`controllers/health/health.controller.ts`**

- `getLive`: always `200 { status: "ok", uptimeSeconds, timestamp }`. It means "the process is alive". Orchestrators use this to decide whether to **restart** the container.
- `getReady`: runs dependency checks and returns `200 { status: "ready", checks }` or `503 { status: "not_ready", checks }`. Orchestrators use this to decide whether to **send traffic** to this instance. Currently it checks the database with `SELECT 1` and a **2-second timeout**; without a database the check is `"skipped"`. Add more checks (cache, queue, ...) where the comment says.

**`controllers/auth/`**

- `auth.controller.ts`: aggregator (spreads `meController()`).
- `sub/me.controller.ts`: `getMe` returns `req.user` (set by `requireAuth`) as `{ data: { id, roles } }`. It has no service because there's no business logic. That's fine: services are for logic, not a requirement.
- `sub/types/me.types.ts`: `currentUserSchema` (zod, documented as `CurrentUser`) and the `CurrentUser` type.

**`controllers/monitor/`** (Trading 212 example)

- `monitor.controller.ts`: aggregator for `market-value` and `positions`.
- `sub/market-value.controller.ts`: `getMarketValue` → `sendSuccess(res, await marketValueService.getMarketValue())`.
- `sub/services/market-value.service.ts`: calls `getAccountInfo()` and `getAccountCash()` **in parallel** (`Promise.all`) and returns:
  - `currency`
  - `marketValue = round(invested + ppl, 2)` (positions' cost plus unrealised profit/loss, in the account currency, so currency exchange is already handled)
  - `invested`, `unrealisedPnl`, `cash` (free cash), `totalValue`
  - `asOf` (the current time; injectable as `now()` for tests)
- `sub/services/market-value.service.test.ts`: tests that calculation with a fake client.
- `sub/types/market-value.types.ts`: `marketValueSummarySchema` (documented as `MarketValueSummary`) and its type.
- `sub/positions.controller.ts`: `getPositions` validates the query and responds with `sendPaginated`.
- `sub/validators/positions.validator.ts`: `positionsQuerySchema` = pagination (`page`, `limit`) + `ticker` (optional, trimmed, case-insensitive substring filter) + `sort` (`value` | `pnl` | `ticker`, default `value`).
- `sub/types/positions.types.ts`: `PositionsInput` and `positionSchema` (`ticker`, `quantity`, `averagePrice`, `currentPrice`, `value = quantity × currentPrice` in the instrument's currency, `unrealisedPnl` in the account currency, `openedAt`).
- `sub/services/positions.service.ts`: fetches all open positions, maps them to the public shape, filters by ticker, sorts (`value` and `pnl` descending, `ticker` A→Z) and paginates **in memory**, because Trading 212 returns everything at once.
- `sub/services/positions.service.test.ts`: sorting, pagination, filtering.

#### `src/integrations/trading212/`: an external API client

The pattern for **any external API**: one thin, typed client that hides HTTP details from the rest of the app.

- `trading212.client.ts`: `createTrading212Client({ environment, apiKey, apiSecret, timeoutMs, fetchFn })` returns `getAccountInfo()`, `getAccountCash()` and `getOpenPositions()`.
  - Base URL: `demo` → `https://demo.trading212.com/api/v0`, `live` → `https://live.trading212.com/api/v0`.
  - Auth: with `apiSecret`, it sends `Authorization: Basic base64(key:secret)`; otherwise it sends the key as-is (legacy keys).
  - Without `apiKey`, it throws `ServiceUnavailableError` (503) **before** making any request.
  - Every request has a timeout (`AbortSignal.timeout(T212_TIMEOUT_MS)`).
  - Error mapping (all become `UpstreamError`, 502): network failure or timeout → "request failed"; 401/403 → "credentials were rejected"; 429 → "rate limit exceeded"; anything else → "responded with HTTP n". The upstream status goes into `details.upstreamStatus`.
  - `fetchFn` can be replaced in tests.
- `trading212.types.ts`: TypeScript shapes of the API responses (`T212AccountInfo`, `T212AccountCash`, `T212Position`).
- `trading212.client.test.ts`: tests URLs, both auth styles, the missing-key case and error mapping, using a fake `fetch`.

#### `src/middlewares/`

- **`error-handler.ts`**
  - `notFoundHandler`: registered after all routes; throws `NotFoundError("Route GET /x not found")`.
  - `errorHandler`: the **last** middleware. It stores the error on `res.err`, so the request logger includes it in the request's single log line, then responds:
    - `AppError` (and subclasses) → its `statusCode` with `{ error: { code, message, details?, requestId } }`.
    - Express/body-parser client errors (e.g. malformed JSON, body too large) → their 4xx status with code `BAD_REQUEST`.
    - Anything else (a bug) → `500 INTERNAL_ERROR` "Internal server error". **The real message is never sent to the client**, only logged.
- **`request-logger.ts`**: pino-http middleware.
  - Request ID: the incoming `x-request-id` header if present (e.g. from a load balancer), otherwise a new UUID. It's echoed back in the `x-request-id` response header.
  - Adds `req.log`, a logger bound to this request: every line carries the request ID.
  - Log level per response: 5xx → `error`, 4xx → `warn`, 2xx/3xx → `info`.
  - Requests to `/health`, `/health/live`, `/health/ready` and `/metrics` aren't logged (probes are noisy).
- **`auth.ts`**
  - `requireAuth`: expects `Authorization: Bearer <token>`. It verifies the token with `JWT_SECRET` (HS256 only), requires a `sub` (the user ID), and sets `req.user = { id: sub, roles }` (`roles` from the token's `roles` claim, default `[]`). It returns 401 on a missing, invalid or expired token, and 503 if `JWT_SECRET` isn't configured.
  - `requireRole(...roles)`: use **after** `requireAuth`. It returns 403 unless the user has at least one of the roles.
  - `signToken(user, secret, expiresIn?)`: creates a token (used by tests and `token:dev`). In a real app, your login endpoint would call this after checking a password.
- **`rate-limit.ts`**: `apiRateLimit` allows `RATE_LIMIT_MAX` requests per IP per `RATE_LIMIT_WINDOW_MS`. It sends standard `RateLimit` / `RateLimit-Policy` headers, and over the limit it returns `429 { error: { code: "RATE_LIMITED" } }`. Counts are kept **in memory per process** (see [limitations](#19-known-limitations-and-notes)).
- **`metrics.ts`**
  - `metricsRegistry`: a Prometheus registry with Node.js default metrics (memory, CPU, event-loop lag, GC, ...).
  - `http_request_duration_seconds`: a histogram labelled `method`, `route` and `status_code`, with buckets from 5 ms to 10 s. `route` is the **route pattern** (e.g. `/api/v1/todos/:id`), never the raw URL, so the number of label values stays small. Unmatched requests use `route="unmatched"`.
  - `metricsHandler`: serves the metrics in Prometheus text format.

#### `src/jobs/`: background jobs

- **`index.ts`**
  - `JobDefinition`: `{ name, schedule, run(log) }`. `schedule` is a **cron expression** (`"*/15 * * * *"` = every 15 minutes; `"0 9 * * 1-5"` = 09:00 on weekdays).
  - `defineJobs(container)`: **the list of all jobs**. Register new jobs here.
  - `startJobs(container, logger)`: schedules every job with `noOverlap: true` (a run is skipped if the previous one is still running). Each run is timed and logged ("Job finished" / "Job failed"), and a failing job never crashes the server. It returns `{ stop() }`, which `server.ts` calls during shutdown.
  - Jobs only run when `JOBS_ENABLED=true`.
- **`market-value-snapshot.job.ts`**: example job that logs the portfolio market value every 15 minutes, reusing `marketValueService` (a service doesn't care whether HTTP or a job calls it).

#### `src/docs/openapi.ts`: API documentation

- `registry`: collects endpoint definitions. Route files call `registry.registerPath({...})`.
- `bearerAuth`: the JWT security scheme. Use it as `security: [{ [bearerAuth.name]: [] }]`.
- `jsonContent(schema)`: shortcut for `{ "application/json": { schema } }`.
- `errorResponses`: standard error responses to spread into every endpoint: 400, 404, 429, 500.
- `authErrorResponses`: 401, 403 for protected endpoints.
- `getOpenApiDocument()`: builds the OpenAPI 3.1 document (title, version, description) the first time it's requested, then caches it.

Schemas with `.meta({ id: "Todo" })` appear as named, reusable components in the docs. `.meta({ description, example })` on fields adds descriptions and example values.

#### `src/db/prisma.ts`: database client

`createPrismaClient(connectionString)` creates a Prisma client that talks to PostgreSQL through the `pg` driver adapter. `Db` is its type. The container only calls it when `DATABASE_URL` is set. The client is imported from `#generated/prisma/client.js`.

#### `src/errors/app-error.ts`: error classes

Throw these anywhere (services, controllers, middleware). The error handler turns them into responses.

| Class                                                 | Status | `code`                | Use when                                                                            |
| ----------------------------------------------------- | ------ | --------------------- | ----------------------------------------------------------------------------------- |
| `AppError(message, status, code, { details, cause })` | any    | any                   | Base class; use directly for custom cases (e.g. 409 `CONFLICT`, 429 `RATE_LIMITED`) |
| `BadRequestError(message?, details?)`                 | 400    | `BAD_REQUEST`         | The request makes no sense, beyond schema validation                                |
| `ValidationError(details)`                            | 400    | `VALIDATION_ERROR`    | Thrown by `validate()`; `details` = `[{ path, message }]`                           |
| `UnauthorizedError(message?)`                         | 401    | `UNAUTHORIZED`        | Not logged in / bad token                                                           |
| `ForbiddenError(message?)`                            | 403    | `FORBIDDEN`           | Logged in but not allowed                                                           |
| `NotFoundError(message?)`                             | 404    | `NOT_FOUND`           | The resource doesn't exist                                                          |
| `UpstreamError(message, { details, cause })`          | 502    | `UPSTREAM_ERROR`      | An external service failed                                                          |
| `ServiceUnavailableError(message)`                    | 503    | `SERVICE_UNAVAILABLE` | Temporarily unable (e.g. missing credentials, dependency down)                      |

`cause` keeps the original error for the logs without exposing it to clients.

#### `src/utils/`

- **`logger.ts`**: the app-wide pino `logger`. In development it uses `pino-pretty` (coloured, readable); elsewhere it writes JSON lines (ready for Datadog, ELK, CloudWatch, Loki, ...). The level comes from `LOG_LEVEL`. `authorization` and `cookie` headers are replaced with `[REDACTED]`. Use `req.log` inside requests and `logger` elsewhere (services, jobs, startup).
- **`validate.ts`**: `validate(schema, input)` returns the parsed, typed data, or throws `ValidationError` with one `{ path, message }` per problem. Nested paths are joined with dots (`items.0.price`); problems with the whole object use `(root)`.
- **`pagination.ts`**
  - `paginationQuerySchema`: `page` (integer ≥ 1, default 1) and `limit` (integer 1..`MAX_PAGE_SIZE`, default 20). Extend it with `.extend({...})`.
  - `MAX_PAGE_SIZE = 100`.
  - `PaginationMeta` `{ page, limit, total, totalPages }` and `Paginated<T>` `{ items, meta }`.
  - `buildPaginationMeta(query, total)`: use it when your database paginates (`skip`/`take`) and you've counted the total.
  - `paginateArray(items, query)`: paginates an in-memory array.
- **`response.ts`**
  - `sendSuccess(res, data, status = 200)`, `sendCreated(res, data)` (201), `sendPaginated(res, { items, meta })`, `sendNoContent(res)` (204).
  - Docs helpers: `successSchema(schema)` → `{ data }`, `paginatedSchema(itemSchema)` → `{ data: [...], meta }`, `errorSchema`.

#### `src/types/`

- **`auth.ts`**: `AuthUser { id: string; roles: string[] }`.
- **`express.d.ts`**: **type augmentation**. It adds `user?: AuthUser` to Express's `Request` type project-wide, so `req.user` is typed everywhere. Add other custom request properties here.

#### `src/test/test-container.ts`

`createTestContainer(overrides)` builds the **real** container from the test environment (no database, no API keys) and replaces any part with your fakes:

```ts
const app = createApp(
  createTestContainer({ marketValueService: { getMarketValue: async () => fakeData } }),
);
```

Because it starts from the real container, it stays in sync automatically when services are added.

#### `src/app.test.ts`

HTTP tests (Supertest) for behaviour shared by all endpoints: health endpoints, the `{ data }` response shape, 502/500/404/400 errors, validation details, pagination defaults, auth (401 without or with a bad token, 200 with a good one), metrics labels, and the OpenAPI document. Several tests use the monitor endpoints as convenient examples. If you remove the monitor feature, point them at your own endpoints.

#### `src/generated/prisma/`

The **generated** Prisma client. It's recreated by `prisma generate` (on `npm install`, `npm run build`, `npm run db:generate` and `db:migrate`). It's git-ignored, so **never edit it**.

---

## 8. Environment variables reference

All variables are defined in `src/config/env.ts` and listed in `.env.example`.

| Variable               | Default                          | Allowed values                                                       | Description                                                                                                                                      |
| ---------------------- | -------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NODE_ENV`             | `development`                    | `development`, `test`, `production`                                  | Pretty logs only in `development`; docs off by default in `production`                                                                           |
| `PORT`                 | `3000`                           | positive integer                                                     | HTTP port                                                                                                                                        |
| `LOG_LEVEL`            | `info`                           | `fatal`, `error`, `warn`, `info`, `debug`, `trace`, `silent`         | Minimum level written to logs                                                                                                                    |
| `TRUST_PROXY`          | `loopback`                       | number, `true`, `false`, or IPs/subnets/`loopback` (comma-separated) | Express `trust proxy`. Behind one load balancer use `1`. Wrong values make `req.ip` (and rate limiting) use the proxy's IP or a spoofable header |
| `CORS_ORIGINS`         | `http://localhost:3001`          | comma-separated URLs                                                 | Browser origins allowed to call the API                                                                                                          |
| `RATE_LIMIT_WINDOW_MS` | `60000`                          | positive integer                                                     | Rate-limit window in milliseconds                                                                                                                |
| `RATE_LIMIT_MAX`       | `100`                            | positive integer                                                     | Max requests per IP per window on `/api`                                                                                                         |
| `JWT_SECRET`           | — (unset)                        | ≥ 32 characters                                                      | Signs/verifies JWTs. Without it, protected routes return 503                                                                                     |
| `JWT_EXPIRES_IN`       | `1h`                             | e.g. `15m`, `1h`, `7d`                                               | Lifetime of tokens created by `signToken` / `token:dev`                                                                                          |
| `DOCS_ENABLED`         | `true`, or `false` in production | boolean                                                              | Serve `/docs` and `/docs/openapi.json`                                                                                                           |
| `METRICS_ENABLED`      | `true`                           | boolean                                                              | Collect metrics and serve `/metrics`                                                                                                             |
| `JOBS_ENABLED`         | `false`                          | boolean                                                              | Run background jobs in this process                                                                                                              |
| `DATABASE_URL`         | — (unset)                        | PostgreSQL URL                                                       | Enables the database (`container.db`) and the readiness DB check                                                                                 |
| `T212_ENV`             | `demo`                           | `demo`, `live`                                                       | Trading 212 environment (`live` = real money)                                                                                                    |
| `T212_API_KEY`         | —                                | string                                                               | Trading 212 API key (example integration)                                                                                                        |
| `T212_API_SECRET`      | —                                | string                                                               | Only for keys issued with a secret (Basic auth)                                                                                                  |
| `T212_TIMEOUT_MS`      | `10000`                          | positive integer                                                     | Timeout per Trading 212 request                                                                                                                  |

Booleans accept `true`/`false`/`1`/`0`/`yes`/`no`. An empty value (`KEY=`) is treated as unset.

---

## 9. npm scripts reference

Run each with `npm run <name>` (`npm test` and `npm start` work without `run`). Add `-s` to hide npm's own output, e.g. `npm run -s token:dev`. To pass arguments to a script, put them after `--`: `npm run gen:controller -- todos get-todos`.

| Script           | Command it runs                                                         | What it does                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `dev`            | `tsx watch --conditions=development --clear-screen=false src/server.ts` | Runs the app from TypeScript source and restarts on every file save. `--conditions=development` makes `#` imports point to `src/` |
| `build`          | `prisma generate && tsc -p tsconfig.build.json`                         | Generates the Prisma client, then compiles `src/` to `dist/`                                                                      |
| `start`          | `node --enable-source-maps dist/server.js`                              | Runs the compiled app (production). Source maps make stack traces show `.ts` lines. Run `build` first                             |
| `typecheck`      | `tsc --noEmit`                                                          | Type-checks everything (`src`, `scripts`, root `.ts`) without writing files                                                       |
| `lint`           | `eslint .`                                                              | Reports lint problems                                                                                                             |
| `lint:fix`       | `eslint . --fix`                                                        | Fixes what can be fixed automatically                                                                                             |
| `format`         | `prettier --write .`                                                    | Formats every file                                                                                                                |
| `format:check`   | `prettier --check .`                                                    | Fails if any file isn't formatted (used in CI)                                                                                    |
| `test`           | `vitest run`                                                            | Runs all tests once                                                                                                               |
| `test:watch`     | `vitest`                                                                | Re-runs affected tests on every save                                                                                              |
| `test:coverage`  | `vitest run --coverage`                                                 | Tests + coverage report in `coverage/` (open `coverage/index.html`); fails below thresholds                                       |
| `gen:controller` | `tsx scripts/generate-controller.ts`                                    | Code generator ([section 12](#12-code-generator-reference))                                                                       |
| `token:dev`      | `tsx --conditions=development scripts/dev-token.ts`                     | Prints a JWT for local testing                                                                                                    |
| `db:generate`    | `prisma generate`                                                       | Regenerates the Prisma client after editing `schema.prisma`                                                                       |
| `db:migrate`     | `prisma migrate dev`                                                    | **Development:** creates a migration from your schema changes, applies it, regenerates the client                                 |
| `db:deploy`      | `prisma migrate deploy`                                                 | **Production:** applies pending migrations (never creates new ones)                                                               |
| `db:studio`      | `prisma studio`                                                         | Opens a web UI to browse and edit database data                                                                                   |
| `postinstall`    | `prisma generate`                                                       | Runs automatically after `npm install`                                                                                            |
| `prepare`        | `husky`                                                                 | Runs automatically after `npm install`; installs git hooks                                                                        |

---

## 10. Tutorial: build a Todos API from scratch

In this tutorial you build a complete **CRUD** API (Create, Read, Update, Delete) for todos, using every convention in the template. It takes about 30–45 minutes. Every code block below is complete; you can copy and paste it.

**What you'll build:**

| Method   | Path                | What it does                                | Success   |
| -------- | ------------------- | ------------------------------------------- | --------- |
| `GET`    | `/api/v1/todos`     | List todos (filter `?done=true`, paginated) | 200       |
| `POST`   | `/api/v1/todos`     | Create a todo `{ "title": "..." }`          | 201       |
| `GET`    | `/api/v1/todos/:id` | Get one todo                                | 200 / 404 |
| `PATCH`  | `/api/v1/todos/:id` | Change `title` and/or `done`                | 200 / 404 |
| `DELETE` | `/api/v1/todos/:id` | Delete a todo                               | 204 / 404 |

Todos are stored **in memory** first (so you need no database). Step 15 then shows how to switch to PostgreSQL without changing any service.

Keep `npm run dev` running in one terminal while you work.

### Step 1: Generate the five endpoints

```bash
npm run gen:controller -- todos get-todos   --path /
npm run gen:controller -- todos create-todo --method post   --path /
npm run gen:controller -- todos get-todo    --path /:id
npm run gen:controller -- todos update-todo --method patch  --path /:id
npm run gen:controller -- todos delete-todo --method delete --path /:id
```

The first command sees that the `todos` feature doesn't exist yet, so it also creates `controllers/todos/todos.controller.ts` and `routes/todos.route.ts`, and mounts the feature in `routes/index.ts` at `/api/v1/todos`. Each command prints what it created and updated, for example:

```
✔ PATCH /api/v1/todos/:id → updateTodoController.updateTodo

Created:
  + src/controllers/todos/sub/validators/update-todo.validator.ts
  + src/controllers/todos/sub/types/update-todo.types.ts
  + src/controllers/todos/sub/services/update-todo.service.ts
  + src/controllers/todos/sub/services/update-todo.service.test.ts
  + src/controllers/todos/sub/update-todo.controller.ts
Updated:
  ~ src/container.ts
  ~ src/controllers/todos/todos.controller.ts
  ~ src/routes/todos.route.ts
```

### Step 2: Look at what was generated (and try it)

Everything already works with placeholder logic. Try it:

```bash
curl localhost:3000/api/v1/todos
# {"data":{"message":"get-todos works"}}
```

Open `src/controllers/todos/sub/update-todo.controller.ts`. The generator saw `/:id`, so it validates **path params** from `req.params`. Because the method is PATCH, it also validates the **body**, and passes both to the service:

```ts
async function updateTodo(req: Request, res: Response) {
  const params = validate(updateTodoParamsSchema, req.params);
  const body = validate(updateTodoBodySchema, req.body);
  const data = await updateTodoService.updateTodo(params, body);
  sendSuccess(res, data);
}
```

`npm test` also passes: each generated service has a test checking the placeholder. You'll replace these placeholders step by step.

### Step 3: Define the Todo shape (shared by all endpoints)

All five endpoints return the same "todo" object, so its schema is **shared by the feature**. Create the folder `src/controllers/todos/shared/` and the file **`src/controllers/todos/shared/todo.types.ts`**:

```ts
import { z } from "zod";

/** One todo, as returned by every /api/v1/todos endpoint. */
export const todoSchema = z
  .object({
    id: z.uuid(),
    title: z.string().meta({ example: "Buy milk" }),
    done: z.boolean(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({ id: "Todo" });

export type Todo = z.infer<typeof todoSchema>;
```

`.meta({ id: "Todo" })` makes it appear as a named "Todo" schema in the API docs.

### Step 4: Create the repository (where todos are stored)

A **repository** is the piece that stores and loads data. Services ask the repository and never care _how_ data is stored. Create **`src/controllers/todos/shared/todos.repository.ts`**:

```ts
import { randomUUID } from "node:crypto";
import type { Todo } from "./todo.types.js";

/**
 * Stores todos. This version keeps them in memory, so they disappear when the
 * server restarts. Every method returns a Promise, so it can later be replaced
 * by a database version with the same methods without changing any service.
 */
export function createTodosRepository() {
  const todos = new Map<string, Todo>();

  return {
    findAll(): Promise<Todo[]> {
      return Promise.resolve([...todos.values()]);
    },

    findById(id: string): Promise<Todo | undefined> {
      return Promise.resolve(todos.get(id));
    },

    create(data: { title: string }): Promise<Todo> {
      const now = new Date().toISOString();
      const todo: Todo = {
        id: randomUUID(),
        title: data.title,
        done: false,
        createdAt: now,
        updatedAt: now,
      };
      todos.set(todo.id, todo);
      return Promise.resolve(todo);
    },

    update(
      id: string,
      changes: { title?: string | undefined; done?: boolean | undefined },
    ): Promise<Todo | undefined> {
      const existing = todos.get(id);
      if (!existing) return Promise.resolve(undefined);

      const updated: Todo = {
        ...existing,
        title: changes.title ?? existing.title,
        done: changes.done ?? existing.done,
        updatedAt: new Date().toISOString(),
      };
      todos.set(id, updated);
      return Promise.resolve(updated);
    },

    delete(id: string): Promise<boolean> {
      return Promise.resolve(todos.delete(id));
    },
  };
}

export type TodosRepository = ReturnType<typeof createTodosRepository>;
```

### Step 5: Give the repository to the services (container)

Open **`src/container.ts`**. The generator added five service lines that look like `getTodosService: getTodosService(),`. Make three changes:

1. Add an import **above** the `// @gen:imports` line:

   ```ts
   import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
   ```

2. Inside `createContainer`, **before** `return {`, create **one** repository that all five services share:

   ```ts
   const todosRepository = createTodosRepository();
   ```

3. Pass it to each todo service:

   ```ts
   getTodosService: getTodosService({ todosRepository }),
   createTodoService: createTodoService({ todosRepository }),
   getTodoService: getTodoService({ todosRepository }),
   updateTodoService: updateTodoService({ todosRepository }),
   deleteTodoService: deleteTodoService({ todosRepository }),
   ```

TypeScript will now show errors in the services, because they don't accept `{ todosRepository }` yet. The next steps fix that.

### Step 6: Implement "list todos" (`GET /api/v1/todos`)

**`src/controllers/todos/sub/validators/get-todos.validator.ts`**: accepts `?page=`, `?limit=` and `?done=`:

```ts
import { z } from "zod";
import { paginationQuerySchema } from "#utils/pagination.js";

/** Validates the query of GET /api/v1/todos, e.g. ?done=true&page=2&limit=10 */
export const getTodosQuerySchema = paginationQuerySchema.extend({
  done: z.stringbool().optional().meta({ description: "Only todos with this status" }),
});
```

**`src/controllers/todos/sub/types/get-todos.types.ts`**: the response is a paginated list of the shared `Todo`, so only the input type is needed here:

```ts
import type { z } from "zod";
import type { getTodosQuerySchema } from "../validators/get-todos.validator.js";

export type GetTodosQuery = z.infer<typeof getTodosQuerySchema>;
```

**`src/controllers/todos/sub/services/get-todos.service.ts`**:

```ts
import type { Todo } from "#controllers/todos/shared/todo.types.js";
import type { TodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { paginateArray, type Paginated } from "#utils/pagination.js";
import type { GetTodosQuery } from "../types/get-todos.types.js";

interface Deps {
  todosRepository: TodosRepository;
}

/** Lists todos (newest first), optionally filtered by status, paginated. */
export default function getTodosService({ todosRepository }: Deps) {
  async function getTodos(query: GetTodosQuery): Promise<Paginated<Todo>> {
    const todos = (await todosRepository.findAll())
      .filter((todo) => query.done === undefined || todo.done === query.done)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return paginateArray(todos, query);
  }

  return { getTodos };
}

export type GetTodosService = ReturnType<typeof getTodosService>;
```

**`src/controllers/todos/sub/get-todos.controller.ts`**: change it to send a **paginated** response:

```ts
import type { Request, Response } from "express";
import { sendPaginated } from "#utils/response.js";
import { validate } from "#utils/validate.js";
import type { GetTodosService } from "./services/get-todos.service.js";
import { getTodosQuerySchema } from "./validators/get-todos.validator.js";

interface Deps {
  getTodosService: GetTodosService;
}

/** HTTP layer only: validate input, call the service, send the response. */
export default function getTodosController({ getTodosService }: Deps) {
  async function getTodos(req: Request, res: Response) {
    const query = validate(getTodosQuerySchema, req.query);
    const page = await getTodosService.getTodos(query);
    sendPaginated(res, page);
  }

  return { getTodos };
}
```

**`src/controllers/todos/sub/services/get-todos.service.test.ts`**: replace the placeholder test:

```ts
import { describe, expect, it } from "vitest";
import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
import getTodosService from "./get-todos.service.js";

describe("getTodosService.getTodos", () => {
  it("filters by status and paginates", async () => {
    const todosRepository = createTodosRepository();
    const milk = await todosRepository.create({ title: "Buy milk" });
    await todosRepository.create({ title: "Walk the dog" });
    await todosRepository.update(milk.id, { done: true });

    const service = getTodosService({ todosRepository });
    const result = await service.getTodos({ page: 1, limit: 20, done: true });

    expect(result.items.map((todo) => todo.title)).toEqual(["Buy milk"]);
    expect(result.meta).toEqual({ page: 1, limit: 20, total: 1, totalPages: 1 });
  });
});
```

### Step 7: Implement "create a todo" (`POST /api/v1/todos`)

**`src/controllers/todos/sub/validators/create-todo.validator.ts`**:

```ts
import { z } from "zod";

/** Validates the body of POST /api/v1/todos. */
export const createTodoBodySchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
});
```

**`src/controllers/todos/sub/types/create-todo.types.ts`**:

```ts
import type { z } from "zod";
import type { createTodoBodySchema } from "../validators/create-todo.validator.js";

export type CreateTodoBody = z.infer<typeof createTodoBodySchema>;
```

**`src/controllers/todos/sub/services/create-todo.service.ts`**:

```ts
import type { Todo } from "#controllers/todos/shared/todo.types.js";
import type { TodosRepository } from "#controllers/todos/shared/todos.repository.js";
import type { CreateTodoBody } from "../types/create-todo.types.js";

interface Deps {
  todosRepository: TodosRepository;
}

export default function createTodoService({ todosRepository }: Deps) {
  function createTodo(body: CreateTodoBody): Promise<Todo> {
    return todosRepository.create({ title: body.title });
  }

  return { createTodo };
}

export type CreateTodoService = ReturnType<typeof createTodoService>;
```

**The controller** (`create-todo.controller.ts`) needs **no change**: the generated version already validates the body and responds with `sendCreated` (201).

**`src/controllers/todos/sub/services/create-todo.service.test.ts`**:

```ts
import { describe, expect, it } from "vitest";
import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
import createTodoService from "./create-todo.service.js";

describe("createTodoService.createTodo", () => {
  it("creates a todo that is not done yet", async () => {
    const service = createTodoService({ todosRepository: createTodosRepository() });

    const todo = await service.createTodo({ title: "Buy milk" });

    expect(todo).toMatchObject({ title: "Buy milk", done: false });
    expect(todo.id).toBeTruthy();
  });
});
```

### Step 8: Implement "get one todo" (`GET /api/v1/todos/:id`)

**`src/controllers/todos/sub/validators/get-todo.validator.ts`**: change `z.string().min(1)` to `z.uuid()`, so invalid IDs are rejected with a 400 before reaching the service:

```ts
import { z } from "zod";

/** Validates the path params of GET /api/v1/todos/:id. */
export const getTodoParamsSchema = z.object({
  id: z.uuid(),
});
```

**`src/controllers/todos/sub/types/get-todo.types.ts`**:

```ts
import type { z } from "zod";
import type { getTodoParamsSchema } from "../validators/get-todo.validator.js";

export type GetTodoParams = z.infer<typeof getTodoParamsSchema>;
```

**`src/controllers/todos/sub/services/get-todo.service.ts`**: the service decides what "not found" means and **throws** `NotFoundError`, which the error handler turns into a 404:

```ts
import type { Todo } from "#controllers/todos/shared/todo.types.js";
import type { TodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import type { GetTodoParams } from "../types/get-todo.types.js";

interface Deps {
  todosRepository: TodosRepository;
}

export default function getTodoService({ todosRepository }: Deps) {
  async function getTodo(params: GetTodoParams): Promise<Todo> {
    const todo = await todosRepository.findById(params.id);
    if (!todo) throw new NotFoundError(`Todo ${params.id} not found`);
    return todo;
  }

  return { getTodo };
}

export type GetTodoService = ReturnType<typeof getTodoService>;
```

**The controller** needs **no change** (it validates `req.params` and uses `sendSuccess`).

**`src/controllers/todos/sub/services/get-todo.service.test.ts`**:

```ts
import { describe, expect, it } from "vitest";
import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import getTodoService from "./get-todo.service.js";

describe("getTodoService.getTodo", () => {
  it("returns the todo", async () => {
    const todosRepository = createTodosRepository();
    const created = await todosRepository.create({ title: "Buy milk" });

    const todo = await getTodoService({ todosRepository }).getTodo({ id: created.id });

    expect(todo).toEqual(created);
  });

  it("throws NotFoundError for an unknown id", async () => {
    const service = getTodoService({ todosRepository: createTodosRepository() });
    await expect(service.getTodo({ id: "missing" })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
```

### Step 9: Implement "update a todo" (`PATCH /api/v1/todos/:id`)

**`src/controllers/todos/sub/validators/update-todo.validator.ts`**: PATCH means "change only what I send", so both fields are optional, and `.refine` requires at least one:

```ts
import { z } from "zod";

/** Validates the path params of PATCH /api/v1/todos/:id. */
export const updateTodoParamsSchema = z.object({
  id: z.uuid(),
});

/** Validates the body of PATCH /api/v1/todos/:id. Send only the fields to change. */
export const updateTodoBodySchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    done: z.boolean().optional(),
  })
  .refine((body) => body.title !== undefined || body.done !== undefined, {
    message: "Send at least one field to update (title or done)",
  });
```

**`src/controllers/todos/sub/types/update-todo.types.ts`**:

```ts
import type { z } from "zod";
import type {
  updateTodoBodySchema,
  updateTodoParamsSchema,
} from "../validators/update-todo.validator.js";

export type UpdateTodoParams = z.infer<typeof updateTodoParamsSchema>;
export type UpdateTodoBody = z.infer<typeof updateTodoBodySchema>;
```

**`src/controllers/todos/sub/services/update-todo.service.ts`**:

```ts
import type { Todo } from "#controllers/todos/shared/todo.types.js";
import type { TodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import type { UpdateTodoBody, UpdateTodoParams } from "../types/update-todo.types.js";

interface Deps {
  todosRepository: TodosRepository;
}

export default function updateTodoService({ todosRepository }: Deps) {
  async function updateTodo(
    params: UpdateTodoParams,
    body: UpdateTodoBody,
  ): Promise<Todo> {
    const todo = await todosRepository.update(params.id, body);
    if (!todo) throw new NotFoundError(`Todo ${params.id} not found`);
    return todo;
  }

  return { updateTodo };
}

export type UpdateTodoService = ReturnType<typeof updateTodoService>;
```

**The controller** needs **no change**.

**`src/controllers/todos/sub/services/update-todo.service.test.ts`**:

```ts
import { describe, expect, it } from "vitest";
import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import updateTodoService from "./update-todo.service.js";

describe("updateTodoService.updateTodo", () => {
  it("changes only the fields that were sent", async () => {
    const todosRepository = createTodosRepository();
    const created = await todosRepository.create({ title: "Buy milk" });

    const todo = await updateTodoService({ todosRepository }).updateTodo(
      { id: created.id },
      { done: true },
    );

    expect(todo).toMatchObject({ title: "Buy milk", done: true });
  });

  it("throws NotFoundError for an unknown id", async () => {
    const service = updateTodoService({ todosRepository: createTodosRepository() });
    await expect(
      service.updateTodo({ id: "missing" }, { done: true }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
```

### Step 10: Implement "delete a todo" (`DELETE /api/v1/todos/:id`)

**`src/controllers/todos/sub/validators/delete-todo.validator.ts`**:

```ts
import { z } from "zod";

/** Validates the path params of DELETE /api/v1/todos/:id. */
export const deleteTodoParamsSchema = z.object({
  id: z.uuid(),
});
```

**`src/controllers/todos/sub/types/delete-todo.types.ts`**:

```ts
import type { z } from "zod";
import type { deleteTodoParamsSchema } from "../validators/delete-todo.validator.js";

export type DeleteTodoParams = z.infer<typeof deleteTodoParamsSchema>;
```

**`src/controllers/todos/sub/services/delete-todo.service.ts`**: returns nothing (`void`):

```ts
import type { TodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import type { DeleteTodoParams } from "../types/delete-todo.types.js";

interface Deps {
  todosRepository: TodosRepository;
}

export default function deleteTodoService({ todosRepository }: Deps) {
  async function deleteTodo(params: DeleteTodoParams): Promise<void> {
    const deleted = await todosRepository.delete(params.id);
    if (!deleted) throw new NotFoundError(`Todo ${params.id} not found`);
  }

  return { deleteTodo };
}

export type DeleteTodoService = ReturnType<typeof deleteTodoService>;
```

**`src/controllers/todos/sub/delete-todo.controller.ts`**: a successful delete returns **204 No Content** (empty body), so use `sendNoContent`:

```ts
import type { Request, Response } from "express";
import { sendNoContent } from "#utils/response.js";
import { validate } from "#utils/validate.js";
import type { DeleteTodoService } from "./services/delete-todo.service.js";
import { deleteTodoParamsSchema } from "./validators/delete-todo.validator.js";

interface Deps {
  deleteTodoService: DeleteTodoService;
}

/** HTTP layer only: validate input, call the service, send the response. */
export default function deleteTodoController({ deleteTodoService }: Deps) {
  async function deleteTodo(req: Request, res: Response) {
    const params = validate(deleteTodoParamsSchema, req.params);
    await deleteTodoService.deleteTodo(params);
    sendNoContent(res);
  }

  return { deleteTodo };
}
```

**`src/controllers/todos/sub/services/delete-todo.service.test.ts`**:

```ts
import { describe, expect, it } from "vitest";
import { createTodosRepository } from "#controllers/todos/shared/todos.repository.js";
import { NotFoundError } from "#errors/app-error.js";
import deleteTodoService from "./delete-todo.service.js";

describe("deleteTodoService.deleteTodo", () => {
  it("deletes the todo", async () => {
    const todosRepository = createTodosRepository();
    const created = await todosRepository.create({ title: "Buy milk" });

    await deleteTodoService({ todosRepository }).deleteTodo({ id: created.id });

    await expect(todosRepository.findById(created.id)).resolves.toBeUndefined();
  });

  it("throws NotFoundError for an unknown id", async () => {
    const service = deleteTodoService({ todosRepository: createTodosRepository() });
    await expect(service.deleteTodo({ id: "missing" })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});
```

### Step 11: Finish the API docs (route file)

The generator created placeholder docs ("TODO: describe ...", responses `{ message }`). Replace the whole of **`src/routes/todos.route.ts`** with this version. It documents the real responses (the shared `todoSchema`), a 201 for create and a 204 for delete. Keep the `// @gen:` markers:

```ts
import { Router } from "express";
import type { Container } from "#container.js";
import { todoSchema } from "#controllers/todos/shared/todo.types.js";
import todosController from "#controllers/todos/todos.controller.js";
import { errorResponses, jsonContent, registry } from "#docs/openapi.js";
import { paginatedSchema, successSchema } from "#utils/response.js";
import { getTodosQuerySchema } from "#controllers/todos/sub/validators/get-todos.validator.js";
import { createTodoBodySchema } from "#controllers/todos/sub/validators/create-todo.validator.js";
import { getTodoParamsSchema } from "#controllers/todos/sub/validators/get-todo.validator.js";
import {
  updateTodoBodySchema,
  updateTodoParamsSchema,
} from "#controllers/todos/sub/validators/update-todo.validator.js";
import { deleteTodoParamsSchema } from "#controllers/todos/sub/validators/delete-todo.validator.js";
// @gen:imports — new schema imports are added above this line

// ── API docs (shown at /docs) ─────────────────────────────────────────────────
registry.registerPath({
  method: "get",
  path: "/api/v1/todos",
  tags: ["Todos"],
  summary: "List todos (filter by status, paginated)",
  request: { query: getTodosQuerySchema },
  responses: {
    200: { description: "OK", content: jsonContent(paginatedSchema(todoSchema)) },
    ...errorResponses,
  },
});
registry.registerPath({
  method: "post",
  path: "/api/v1/todos",
  tags: ["Todos"],
  summary: "Create a todo",
  request: { body: { content: jsonContent(createTodoBodySchema) } },
  responses: {
    201: { description: "Created", content: jsonContent(successSchema(todoSchema)) },
    ...errorResponses,
  },
});
registry.registerPath({
  method: "get",
  path: "/api/v1/todos/{id}",
  tags: ["Todos"],
  summary: "Get one todo",
  request: { params: getTodoParamsSchema },
  responses: {
    200: { description: "OK", content: jsonContent(successSchema(todoSchema)) },
    ...errorResponses,
  },
});
registry.registerPath({
  method: "patch",
  path: "/api/v1/todos/{id}",
  tags: ["Todos"],
  summary: "Update a todo's title and/or status",
  request: {
    params: updateTodoParamsSchema,
    body: { content: jsonContent(updateTodoBodySchema) },
  },
  responses: {
    200: { description: "OK", content: jsonContent(successSchema(todoSchema)) },
    ...errorResponses,
  },
});
registry.registerPath({
  method: "delete",
  path: "/api/v1/todos/{id}",
  tags: ["Todos"],
  summary: "Delete a todo",
  request: { params: deleteTodoParamsSchema },
  responses: {
    204: { description: "Deleted" },
    ...errorResponses,
  },
});
// @gen:docs — new endpoint docs are added above this line

export default function todosRouter(container: Container): Router {
  const controller = todosController(container);
  const router = Router();

  router.get("/", controller.getTodos);
  router.post("/", controller.createTodo);
  router.get("/:id", controller.getTodo);
  router.patch("/:id", controller.updateTodo);
  router.delete("/:id", controller.deleteTodo);
  // @gen:routes — new routes are added above this line

  return router;
}
```

Note that API docs write path parameters as `{id}`, while Express routes use `:id`. The generator already handles this for you.

### Step 12: Add an end-to-end HTTP test

Service tests check the logic. An HTTP test checks that everything is **wired** correctly: routes, validation, status codes. Create **`src/routes/todos.route.test.ts`**:

```ts
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "#app.js";
import { createTestContainer } from "#test/test-container.js";

describe("todos API", () => {
  it("creates, reads, updates and deletes a todo", async () => {
    const app = createApp(createTestContainer());

    const created = await request(app).post("/api/v1/todos").send({ title: "Buy milk" });
    expect(created.status).toBe(201);
    const id = created.body.data.id as string;

    const updated = await request(app).patch(`/api/v1/todos/${id}`).send({ done: true });
    expect(updated.body.data).toMatchObject({ title: "Buy milk", done: true });

    const list = await request(app).get("/api/v1/todos?done=true");
    expect(list.body.meta.total).toBe(1);

    expect((await request(app).delete(`/api/v1/todos/${id}`)).status).toBe(204);
    expect((await request(app).get(`/api/v1/todos/${id}`)).status).toBe(404);
  });

  it("rejects an empty title", async () => {
    const res = await request(createApp(createTestContainer()))
      .post("/api/v1/todos")
      .send({ title: "" });
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { path: "title", message: "Title is required" },
    ]);
  });
});
```

`createTestContainer()` builds a fresh container, with a fresh in-memory repository, for each app, so tests don't affect each other.

### Step 13: Try it for real

With `npm run dev` running:

```bash
# Create
curl -X POST localhost:3000/api/v1/todos -H 'Content-Type: application/json' -d '{"title":"Buy milk"}'
# {"data":{"id":"e2f6ca31-3a22-40e7-853b-4902a2c90d60","title":"Buy milk","done":false,
#          "createdAt":"2026-12-10T09:36:41.311Z","updatedAt":"2026-12-10T09:36:41.311Z"}}

# List (copy the id from above into ID)
ID=e2f6ca31-3a22-40e7-853b-4902a2c90d60
curl localhost:3000/api/v1/todos
# {"data":[{...}],"meta":{"page":1,"limit":20,"total":1,"totalPages":1}}

# Get one
curl localhost:3000/api/v1/todos/$ID

# Mark as done
curl -X PATCH localhost:3000/api/v1/todos/$ID -H 'Content-Type: application/json' -d '{"done":true}'
# {"data":{...,"done":true,...}}

# Validation errors
curl -X PATCH localhost:3000/api/v1/todos/$ID -H 'Content-Type: application/json' -d '{}'
# {"error":{"code":"VALIDATION_ERROR","message":"Request validation failed",
#   "details":[{"path":"(root)","message":"Send at least one field to update (title or done)"}],...}}
curl localhost:3000/api/v1/todos/123
# {"error":{"code":"VALIDATION_ERROR",...,"details":[{"path":"id","message":"Invalid UUID"}],...}}

# Delete → 204, then 404
curl -i -X DELETE localhost:3000/api/v1/todos/$ID
curl localhost:3000/api/v1/todos/$ID
# {"error":{"code":"NOT_FOUND","message":"Todo e2f6ca31-... not found","requestId":"..."}}
```

Or open **http://localhost:3000/docs**, expand the **Todos** section, click **Try it out** on any endpoint and press **Execute**.

### Step 14: Run every check

```bash
npm run format && npm run lint && npm run typecheck && npm test
```

All four should pass. If you commit now, the pre-commit hook lints and formats your staged files.

**Congratulations, you've built a complete, validated, documented and tested API.** The final structure:

```
src/controllers/todos/
├── todos.controller.ts
├── shared/
│   ├── todo.types.ts
│   └── todos.repository.ts
└── sub/
    ├── get-todos.controller.ts      create-todo.controller.ts      get-todo.controller.ts
    ├── update-todo.controller.ts    delete-todo.controller.ts
    ├── services/   (5 services + 5 tests)
    ├── types/      (5 type files)
    └── validators/ (5 validators)
src/routes/todos.route.ts
src/routes/todos.route.test.ts
```

### Step 15 (optional): Store todos in PostgreSQL

Because the services only talk to the repository, switching to a database means writing **one new file** and changing **one line** in the container.

1. **Start PostgreSQL** (requires Docker):

   ```bash
   docker compose up -d db
   ```

2. **Point the app at it.** In `.env`:

   ```
   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/app
   ```

3. **Add the table.** Append to `prisma/schema.prisma`:

   ```prisma
   model Todo {
     id        String   @id @default(uuid())
     title     String
     done      Boolean  @default(false)
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt
   }
   ```

4. **Create and apply the migration** (this also regenerates the typed client):

   ```bash
   npm run db:migrate -- --name add_todos
   ```

5. **Create `src/controllers/todos/shared/todos.prisma-repository.ts`**, with the same methods as the in-memory repository but backed by the database:

   ```ts
   import type { Db } from "#db/prisma.js";
   import type { Todo } from "./todo.types.js";
   import type { TodosRepository } from "./todos.repository.js";

   interface TodoRow {
     id: string;
     title: string;
     done: boolean;
     createdAt: Date;
     updatedAt: Date;
   }

   /** The database returns Date objects; the API returns ISO strings. */
   function toTodo(row: TodoRow): Todo {
     return {
       ...row,
       createdAt: row.createdAt.toISOString(),
       updatedAt: row.updatedAt.toISOString(),
     };
   }

   /** Same methods as the in-memory repository, backed by PostgreSQL via Prisma. */
   export function createPrismaTodosRepository(db: Db): TodosRepository {
     return {
       async findAll() {
         const rows = await db.todo.findMany({ orderBy: { createdAt: "desc" } });
         return rows.map(toTodo);
       },

       async findById(id) {
         const row = await db.todo.findUnique({ where: { id } });
         return row ? toTodo(row) : undefined;
       },

       async create(data) {
         return toTodo(await db.todo.create({ data }));
       },

       async update(id, changes) {
         const { count } = await db.todo.updateMany({ where: { id }, data: changes });
         if (count === 0) return undefined;
         return this.findById(id);
       },

       async delete(id) {
         const { count } = await db.todo.deleteMany({ where: { id } });
         return count > 0;
       },
     };
   }
   ```

6. **Use it when a database is configured.** In `src/container.ts`, add the import above `// @gen:imports`:

   ```ts
   import { createPrismaTodosRepository } from "#controllers/todos/shared/todos.prisma-repository.js";
   ```

   and replace `const todosRepository = createTodosRepository();` with:

   ```ts
   // Use the database when one is configured, otherwise keep todos in memory
   const todosRepository = db ? createPrismaTodosRepository(db) : createTodosRepository();
   ```

No service, controller or test changes. Tests keep using the in-memory repository, because the test environment has no `DATABASE_URL`. Restart `npm run dev`: todos now survive restarts, and `/health/ready` reports `"database": "ok"`. Use `npm run db:studio` to look at the data.

> **Large tables:** `findAll()` + `paginateArray()` loads every row. For big tables, add a repository method that paginates in the database (`db.todo.findMany({ skip: (page - 1) * limit, take: limit })` plus `db.todo.count()`), and build the meta with `buildPaginationMeta(query, total)`.

### Step 16 (optional): Require login for changes

To let anyone read todos but require a token to create, update or delete, add `requireAuth` to those routes in `src/routes/todos.route.ts`:

```ts
import { requireAuth } from "#middlewares/auth.js";
// ...
router.post("/", requireAuth, controller.createTodo);
router.patch("/:id", requireAuth, controller.updateTodo);
router.delete("/:id", requireAuth, controller.deleteTodo);
```

To protect **every** todos route, add `router.use(requireAuth);` before the route lines. For admins only, add `requireRole("admin")` after `requireAuth`. In the docs, add `security: [{ [bearerAuth.name]: [] }]` and `...authErrorResponses` to those endpoints (import both from `#docs/openapi.js`).

Your HTTP test will now get 401s. Send a token in the test:

```ts
import { signToken } from "#middlewares/auth.js";
const token = signToken(
  { id: "alice", roles: [] },
  "test-secret-that-is-at-least-32-characters-long",
);
await request(app)
  .post("/api/v1/todos")
  .set("Authorization", `Bearer ${token}`)
  .send({ title: "x" });
```

(The secret above is the one set for tests in `vitest.config.ts`.)

---

## 11. How-to recipes

### 11.1 Add an endpoint to an existing feature

```bash
npm run gen:controller -- monitor dividends
```

Then implement the service, adjust the validator and types, pass real dependencies in `container.ts` (e.g. `dividendsService({ t212 })`), update the docs in the route file, and fix the generated test.

### 11.2 Add a new feature

Run the generator with a new feature name. It creates the feature controller and route file and mounts the feature at `/api/v1/<feature>`:

```bash
npm run gen:controller -- users get-users --path /
```

### 11.3 Write an endpoint by hand (without the generator)

Create the same files the generator would (see [section 12](#12-code-generator-reference)), then wire them yourself:

1. Add the service to `container.ts`.
2. Spread the sub-controller in `<feature>.controller.ts`.
3. Add `router.<method>(path, controller.<handler>)` and a `registry.registerPath` docs block in `routes/<feature>.route.ts`.
4. For a new feature, also mount the router in `routes/index.ts`.

### 11.4 Add an environment variable

1. Add it to the schema in `src/config/env.ts`, e.g. `STRIPE_API_KEY: optional(z.string().min(1)),` or `CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(60),`.
2. Add it, with a comment, to `.env.example`.
3. Add it to your own `.env`.
4. Use it via `import { env } from "#config/env.js"`. Better still, pass it into services through `container.ts`.
5. If tests need a specific value, add it under `test.env` in `vitest.config.ts`.

### 11.5 Call another external API

Follow `src/integrations/trading212/`:

1. Create `src/integrations/<name>/<name>.client.ts` with a factory `create<Name>Client({ baseUrl, apiKey, timeoutMs, fetchFn })` that returns typed methods.
2. Put response types in `<name>.types.ts`.
3. Use `AbortSignal.timeout(...)` for every request. Map failures to `UpstreamError` (502) and missing config to `ServiceUnavailableError` (503).
4. Add its env vars (11.4), create it in `container.ts`, and pass it to the services that need it.
5. Test it with a fake `fetchFn` (see `trading212.client.test.ts`).

### 11.6 Return errors

```ts
throw new NotFoundError(`Order ${id} not found`);
throw new ForbiddenError("You can only edit your own orders");
throw new AppError("Email already registered", 409, "CONFLICT");
throw new UpstreamError("Payment provider failed", {
  cause: err,
  details: { provider: "stripe" },
});
```

Don't catch errors just to rethrow or log them. The error handler and request logger already do that.

### 11.7 Protect routes and check roles

```ts
import { requireAuth, requireRole } from "#middlewares/auth.js";

router.get("/me", requireAuth, controller.getMe); // logged in
router.delete("/:id", requireAuth, requireRole("admin"), controller.remove); // admins only
router.use(requireAuth); // every route registered AFTER this line in this router
```

In the controller, `req.user` is `{ id, roles }`. Pass the user ID to the service if it needs it (e.g. `service.createOrder(req.user!.id, body)`).

**Login:** the template verifies tokens but doesn't include user accounts. A typical login endpoint finds the user, checks the password hash (e.g. with `bcrypt` or `argon2`), then returns `signToken({ id: user.id, roles: user.roles }, env.JWT_SECRET)`.

### 11.8 Paginate a list

Validator: `paginationQuerySchema.extend({ ...filters })`. Service: return `paginateArray(items, query)` for in-memory data, or `{ items, meta: buildPaginationMeta(query, total) }` when the database paginates. Controller: `sendPaginated(res, page)`. Docs: `jsonContent(paginatedSchema(itemSchema))`.

### 11.9 Log something

```ts
// In a controller (has the request ID automatically):
req.log.info({ orderId }, "Order created");

// Anywhere else (service, job, startup):
import { logger } from "#utils/logger.js";
logger.warn({ attempt, err }, "Retrying payment");
```

Put data in the **first argument as an object** and the message second. That makes logs searchable. Never log passwords, tokens or full card numbers.

### 11.10 Add a database table

1. `docker compose up -d db` and set `DATABASE_URL` in `.env`.
2. Add a `model` in `prisma/schema.prisma`.
3. `npm run db:migrate -- --name describe_the_change`. This creates `prisma/migrations/<timestamp>_describe_the_change/migration.sql`, applies it and regenerates the client.
4. Use `container.db` (type `Db`), ideally inside a repository (tutorial step 15). Remember that `db` is `undefined` when no `DATABASE_URL` is set.
5. Commit the migration files. In production, run `npm run db:deploy` (or the Docker `migrate` image) before starting the new version.

### 11.11 Add a background job

1. Create `src/jobs/<name>.job.ts`:

   ```ts
   import type { Container } from "#container.js";
   import type { JobDefinition } from "./index.js";

   export default function cleanupJob({ db }: Pick<Container, "db">): JobDefinition {
     return {
       name: "cleanup",
       schedule: "0 3 * * *", // every day at 03:00
       async run(log) {
         // ... do the work, e.g. via a service
         log.info({ db: Boolean(db) }, "Cleanup done");
       },
     };
   }
   ```

2. Add it to the array in `defineJobs()` in `src/jobs/index.ts`.
3. Set `JOBS_ENABLED=true`.

Cron format: `minute hour day-of-month month day-of-week`. Examples: `*/5 * * * *` (every 5 minutes), `0 * * * *` (hourly), `0 9 * * 1-5` (09:00 Mon–Fri).

### 11.12 Add global middleware

Install it (e.g. `npm install compression` + `npm install -D @types/compression`) and register it in `src/app.ts` **in the right position**. Things that must see every request go near the top, things that need the parsed body go after the body parsers, and everything goes before `routes(app, container)`. For middleware that applies to one feature only, use `router.use(...)` in that feature's route file.

### 11.13 Add a new API version

Create a `v2` router in `src/routes/index.ts` next to `v1` (`app.use("/api/v2", v2)`). Mount new or changed features there and keep `v1` working for existing clients.

### 11.14 Remove the example Trading 212 code

1. Delete `src/controllers/monitor/`, `src/routes/monitor.route.ts`, `src/integrations/trading212/` and `src/jobs/market-value-snapshot.job.ts`.
2. In `src/container.ts`, remove the `createTrading212Client` import and `t212` creation, the `marketValueService` and `positionsService` imports and entries.
3. In `src/routes/index.ts`, remove the `monitorRouter` import and the `v1.use("/monitor", ...)` line.
4. In `src/jobs/index.ts`, remove the `marketValueSnapshotJob` import and return `[]` (or your own jobs) from `defineJobs`.
5. In `src/config/env.ts` and `.env.example`, remove the `T212_*` variables.
6. In `src/app.test.ts`, the tests that call `/api/v1/monitor/...` check generic behaviour (response shape, errors, validation, metrics). Point them at one of your own endpoints and update the `buildApp` overrides.
7. Run `npm run typecheck && npm run lint && npm test`. Any leftover reference will show up as an error.

You can remove the `auth` example the same way (`src/controllers/auth/`, `src/routes/auth.route.ts`, its mount and its tests), but you'll usually want to keep it.

### 11.15 Remove the database support

If you'll never use a database, remove `prisma/`, `prisma.config.ts`, `src/db/`, the `db` lines in `container.ts` and in the readiness check, the `db:*` and `postinstall` scripts, `prisma generate &&` from `build`, the `#generated` reference, `DATABASE_URL` from the env files, the `migrate` stage and `db` service from Docker, and the packages `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg` and `@types/pg`.

---

## 12. Code generator reference

```bash
npm run gen:controller -- <feature> <name> [--method get|post|put|patch|delete] [--path /custom]
```

| Argument    | Required | Default   | Rules                                                                                                                      |
| ----------- | -------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `<feature>` | yes      | —         | kebab-case (`orders`, `user-profiles`). Becomes the folder `controllers/<feature>/` and the URL prefix `/api/v1/<feature>` |
| `<name>`    | yes      | —         | kebab-case (`get-order`, `open-positions`). Becomes the file names                                                         |
| `--method`  | no       | `get`     | HTTP method                                                                                                                |
| `--path`    | no       | `/<name>` | Route path inside the feature. Must start with `/`. Use `/` for the feature root and `/:id` for a path parameter           |

**Created files** (in `src/controllers/<feature>/sub/`):

| File                              | Contents                                                                                                     |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `<name>.controller.ts`            | Handler: validates the inputs, calls the service, responds (`sendCreated` for POST, `sendSuccess` otherwise) |
| `services/<name>.service.ts`      | Service with a placeholder that returns `{ message: "<name> works" }`                                        |
| `services/<name>.service.test.ts` | Test for the placeholder                                                                                     |
| `types/<name>.types.ts`           | Input types + a response schema/type (`{ message }`)                                                         |
| `validators/<name>.validator.ts`  | Input schemas                                                                                                |

**Where the input comes from:**

| Method and path                           | Schemas generated                         | Validated from            | Service signature  |
| ----------------------------------------- | ----------------------------------------- | ------------------------- | ------------------ |
| `GET` / `DELETE` without `:param`         | `<name>QuerySchema`                       | `req.query`               | `fn(query)`        |
| `GET` / `DELETE` with `:param`            | `<name>ParamsSchema`                      | `req.params`              | `fn(params)`       |
| `POST` / `PUT` / `PATCH` without `:param` | `<name>BodySchema`                        | `req.body`                | `fn(body)`         |
| `POST` / `PUT` / `PATCH` with `:param`    | `<name>ParamsSchema` + `<name>BodySchema` | `req.params` + `req.body` | `fn(params, body)` |

Every `:param` in the path becomes a field `z.string().min(1)` in the params schema. In the docs, `:id` is written as `{id}` automatically.

**Handler names:** the method's verb + the name in PascalCase, where the verbs are `get` / `create` (POST) / `replace` (PUT) / `update` (PATCH) / `delete`. If the name already starts with one of those verbs, it's used as-is. Examples: `positions` + GET → `getPositions`; `create-order` + POST → `createOrder`; `orders` + POST → `createOrders`.

**Updated files:**

- `src/container.ts`: import above `// @gen:imports`, and `<name>Service: <name>Service(),` above `// @gen:services`.
- `src/controllers/<feature>/<feature>.controller.ts`: import above `// @gen:imports`, and `...<name>Controller(container),` above `// @gen:controllers`.
- `src/routes/<feature>.route.ts`: schema imports above `// @gen:imports`, a docs block above `// @gen:docs`, and the route line above `// @gen:routes`.
- For a **new feature**, it creates the aggregator and route file and adds the import and mount to `src/routes/index.ts` (`// @gen:imports`, `// @gen:routes`).

It finishes by running Prettier on every created or updated file.

**It stops with an error if:** an argument is missing or isn't kebab-case, `--method` is invalid, `--path` doesn't start with `/`, **any file it would create already exists** (it never overwrites), or a `// @gen:` marker is missing (put it back and retry).

**After generating:** implement the service, edit the validator (add real fields) and the response schema, pass real dependencies to the service in `container.ts`, update the docs summary and responses in the route file, and replace the placeholder test.

---

## 13. Testing guide

- **Runner:** Vitest (`npm test`, `npm run test:watch`, `npm run test:coverage`).
- **Where tests live:** next to the code, named `*.test.ts`. Services: `sub/services/<name>.service.test.ts`. Integrations: next to the client. HTTP tests: `src/app.test.ts` or `src/routes/<feature>.route.test.ts`.
- **Test environment:** set in `vitest.config.ts` (no logs, fixed `JWT_SECRET`, no database, no jobs).

**Unit-test a service:** call the factory with fake dependencies:

```ts
const service = positionsService({
  t212: { getOpenPositions: async () => [/* fake positions */] },
});
const result = await service.getPositions({ page: 1, limit: 20, sort: "value" });
```

Thanks to `Pick<Trading212Client, "getOpenPositions">` in the service's `Deps`, a fake only needs the methods the service actually uses.

**Test over HTTP:** use `createApp` + `createTestContainer` + Supertest. No port is opened:

```ts
const app = createApp(
  createTestContainer({
    marketValueService: {
      getMarketValue: async () => {
        throw new UpstreamError("boom");
      },
    },
  }),
);
const res = await request(app).get("/api/v1/monitor/market-value");
expect(res.status).toBe(502);
```

**Protected routes:** sign a token with the test secret (see tutorial step 16).

**Mock functions:** `vi.fn()` creates a function that records its calls (see `trading212.client.test.ts`).

**Coverage:** `npm run test:coverage` writes `coverage/index.html`. CI fails if coverage drops below the thresholds in `vitest.config.ts`.

---

## 14. Code quality: linting, formatting, git hooks, editor

| Tool                                 | What it does                                                                   | When it runs                                        |
| ------------------------------------ | ------------------------------------------------------------------------------ | --------------------------------------------------- |
| **TypeScript** (`npm run typecheck`) | Finds type errors                                                              | In the editor while typing, in CI                   |
| **ESLint** (`npm run lint`)          | Finds bugs and bad patterns (missing `await`, unused variables, wrong imports) | In the editor, on save (auto-fix), on commit, in CI |
| **Prettier** (`npm run format`)      | Formats code consistently                                                      | On save, on commit, in CI (`format:check`)          |
| **EditorConfig**                     | Basic whitespace and line-ending settings                                      | In the editor                                       |
| **husky + lint-staged**              | Runs ESLint `--fix` and Prettier on staged files before each commit            | `git commit`                                        |

If a commit is blocked, read the ESLint output, fix the problem, `git add` the file again and commit. In an emergency, `git commit --no-verify` skips the hook, but CI will still catch the problem.

---

## 15. Docker and deployment

### The Dockerfile stages

| Stage       | Based on         | What it does                                                                                                                                                                                                                                                                                                                  |
| ----------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `base`      | `node:24-alpine` | Small Linux + Node; working directory `/app`                                                                                                                                                                                                                                                                                  |
| `deps`      | `base`           | `npm ci --ignore-scripts`: all dependencies, needed to build                                                                                                                                                                                                                                                                  |
| `build`     | `deps`           | Copies the configs, `prisma/` and `src/`, runs `prisma generate` and compiles with `tsc -p tsconfig.build.json`                                                                                                                                                                                                               |
| `migrate`   | `deps`           | A one-off image that runs `prisma migrate deploy`                                                                                                                                                                                                                                                                             |
| `prod-deps` | `base`           | `npm ci --omit=dev --ignore-scripts`: runtime dependencies only, npm cache cleared                                                                                                                                                                                                                                            |
| `runtime`   | `base`           | **The final image.** `NODE_ENV=production`; copies `package.json` (needed for `"type"` and the `#` aliases), production `node_modules` and `dist/`; runs as the non-root `node` user; exposes port 3000; health check `wget http://127.0.0.1:$PORT/health/live` every 30 s; starts `node --enable-source-maps dist/server.js` |

`--ignore-scripts` skips `postinstall` and `prepare` inside Docker. Prisma is generated explicitly in the build stage, and git hooks aren't needed there.

### docker-compose.yml

| Service   | What it does                                                                                                                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `db`      | PostgreSQL 17 (user `postgres`, password `postgres`, database `app`), port 5432, data kept in the `pgdata` volume, health check with `pg_isready`                                                                                                |
| `migrate` | Builds the `migrate` target, waits until `db` is healthy, applies migrations, then exits                                                                                                                                                         |
| `app`     | Builds the `runtime` target, loads `.env` if present, sets `NODE_ENV=production`, `PORT=3000` and `DATABASE_URL` pointing at `db`; starts only after `db` is healthy **and** `migrate` finished successfully; restarts unless stopped; port 3000 |

```bash
docker compose up -d db               # only the database (for npm run dev)
docker compose up --build             # the whole stack, production build
docker compose run --rm migrate       # apply migrations manually
docker compose logs -f app            # follow the app logs
docker compose down                   # stop (add -v to also delete the database volume)
```

The credentials in `docker-compose.yml` are for local use only.

### Deploying

1. Build the image: `docker build --target runtime -t my-api .`
2. Run migrations once per release (`npm run db:deploy` or the `migrate` image) **before** starting the new version.
3. Run the container with environment variables from your platform's secret manager, not a `.env` file.
4. Point the platform's health checks at `/health/live` (liveness) and `/health/ready` (readiness).

### Production checklist

- [ ] `NODE_ENV=production`.
- [ ] A long random `JWT_SECRET` (different from development).
- [ ] `CORS_ORIGINS` set to your real front-end URL(s).
- [ ] `TRUST_PROXY` matches your setup (e.g. `1` behind one load balancer).
- [ ] `/docs` is off (default in production) unless you want public docs.
- [ ] `/metrics` is reachable only from your monitoring network (restrict it at the proxy/firewall) or `METRICS_ENABLED=false`.
- [ ] With **more than one instance**: move the rate limiter to a shared store (e.g. Redis via `rate-limit-redis`), and run jobs on only one instance (or move them to a queue such as BullMQ).
- [ ] Migrations run before each deploy.
- [ ] Logs are collected (stdout JSON) and alerts are set up on `error`/`fatal`.

---

## 16. Continuous integration (CI)

`.github/workflows/ci.yml` runs on pushes to `main` and on pull requests. A newer run on the same branch cancels the older one.

**Job `check`** (Ubuntu, Node from `.nvmrc`, npm cache):

1. `npm ci`
2. `npm run lint`
3. `npm run format:check`
4. `npm run typecheck`
5. `npm run test:coverage` (fails below the thresholds)
6. `npm run build`
7. `npm audit --omit=dev --audit-level=critical` (fails on critical vulnerabilities in runtime dependencies)

**Job `docker`** (runs after `check` passes): builds the `runtime` image with Docker Buildx and GitHub Actions caching. It doesn't push anywhere. Add a push step to your registry when you're ready to deploy.

---

## 17. Conventions cheat sheet

| Thing                          | Convention                                                                 | Example                                                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| File names                     | kebab-case + role suffix                                                   | `get-todo.controller.ts`, `get-todo.service.ts`, `get-todo.validator.ts`, `get-todo.types.ts`, `*.test.ts`, `*.route.ts`, `*.job.ts`, `*.client.ts` |
| Feature folders                | kebab-case, usually plural                                                 | `todos`, `order-items`                                                                                                                              |
| Functions / variables          | camelCase                                                                  | `getTodo`, `todosRepository`                                                                                                                        |
| Types / interfaces             | PascalCase                                                                 | `Todo`, `GetTodoParams`, `TodosRepository`                                                                                                          |
| zod schemas                    | camelCase + `Schema`                                                       | `todoSchema`, `getTodoParamsSchema`, `createTodoBodySchema`                                                                                         |
| Controllers, services, routers | **default export** of a factory function                                   | `export default function getTodoService(deps) {...}`                                                                                                |
| Shared helpers                 | named exports                                                              | `export function validate(...)`                                                                                                                     |
| Service type                   | `ReturnType<typeof factory>`                                               | `export type GetTodoService = ReturnType<typeof getTodoService>`                                                                                    |
| Dependencies                   | an object parameter `Deps`                                                 | `({ todosRepository }: Deps)`                                                                                                                       |
| Imports                        | `#` alias outside the feature, relative inside; always `.js`               | `#utils/validate.js`, `../types/get-todo.types.js`                                                                                                  |
| Type-only imports              | `import type`                                                              | `import type { Request } from "express"`                                                                                                            |
| Unused parameters              | prefix `_`                                                                 | `(_req, res)`                                                                                                                                       |
| Env vars                       | `SCREAMING_SNAKE_CASE`, read only via `env`                                | `env.JWT_SECRET`                                                                                                                                    |
| URLs                           | `/api/v1/<feature>[/<id>]`, plural nouns, kebab-case                       | `/api/v1/order-items/:id`                                                                                                                           |
| Responses                      | helpers from `#utils/response.js`                                          | `sendSuccess`, `sendPaginated`                                                                                                                      |
| Errors                         | throw classes from `#errors/app-error.js`, never `res.status(...)` by hand | `throw new NotFoundError()`                                                                                                                         |
| Logging                        | `req.log` / `logger`, never `console.log`                                  | `req.log.info({ id }, "Created")`                                                                                                                   |
| Business logic                 | only in services                                                           | —                                                                                                                                                   |
| Shared feature code            | `controllers/<feature>/shared/`                                            | `todos.repository.ts`                                                                                                                               |

---

## 18. Troubleshooting and FAQ

**The app exits immediately with "Invalid environment configuration".**
A variable in `.env` is missing or invalid. The message names it. Common causes: `JWT_SECRET` shorter than 32 characters, a `CORS_ORIGINS` entry that isn't a full URL (it needs `http://` or `https://`), or a non-numeric `PORT`.

**`Error: listen EADDRINUSE: address already in use :::3000`**
Another process (often another `npm run dev`) uses the port. Stop it, or set a different `PORT` in `.env`. On Linux/macOS, find it with `lsof -i :3000`.

**`ERR_MODULE_NOT_FOUND` / "Cannot find module './something'"**
A relative or `#` import is missing its `.js` extension, or the path is wrong. Write `"./x.js"`, not `"./x"` or `"./x.ts"`.

**`Cannot find package '#utils/...'` or `#` imports fail when running a file directly**
Plain `node`/`tsx` without `--conditions=development` resolves `#` to `dist/`. Use the npm scripts (`npm run dev`), or add `--conditions=development` (e.g. `npx tsx --conditions=development path/to/file.ts`). For `npm start`, run `npm run build` first.

**VS Code shows errors that `npm run typecheck` doesn't (or errors for deleted or moved files).**
Run **"TypeScript: Select TypeScript Version" → "Use Workspace Version"**, then **"TypeScript: Restart TS Server"** (`Ctrl+Shift+P`). Close tabs of files that no longer exist. If a tab shows unsaved changes (●) for a file that changed on disk, use **"File: Revert File"**, not save.

**`Cannot find module '#generated/prisma/client.js'`**
The Prisma client hasn't been generated. Run `npm run db:generate` (it normally runs on `npm install`).

**I get `503 SERVICE_UNAVAILABLE` from the monitor endpoints.**
There's no `T212_API_KEY` in `.env`. That's expected for the example.

**I get `503` "Authentication is not configured".**
Set `JWT_SECRET` (≥ 32 characters) in `.env` and restart.

**I get `429 RATE_LIMITED` while developing.**
Raise `RATE_LIMIT_MAX` in `.env` (e.g. `1000`) and restart.

**The browser says "blocked by CORS policy".**
Add your front-end's exact origin (scheme + host + port, e.g. `http://localhost:5173`) to `CORS_ORIGINS`.

**`/docs` returns 404.**
Docs are off when `NODE_ENV=production`, unless `DOCS_ENABLED=true`.

**`/health/ready` returns 503.**
The database check failed: is PostgreSQL running (`docker compose up -d db`) and is `DATABASE_URL` correct? The log line contains the error.

**The pre-commit hook doesn't run.**
The hook needs a git repository and `npm install` (which runs `husky`). Check that `.husky/pre-commit` exists and that `git config core.hooksPath` prints `.husky/_`.

**The generator says a marker was not found.**
Someone deleted a `// @gen:...` comment. Add it back in the place described in [section 12](#12-code-generator-reference).

**Why does a handler in a controller return without `try/catch`?**
Express 5 forwards errors from async handlers to the error handler automatically.

**Where do I put code used by two features?**
In `src/utils/` (helpers), `src/integrations/` (external APIs), `src/errors/` or `src/types/`. Code used by several endpoints of **one** feature goes in `controllers/<feature>/shared/`.

---

## 19. Known limitations and notes

- **TypeScript 6.0, not 7.** TypeScript 7 (the new native compiler) isn't yet supported by typescript-eslint, so the project pins `typescript@~6.0`. Upgrade when typescript-eslint adds support.
- **`npm audit` shows high-severity findings in `effect`**, a dependency of Prisma's CLI tooling (used at build time, not by the running server). CI fails only on **critical** findings in runtime dependencies. Re-check after Prisma updates.
- **The rate limiter is in memory**, so each instance counts separately. Use a shared store (Redis) when you run multiple instances.
- **Jobs run in every instance** that has `JOBS_ENABLED=true`. Enable them on one instance only, or move to a queue.
- **In-memory pagination** (`paginateArray`) loads all items first. Paginate in the database for large tables.
- **Trading 212 example:** the endpoint paths and authentication used by the client (`/equity/account/info`, `/equity/account/cash`, `/equity/portfolio`; key or key + secret) follow Trading 212's public API v0. Check their current documentation before relying on it with real money, and keep `T212_ENV=demo` while testing.
