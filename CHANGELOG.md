# Change Log

All notable changes to the "env-viewer" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [1.0.0] - 2026-11-28

### Added

- A **Copy KEY** link above each variable in `.env*` files that copies the value to the clipboard
- Support for `KEY=value`, `export KEY=value` and single- or double-quoted values
- Inline comments (`KEY=value # note`) are left out of the copied value
- A status bar confirmation after each copy
