## Context

The health endpoint (`GET /api/health`) currently returns `{ status, db, timestamp }`. The configuration module (`src/config/configuration.ts`) exports a factory function consumed by `ConfigModule.forRoot()`. The controller already injects `PrismaService` — it will also need `ConfigService`.

## Goals / Non-Goals

**Goals:**
- Add `uptime` and `version` to the health response
- Source version through `ConfigService` to keep the controller clean

**Non-Goals:**
- Readiness/liveness probe split
- Additional health checks (disk, memory, external services)

## Decisions

### Decision 1: Version via ConfigService

Read `package.json` version in `configuration.ts` using `require('../../package.json').version` and expose it as the `version` config key.

**Why over direct import in controller:** Centralizes package.json access in the config layer. The controller stays focused on HTTP concerns. Consistent with how `port`, `storage.path`, etc. are already sourced.

**Alternative considered:** Direct `import` with `resolveJsonModule` in the controller — rejected because it leaks file-system concerns into the HTTP layer.

### Decision 2: Uptime via process.uptime()

Call `process.uptime()` directly in the controller method. No need to route this through ConfigService since it's a runtime value, not a configuration value.

## Risks / Trade-offs

- `require('../../package.json')` uses a relative path — if `configuration.ts` moves, the path breaks. Low risk since config rarely moves, and it would fail loudly at startup.
