## 1. Create directory structure

- [x] 1.1 Create `api/src/`, `api/prisma/`, `worker/`, `frontend/` directories
- [x] 1.2 Create `worker/README.md` with placeholder text describing future BullMQ async processing pipeline
- [x] 1.3 Create `frontend/README.md` with placeholder text describing future React web UI

## 2. Move source code and Prisma

- [x] 2.1 `git mv` all contents of `src/` to `api/src/` (preserves git history)
- [x] 2.2 `git mv` all contents of `prisma/` to `api/prisma/` (schema.prisma + migrations)
- [x] 2.3 Remove empty `src/` and `prisma/` directories

## 3. Move and adapt API config files

- [x] 3.1 Move `package.json` to `api/package.json` — keep all dependencies, scripts, jest config, and `"version": "1.0.0"` intact; update `"name"` to `"@mediadigest/api"`
- [x] 3.2 Move `tsconfig.json` to `api/tsconfig.json` — no changes needed (paths are relative, `include: ["src/**/*"]` still correct)
- [x] 3.3 Move `nest-cli.json` to `api/nest-cli.json` — no changes needed
- [x] 3.4 Move `.eslintrc.js` to `api/.eslintrc.js` — no changes needed (`tsconfigRootDir: __dirname` handles the new location)
- [x] 3.5 Move `Dockerfile` to `api/Dockerfile` — no changes needed (internal COPY paths stay same, context changes in docker-compose)
- [x] 3.6 Move `.env.example` to `api/.env.example` — no changes needed

## 4. Create root package.json and workspace config

- [x] 4.1 Create root `package.json` with `"name": "mediadigest"`, `"private": true`, `"workspaces": ["api"]`, and convenience scripts (`dev`, `build`, `test`, `lint`) delegating to `-w api`

## 5. Update root config files

- [x] 5.1 Update `docker-compose.yml` — change `app` service build from `build: .` to `build: { context: ./api, dockerfile: Dockerfile }`
- [x] 5.2 Update `.gitignore` — add `api/dist/`, `api/uploads/`, adjust `/dist` and `/uploads` paths; ensure root `node_modules/` is covered
- [x] 5.3 Update `.github/workflows/ci.yml` — use root-level `npm ci`, `npm run lint`, `npm run build`, `npm test` (root convenience scripts handle workspace delegation)
- [x] 5.4 Remove root-level `.prettierrc` if present (not currently used, but clean up any leftover config files that shouldn't be at root)

## 6. Update documentation

- [x] 6.1 Update `CLAUDE.md` — adjust all file paths to reflect `api/` prefix, update setup commands for monorepo workflow, update architecture diagram
- [x] 6.2 Update `README.md` — describe monorepo structure, update setup and usage instructions

## 7. Install and verify

- [x] 7.1 Run `npm install` from root — verify workspace symlink created, all dependencies installed
- [x] 7.2 Run `npm run build` from root — verify `api/dist/` produced with no errors
- [x] 7.3 Run `npm run lint` from root — verify ESLint passes with no errors
- [x] 7.4 Run `npm test` from root — verify all 13 test files pass
- [x] 7.5 Verify `npx -w api prisma generate` succeeds (Prisma finds schema at `api/prisma/schema.prisma`)
