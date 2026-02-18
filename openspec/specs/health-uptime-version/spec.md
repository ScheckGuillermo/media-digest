# health-uptime-version Specification

## Purpose
TBD - created by archiving change health-uptime-version. Update Purpose after archive.
## Requirements
### Requirement: Health response includes process uptime

The health endpoint SHALL include an `uptime` field representing the number of seconds since the Node.js process started.

#### Scenario: Uptime reported when DB is healthy

- **WHEN** the health endpoint is called and the database is reachable
- **THEN** the response SHALL include an `uptime` field with a positive number

#### Scenario: Uptime reported when DB is down

- **WHEN** the health endpoint is called and the database is unreachable
- **THEN** the response SHALL still include the `uptime` field with a positive number

### Requirement: Health response includes application version

The health endpoint SHALL include a `version` field containing the application version string sourced from `ConfigService`.

#### Scenario: Version reported when DB is healthy

- **WHEN** the health endpoint is called and the database is reachable
- **THEN** the response SHALL include a `version` field matching the version in package.json

#### Scenario: Version reported when DB is down

- **WHEN** the health endpoint is called and the database is unreachable
- **THEN** the response SHALL still include the `version` field

### Requirement: Version sourced from ConfigService

The application version SHALL be loaded from package.json via the configuration module and exposed through `ConfigService`, not read directly in the controller.

#### Scenario: ConfigService provides version

- **WHEN** the application starts
- **THEN** `configService.get('version')` SHALL return the version string from package.json

