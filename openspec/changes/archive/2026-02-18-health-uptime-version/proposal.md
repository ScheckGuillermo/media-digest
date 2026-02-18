## Why

The health endpoint currently only reports DB connectivity and a timestamp. Adding process uptime and application version makes it useful for monitoring and debugging deployed instances — you can tell at a glance how long the process has been running and which version is live.

## What Changes

- Health check response includes `uptime` (seconds since process start) and `version` (from package.json)
- Configuration module exposes the app version via `ConfigService`
- Both fields appear in success and error responses (the process is alive even when DB is down)

## Capabilities

### New Capabilities
- `health-uptime-version`: Adds uptime and version fields to the health check response

### Modified Capabilities
_(none — no existing spec-level behavior changes)_

## Non-goals

- No new `/health/ready` or `/health/live` split endpoints
- No external health check dependencies (Redis, disk space, etc.)

## Impact

- `src/config/configuration.ts`: Add `version` field reading from package.json
- `src/health/health.controller.ts`: Include uptime and version in response
- `src/health/health.controller.spec.ts`: Update tests for new fields
