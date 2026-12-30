# Changelog

## Unreleased

- Relicensed this repository from MIT to the MIT + NO CLAUDE License (MITNC-1.0); see [LICENSE](LICENSE). Copies and releases published before this change remain under MIT.

## 1.1.2 — 2026-12-30

- Updated `engines.dsh` to `^0.4.0-rc.1`, supporting DSH Desktop `0.4.0-rc.1` and `0.4.0-rc.2`; version 1.1.1 had refused to load on rc.1 as `incompatible-version`.
- Migrated the Client's associated service injection key from legacy `remote.account` to the current Cordis syntax `remote:account`; `ctx.remote.account` property access, the account menu, confirmation dialog, restart controller, Host route, and detached helper behavior are unchanged.
- Verified the authenticated restart flow on DSH Desktop `0.4.0-rc.2`: Desktop exits and the relaunched app with its Harness Host returns successfully.
- Updated the README, plugin detail documents, locale descriptions, and regression tests for the supported DSH versions.

## 1.1.1 — 2026-12-24

- Fixed the Settings shortcut hint in the plugin-supplied account menu: DSH already returns tokenized keycaps (`["Ctrl", "+", ","]` on Windows), and the menu no longer re-joins them with an extra `+`. The hint now displays `Ctrl+,` instead of `Ctrl+++,`.
- Added `test/client.test.mjs` covering Windows modifier tokens, multi-modifier shortcuts, macOS-symbol keycaps, unavailable shortcuts, and the menu call site; wired it into `npm test`.
- The Restart row now uses the same transparent resting background, icon color, and shared hover / keyboard-focus / active feedback as the other account-menu rows; the special brand-tinted rest and hover colors were removed.
- Refactored the client without changing behavior or styling: shared GET/POST request builders and the menu-item selector live in one place, error text is a declarative map, the restart dialog is built by a focused helper, and attempt validity is checked through one predicate.
- Simplified the Host route with one error-response helper and moved the relaunch helper onto `node:timers/promises` with a named list of helper-only environment variables.
- Updated the Chinese and English READMEs, bilingual plugin detail documents, preview illustration, and package metadata/public-release checks for this release.

## 1.1.0 — 2026-12-22

- Redesigned the account popup highlight, confirmation dialog callout, error state, and plugin detail illustration.
- Moved restart work into a single-flight controller that aborts pending requests and polling on close or unmount.
- Injected the stylesheet once per plugin lifetime and removed it on disable, uninstall, or hot replacement.
- Added profile refresh caching, stricter JSON content-type validation, safer command-line fallback, and cancellation-marker cleanup.
- Moved the test suite into the repository, added a Windows CI workflow, public-release privacy audit, MIT license, and bilingual documentation.

## 1.0.0 — 2026-12-22

- Initial DSH Desktop plugin with account-popup restart action, confirmation dialog, authenticated Host route, detached relaunch helper, duplicate-trigger protection, and retryable failure feedback.
