## Context

MediaDigest is a single-package NestJS application. All source code, configs, Prisma schema, and Docker files live at the repo root. The roadmap includes a BullMQ worker and React frontend, each requiring their own package. This restructure establishes the monorepo layout before those additions.

Current layout (flat):
```
mediadigest/
├── src/           ← NestJS app
├── prisma/        ← schema + migrations
├── package.json   ← single package
├── tsconfig.json
├── Dockerfile
└── docker-compose.yml
```

Target layout (monorepo):
```
mediadigest/
├── api/              ← NestJS app (all current code)
│   ├── src/
│   ├── prisma/
│   ├── package.json
│   ├── tsconfig.json
│   ├── nest-cli.json
│   ├── .eslintrc.js
│   ├── Dockerfile
│   └── .env.example
├── worker/           ← placeholder
├── frontend/         ← placeholder
├── package.json      ← npm workspaces root
├── docker-compose.yml
└── .github/workflows/
```

## Goals / Non-Goals

**Goals:**
- Establish npm workspaces monorepo with `api` as the sole active workspace
- Move all NestJS code and configs into `api/` with zero behavior changes
- Preserve git history via `git mv`
- Keep all 13 test files passing
- Docker Compose continues to work identically

**Non-Goals:**
- No shared packages (`packages/common`, etc.)
- No new dependencies or infrastructure
- No BullMQ, Redis, or frontend code
- No `tsconfig.base.json` at root (packages have different TS needs)
- No Turborepo/Nx/Lerna — npm workspaces only

## Decisions

### D1: Workspaces array includes only `api`

**Decision**: Root `package.json` declares `"workspaces": ["api"]`.

**Alternatives considered**:
- Include `worker` and `frontend` in the array now → Rejected. npm workspaces requires a valid `package.json` in each listed directory. Adding empty `package.json` files to placeholder dirs is noise. Add them when they become real packages.

### D2: Root convenience scripts delegate to api workspace

**Decision**: Root `package.json` includes:
```json
{
  "scripts": {
    "dev": "npm run start:dev -w api",
    "build": "npm run build -w api",
    "test": "npm test -w api",
    "lint": "npm run lint -w api"
  }
}
```

**Rationale**: Solo dev + portfolio project — running `npm test` from root should just work. When worker/frontend arrive, these scripts expand to `--workspaces`. Zero friction for anyone cloning the repo.

### D3: ESLint config moves to `api/`

**Decision**: `.eslintrc.js` moves to `api/.eslintrc.js`. No root ESLint config.

**Alternatives considered**:
- Root config with per-package overrides → Rejected. The frontend will need a completely different ESLint setup (React rules, JSX). Per-package configs are cleaner. Shared base can be extracted later if needed.

**Path adjustment**: `parserOptions.project` stays as `'tsconfig.json'` since it's relative to `.eslintrc.js` location, and `tsconfigRootDir: __dirname` handles the rest.

### D4: Dockerfile build context is `./api`

**Decision**: Docker Compose sets `context: ./api`, `dockerfile: Dockerfile`.

**Alternatives considered**:
- Root context with `api/Dockerfile` → Rejected. Larger build context, more complex COPY paths. Change context to `.` later if shared packages need to be in the Docker build.

**Impact on Dockerfile**: No internal path changes needed. `COPY package.json`, `COPY prisma`, `COPY src` all still work since context is now `api/`.

### D5: tsconfig is self-contained in `api/`

**Decision**: `api/tsconfig.json` is the current `tsconfig.json`, moved as-is. No root `tsconfig.base.json`.

**Rationale**: API (NestJS) needs `commonjs`, `emitDecoratorMetadata`, `experimentalDecorators`. Frontend (React) would need ESNext modules, JSX, no decorators. The overlap is too small to justify a shared base config.

### D6: `.env` lives in `api/`

**Decision**: `.env` and `.env.example` live in `api/`.

**Rationale**: NestJS `ConfigModule.forRoot()` reads `.env` from `process.cwd()`. With workspace scripts, `npm run start:dev -w api` runs in `api/`, so CWD = `api/`. Docker Compose uses inline environment variables, not `.env` file substitution.

### D7: CI uses root `npm ci` with workspace-scoped commands

**Decision**: CI workflow becomes:
```yaml
- run: npm ci
- run: npm run lint
- run: npm run build
- run: npm test
```

**Rationale**: `npm ci` at root installs all workspace dependencies. Root convenience scripts (D2) handle delegation. When more workspaces arrive, CI doesn't change — just the root scripts expand.

### D8: Single commit migration

**Decision**: All moves and config updates happen in a single commit.

**Rationale**: There's no valid intermediate state — moving `src/` without updating configs leaves a broken build. A single commit with clear message and PR description keeps the diff reviewable. Git tracks renames well within a single commit (`git log --follow`).

**Execution order**:
1. Create directory structure (`api/`, `worker/`, `frontend/`)
2. `git mv src/* api/src/` and `git mv prisma/* api/prisma/`
3. Move and adapt config files (package.json, tsconfig, etc.)
4. Create root `package.json` with workspaces
5. Update docker-compose, .gitignore, CI workflows
6. Create placeholder READMEs
7. Clean up empty directories
8. `npm install` + verify build + verify tests

## Risks / Trade-offs

**[Risk] Prisma client generation with hoisted node_modules** → Prisma's postinstall hook auto-generates the client. With npm workspaces, `node_modules` is hoisted to root. Prisma resolves schema via `api/package.json` → `api/prisma/schema.prisma` (convention). Verify with `npm ci && npx -w api prisma generate` after migration.

**[Risk] `STORAGE_PATH` relative path changes** → Default `./uploads` is relative to CWD. After migration, local dev CWD = `api/`, so uploads go to `api/uploads/`. Docker uses absolute path (`/app/uploads`), unaffected. Update `.gitignore` to include `api/uploads/`.

**[Risk] `configuration.ts` version import** → `import { version } from '../../package.json'` currently resolves to root `package.json`. After move to `api/src/config/`, it resolves to `api/package.json`. The api's `package.json` must carry `"version": "1.0.0"`. This is correct behavior — the API should own its version.

**[Risk] Large diff in single PR** → The diff is ~90% renames, ~10% config edits. Clear commit message and PR description mitigate reviewer confusion. GitHub detects renames and collapses them.

**[Trade-off] No shared tsconfig base** → Each future package independently defines its TypeScript config. Slight duplication between api and worker (when added), but avoids premature abstraction and keeps configs self-contained.
