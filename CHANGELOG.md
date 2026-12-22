# Changelog

## 1.1.0 — 2026-12-22

- Redesigned the account popup highlight, confirmation dialog callout, error state, and plugin detail illustration.
- Moved restart work into a single-flight controller that aborts pending requests and polling on close or unmount.
- Injected the stylesheet once per plugin lifetime and removed it on disable, uninstall, or hot replacement.
- Added profile refresh caching, stricter JSON content-type validation, safer command-line fallback, and cancellation-marker cleanup.
- Moved the test suite into the repository, added a Windows CI workflow, public-release privacy audit, MIT license, and bilingual documentation.

## 1.0.0 — 2026-12-22

- Initial DSH Desktop plugin with account-popup restart action, confirmation dialog, authenticated Host route, detached relaunch helper, duplicate-trigger protection, and retryable failure feedback.
