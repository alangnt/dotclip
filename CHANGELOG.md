# Change Log

All notable changes to the "dotclip" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [1.1.0] - 2026-11-28

### Changed

- Copy links now work in Restricted Mode (untrusted workspaces), since Dotclip never runs code from your project

### Fixed

- `.env` files keep VS Code's syntax colors: Dotclip no longer replaces their language
- Copy links also appear when another extension (for example DotENV) handles `.env` files

## [1.0.0] - 2026-11-28

### Added

- A **Copy KEY** link above each variable in `.env*` files that copies the value to the clipboard
- Support for `KEY=value`, `export KEY=value` and single- or double-quoted values
- Inline comments (`KEY=value # note`) are left out of the copied value
- A status bar confirmation after each copy
