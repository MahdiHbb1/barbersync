# Changelog

## Unreleased

### Added

- Added customer profile and password update endpoints.
- Added request validation, centralized error handling, security headers, and a health endpoint.
- Added smoke tests and container configuration.
- Added payment record creation and synchronization with booking status.
- Added theme support across public and administration layouts.

### Changed

- Kept authentication tokens in HttpOnly cookies instead of returning them to browser scripts.
- Improved booking transactions and schedule reservation handling.
- Updated administration pages and status components.
- Removed runtime database files from the distributable project.
