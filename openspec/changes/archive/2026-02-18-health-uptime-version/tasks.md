## 1. Configuration

- [x] 1.1 Add `version` field to the config factory in `src/config/configuration.ts`, reading from `package.json`
- [x] 1.2 Update configuration spec tests to verify the `version` key is present

## 2. Health Controller

- [x] 2.1 Inject `ConfigService` into `HealthController` and add `uptime` + `version` to both success and error response paths
- [x] 2.2 Update tests: assert `uptime` is a positive number and `version` is a string in all existing scenarios

## 3. Verify

- [x] 3.1 Run full test suite and confirm all tests pass
- [x] 3.2 Run `npm run lint` and confirm no linter issues
- [x] 3.3 Run `npm run build` and confirm it compiles successfully
