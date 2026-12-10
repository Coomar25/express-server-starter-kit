# create-express-server-starter-kit

Create a production-ready **Express 5 + TypeScript** API in one command.

```bash
npm create express-server-starter-kit@latest my-api
cd my-api
npm run dev
```

Then open http://localhost:3000/docs.

## What you get

- Express 5, TypeScript (strict), native ES modules, Node 24
- A layered structure: routes → controllers → services, with dependency injection
- Request validation with zod; consistent `{ data }` / `{ error }` responses and typed errors
- Structured logging (pino) with request IDs
- JWT auth (`requireAuth`, `requireRole`)
- OpenAPI docs + Swagger UI generated from your validation schemas
- Prometheus metrics, liveness/readiness health checks
- Helmet, CORS, rate limiting, body size limits
- Optional PostgreSQL via Prisma
- Background jobs (cron)
- Vitest + Supertest with coverage thresholds
- ESLint, Prettier, pre-commit hook
- Multi-stage Dockerfile, Docker Compose, GitHub Actions CI
- A code generator: `npm run gen:controller -- todos get-todos`

The generated project's `README.md` is a complete guide covering every file, every convention, and a step-by-step tutorial.

Source code, issues and the full guide: [github.com/Coomar25/express-server-starter-kit](https://github.com/Coomar25/express-server-starter-kit).

## Options

```bash
npm create express-server-starter-kit@latest my-api -- --skip-install --skip-git
```

| Option            | Effect                                               |
| ----------------- | ---------------------------------------------------- |
| `--skip-install`  | Don't install dependencies                           |
| `--skip-git`      | Don't run `git init` (the pre-commit hook needs git) |
| `-h`, `--help`    | Show help                                            |
| `-v`, `--version` | Show the version                                     |

With npm, options go after `--`. With `npx create-express-server-starter-kit my-api --skip-git`, they don't need it.

Leave out the project name to be asked for one. Use `.` to create the project in the current (empty) folder.

## What the command does

1. Copies the template into the new folder. The folder must not exist yet or must be empty.
2. Sets the project name (from the folder name) and version `0.1.0` in `package.json`.
3. Creates `.env` from `.env.example` with a newly generated `JWT_SECRET`.
4. Runs `git init -b main`. It skips this if the folder is already inside a git repository.
5. Installs dependencies with the package manager you ran it with (npm, pnpm, yarn or bun).

Requires Node.js 22.12 or later (24 recommended).

---

## For maintainers: publishing

This package lives in the `create/` folder of the starter repository. Its `template/` folder is **generated**: `scripts/sync-template.js` copies the starter project into it automatically before every `npm pack` / `npm publish`. Never edit `template/` by hand; change the starter project instead.

The sync uses git's file list, so everything in the starter's `.gitignore` (`node_modules`, `dist`, `.env`, `src/generated`, ...) is left out. It also excludes `create/` itself and the AI-assistant folders (`.agents`, `.claude`, `.windsurf`, `skills-lock.json`). It refuses to run if a `.env`-style file or `.npmrc` would be included. `.gitignore` is stored as `_gitignore`, because npm never publishes `.gitignore` files, and the CLI renames it back.

### Release checklist

Run all of these from the `create/` folder.

```bash
# 1. Make sure the starter itself is healthy (from the repository root)
#    npm run lint && npm run typecheck && npm test && npm run build

# 2. Build the package and look at what will be published
npm pack                       # runs the sync, writes create-express-server-starter-kit-<version>.tgz
tar -tzf create-express-server-starter-kit-*.tgz | less

# 3. Try it exactly like a user would
npx ./create-express-server-starter-kit-*.tgz /tmp/try-it
cd /tmp/try-it && npm run typecheck && npm test && npm run dev

# 4. Publish (first time: npm login)
npm publish --access public

# 5. Later releases: bump the version (1.0.0 → 1.0.1), then publish
npm version patch              # or minor / major
npm publish
```

Delete the `.tgz` files afterwards; they're git-ignored.

**Versioning:** use `patch` for fixes, `minor` for new features in the template, and `major` for changes that alter the generated project's structure in a breaking way. Projects that were already created are never updated automatically.
