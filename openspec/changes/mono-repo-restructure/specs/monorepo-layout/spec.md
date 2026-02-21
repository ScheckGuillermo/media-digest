## ADDED Requirements

### Requirement: npm workspaces root package

The repository root SHALL have a `package.json` that declares npm workspaces. It MUST set `"private": true` and include `"workspaces": ["api"]`. It MUST NOT include application dependencies — only workspace declarations and convenience scripts.

#### Scenario: Root package.json structure

- **WHEN** a developer inspects the root `package.json`
- **THEN** it contains `"private": true`, `"workspaces": ["api"]`, and scripts that delegate to the api workspace

#### Scenario: npm install from root

- **WHEN** a developer runs `npm install` from the repository root
- **THEN** all api workspace dependencies are installed and hoisted to root `node_modules`

### Requirement: Root convenience scripts

The root `package.json` SHALL include convenience scripts that delegate to the api workspace: `dev`, `build`, `test`, and `lint`.

#### Scenario: npm test from root

- **WHEN** a developer runs `npm test` from the repository root
- **THEN** the api workspace's test suite executes and all 13 existing tests pass

#### Scenario: npm run build from root

- **WHEN** a developer runs `npm run build` from the repository root
- **THEN** the api workspace's NestJS build runs and produces `api/dist/`

### Requirement: API workspace package

All current NestJS source code SHALL reside under `api/src/`. The `api/` directory MUST contain its own `package.json`, `tsconfig.json`, `nest-cli.json`, `.eslintrc.js`, `Dockerfile`, and `.env.example`. The internal module structure (`media/`, `processing/`, `transcription/`, `summarization/`, `storage/`, `prisma/`, `config/`, `common/`, `health/`) MUST be preserved exactly.

#### Scenario: API source structure preserved

- **WHEN** a developer inspects `api/src/`
- **THEN** all NestJS modules (`media/`, `processing/`, `transcription/`, `summarization/`, `storage/`, `prisma/`, `config/`, `common/`, `health/`, `app.module.ts`, `main.ts`) are present with identical contents

#### Scenario: API builds independently

- **WHEN** a developer runs `npm run build` from the `api/` directory
- **THEN** TypeScript compiles successfully and outputs to `api/dist/`

#### Scenario: API tests pass

- **WHEN** a developer runs `npm test` from the `api/` directory
- **THEN** all 13 existing test files pass with identical results

### Requirement: Prisma schema in API workspace

The Prisma schema and all migrations SHALL reside under `api/prisma/`. The `@prisma/client` generation MUST resolve the schema via the `api/` package root convention (`api/prisma/schema.prisma`).

#### Scenario: Prisma generate succeeds

- **WHEN** a developer runs `npx prisma generate` from the `api/` directory
- **THEN** the Prisma client is generated successfully using `api/prisma/schema.prisma`

#### Scenario: Prisma migrate works

- **WHEN** a developer runs `npx prisma migrate dev` from the `api/` directory
- **THEN** migrations execute against the database using the schema at `api/prisma/schema.prisma`

### Requirement: Docker Compose integration

The `docker-compose.yml` at the repository root SHALL build the API service with context set to `./api`. The Dockerfile inside `api/` MUST produce a working container identical in behavior to the current setup.

#### Scenario: Docker Compose builds and runs

- **WHEN** a developer runs `docker-compose up` from the repository root
- **THEN** PostgreSQL and the API container start, with the API accessible on port 3000

#### Scenario: API container serves requests

- **WHEN** the API container is running via Docker Compose
- **THEN** `GET /api/health` returns a 200 response with database connectivity status

### Requirement: ESLint config in API workspace

The ESLint configuration SHALL reside at `api/.eslintrc.js`, scoped to the API workspace. There MUST NOT be a root-level ESLint config. The config MUST reference `api/tsconfig.json` for type-aware linting.

#### Scenario: Lint passes from API workspace

- **WHEN** a developer runs `npm run lint` from the `api/` directory
- **THEN** ESLint runs against `api/src/` with no errors

#### Scenario: No root ESLint config

- **WHEN** a developer inspects the repository root
- **THEN** there is no `.eslintrc.js` or `.eslintrc.json` file at root level

### Requirement: Environment file location

The `.env` file and `.env.example` SHALL reside in `api/`. NestJS `ConfigModule` MUST load environment variables from `api/.env` when run via workspace scripts.

#### Scenario: Local dev loads env from api directory

- **WHEN** a developer creates `api/.env` from `api/.env.example` and runs `npm run dev` from root
- **THEN** NestJS loads the environment variables from `api/.env`

### Requirement: CI workflow compatibility

The GitHub Actions CI workflow SHALL work with the monorepo structure. It MUST run lint, build, and test for the api workspace.

#### Scenario: CI pipeline succeeds

- **WHEN** a PR is opened against main
- **THEN** the CI workflow installs dependencies, lints, builds, and tests the api workspace successfully

### Requirement: Updated gitignore

The `.gitignore` SHALL include paths for the monorepo layout: `api/dist/`, `api/node_modules/`, `api/uploads/`, and root `node_modules/`.

#### Scenario: Build artifacts excluded

- **WHEN** a developer builds the api workspace
- **THEN** `api/dist/` is excluded from git tracking

#### Scenario: Uploads excluded

- **WHEN** a developer runs the API locally and files are uploaded
- **THEN** `api/uploads/` is excluded from git tracking

### Requirement: Placeholder directories

The repository SHALL contain `worker/` and `frontend/` directories, each with a `README.md` explaining their future purpose. These directories MUST NOT contain `package.json` files or be listed in the workspaces array.

#### Scenario: Worker placeholder exists

- **WHEN** a developer inspects the `worker/` directory
- **THEN** it contains only a `README.md` describing the future BullMQ async processing pipeline

#### Scenario: Frontend placeholder exists

- **WHEN** a developer inspects the `frontend/` directory
- **THEN** it contains only a `README.md` describing the future React web UI

#### Scenario: Placeholders not in workspaces

- **WHEN** a developer inspects the root `package.json`
- **THEN** the `workspaces` array contains only `"api"`, not `"worker"` or `"frontend"`

### Requirement: Git history preservation

File moves MUST use `git mv` to preserve git history tracking. After the migration, `git log --follow` on any moved file MUST show history from before the move.

#### Scenario: File history preserved

- **WHEN** a developer runs `git log --follow api/src/main.ts`
- **THEN** the log shows commits from both before and after the monorepo restructure
