## Why

The project has outgrown a single-package layout. The roadmap includes a BullMQ worker process and a React frontend — both need their own package.json, tsconfig, and build tooling. Restructuring into an npm workspaces monorepo now establishes the directory conventions before adding new packages, so the API code only moves once.

## What Changes

- Move all NestJS application code from `src/` to `api/src/`
- Move `prisma/` (schema + migrations) to `api/prisma/`
- Move package-specific configs (`package.json`, `tsconfig.json`, `nest-cli.json`, `.eslintrc.js`, `Dockerfile`, `.env.example`) into `api/`
- Create a root `package.json` with npm workspaces pointing to `api`
- Update `docker-compose.yml` build context from `.` to `./api`
- Update `.gitignore` for new paths (`api/dist`, `api/uploads`, `api/node_modules`)
- Update `.github/workflows/ci.yml` for workspace-aware commands
- Create placeholder directories `worker/` and `frontend/` with README stubs
- Update root `CLAUDE.md` and `README.md` to reflect monorepo layout

## Non-goals

- **No BullMQ integration** — the EventEmitter pipeline stays as-is
- **No Redis** — no new infrastructure dependencies
- **No frontend build** — just a placeholder directory
- **No worker extraction** — all current backend code moves together into `api/`
- **No behavior changes** — all endpoints, tests, and processing logic remain identical
- **No new npm packages** — purely structural reorganization
- **No shared packages** — no `packages/common` or cross-workspace dependencies yet

## Capabilities

### New Capabilities

- `monorepo-layout`: npm workspaces root structure, directory conventions, root convenience scripts, and placeholder packages for future worker/frontend

### Modified Capabilities

_(none — no spec-level behavior changes, only file locations change)_

## Impact

- **All source files**: Every `src/` file moves to `api/src/` (internal imports unchanged since relative paths are preserved)
- **Config files**: `package.json`, `tsconfig.json`, `nest-cli.json`, `.eslintrc.js`, `Dockerfile` move to `api/` with path adjustments
- **Prisma**: Schema and migrations move to `api/prisma/`; `@prisma/client` generation resolves via workspace package root
- **Docker**: Build context changes from `.` to `./api`; Dockerfile internal paths stay the same
- **CI**: Workflow updated to use workspace flags or root convenience scripts
- **Developer workflow**: `npm run dev` from root delegates to api workspace; `.env` lives in `api/`
- **Git history**: Using `git mv` to preserve file history tracking
