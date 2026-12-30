# Restart DeepSeek Harness Desktop

English | [简体中文](README.md)

A complete, installable plugin for DeepSeek Harness (DSH) Desktop. It adds a prominent **Restart** action to the account popup in the bottom-left corner and restarts DeepSeek Harness Desktop together with its Harness Host safely, with a confirmation step, duplicate-request protection, and retryable error feedback.

The plugin only uses DSH's bundle, Client slot, and Host web-route extension points. It does not modify DSH Desktop core files; disabling or removing the plugin restores the official account menu and removes the route.

GitHub repository: <https://github.com/white-elephant-li/dsh-desktop-restart> · Releases: <https://github.com/white-elephant-li/dsh-desktop-restart/releases>

On Windows, the Settings row shows the official shortcut hint `Ctrl+,`.

![Preview of the Restart action in the account popup](docs/preview.svg)

## Features

- **Restart the whole Desktop in one step**: the account popup in the bottom-left corner offers a **Restart** action that, once confirmed, relaunches DeepSeek Harness Desktop together with its Harness Host, with no manual quit-and-reopen.
- **Clear confirmation before restarting**: the dialog is titled "Restart Harness?" and uses a branded title block with an icon plus a warning that running chats, tasks, and tools will be interrupted.
- **Safe cancellation**: Cancel, the top-right close button, `Esc`, and a click on the mask only close the dialog. They send no request, write no file, and exit no process. Focus starts on Cancel.
- **Single-flight, no duplicate restarts**: the Client uses a synchronous lock and the Host keeps an in-process `restarting` state, so repeated clicks or requests cannot start multiple relaunch helpers.
- **Visible failure feedback**: launch, exit, or timeout failures switch to a failure dialog with Close and Retry; technical details stay collapsed behind a disclosure control.
- **Reliable relaunch**: before exiting, the Host verifies that its parent is the installed DeepSeek Harness executable; a detached helper waits for the old main process and Host to exit, restores the original main-process command line, removes environment variables that belong only to the Node child, and starts a new Desktop instance.
- **Fits the official account menu**: keeps the official menu's width, row height, icon grid, and rounded corners, with a divider before the account actions; the Settings shortcut hint (`Ctrl+,` on Windows) is preserved, and the menu and dialogs support arrow keys, `Home` / `End`, `Esc`, natural `Tab` navigation, and accessibility semantics such as `aria-modal` and `aria-live`.
- **Small, clean runtime**: restart state is owned by `useRestartController`, which aborts pending requests and polling on close or unmount. Styles are injected once through `ctx.effect` and removed when the plugin unloads.

## User experience

1. Open the account popup in the bottom-left corner. It lists Settings, Feedback, Restart, and, after a divider, Sign out or Sign in. On Windows the Settings shortcut reads `Ctrl+,`.
2. Choosing Restart opens a confirmation dialog titled "Restart Harness?" with this message:
   > Restarting will interrupt currently running chats, tasks, and tools and restart DeepSeek Harness. Restart now?
3. Cancel, the close button, `Esc`, and a click on the mask close the dialog without side effects.
4. Confirm sends one authenticated `POST /dsh-desktop-restart`. After the Host returns `202`, it asks the Desktop main process to exit, and a detached helper starts a new Desktop instance.
5. The new instance reloads the workspace. Restart interrupts all running chats, tasks, and tools.

## Installation and enabling

### Through the DSH Desktop UI

1. Download the source ZIP from GitHub, or download and extract the plugin package attached to a Release.
2. Open DSH Desktop's **Plugins** page, choose **Add plugin**, and point it at the extracted directory.
3. Confirm that **Restart DeepSeek Harness** is enabled under **Installed plugins**.
4. If the page has not refreshed yet, reload the Desktop window once. Open the account popup in the bottom-left corner to see **Restart**.

### Through `plugin_manager`

```json
{
  "action": "install_bundle",
  "target": "path/to/dsh-desktop-restart"
}
```

If the plugin was disabled manually, enable it from the Plugins page or call:

```json
{ "action": "set_plugin", "target": "dsh-desktop-restart", "enabled": true }
```

`target` must match the entry id shown in the plugin list. The `@local` scope is DSH's convention for local bundles and carries no personal or machine information. This project is distributed through GitHub, not npm; change the scope and reinstall if you want to publish it to npm.

### Verify locally from source

No dependencies need to be installed. Node.js 24+ is sufficient:

```powershell
npm run check
npm test
npm run audit:public
```

## How restart is wired in

DSH Desktop `0.4.0-rc.1` and `0.4.0-rc.2` do not expose a restart method to plugins through their preload/API, and their Host has no `ctx.appExit` or built-in restart service. The plugin therefore provides the integration points in its own Host:

| Part | Location | Role |
| --- | --- | --- |
| Authenticated route | `index.js`, `createRestartRoute()` / `apply(ctx)` | Mounts `GET/HEAD/POST /dsh-desktop-restart`, validates requests, and starts the helper |
| Single-flight state | `index.js`, `state.restarting` | Allows only one restart flow inside one Host |
| Relaunch helper | `restart-helper.mjs` | Waits for the old main process and Host to exit, cleans the environment, and launches a new Desktop instance |
| Argument recovery | `windows-args.js` | Parses the Windows main-process command line and preserves its startup arguments |
| Client entry | `client.js`, `useRestartController()` / `DesktopAccountMenu` | Single-flight trigger, state machine, dialogs, polling, and error display |

`POST /dsh-desktop-restart` requires:

- the default DSH `webServer` authentication (`auth: 'required'`), so only admitted local pages can call it;
- `Content-Type: application/json`;
- the custom header `x-dsh-desktop-restart: 1`, which a normal cross-site form cannot set.

`GET /dsh-desktop-restart` returns `{ ok, pid, mainPid, canRestart, restarting, error, errorCode, startedAt }`.

## Security and privacy

- **No core changes**: the plugin does not modify the DSH application bundle, the profile's `cordis.patch.yml`, or the official account-plugin sources.
- **No stored credentials**: it does not read or write account tokens, cookies, or environment snapshots. Launch specs contain no environment variables, command-line secrets, or profile data.
- **Local diagnostics only**: `$DSH_HOME/dsh-desktop-restart/restart.log` and `last-restart.json` contain only PIDs, timestamps, startup results, and errors. Paths and PIDs are local diagnostics and should not be committed.
- **No extra telemetry**: the plugin sends no telemetry of its own. Account name, avatar, sign-out, and Feedback reuse DSH's existing account service and official feedback URL. The feedback survey opens only when the user chooses Feedback.
- **Public artwork only**: `docs/preview.svg` and `icon.svg` are original vector illustrations. They contain no real account, conversation, hostname, or local path.
- **Pre-release audit**: `npm run audit:public` dynamically reads the current machine's username, home directory, and workspace parent, then scans for absolute user paths, hard-coded loopback ports, email addresses, phone numbers, token patterns, logs, and bitmap screenshots. The script contains no hard-coded personal data.

## Disabling, uninstalling, and cleanup

- **Disable** from the Plugins page, or call:
  ```json
  { "action": "set_plugin", "target": "dsh-desktop-restart", "enabled": false }
  ```
  While enabled, the cached account snapshot subscriptions and pending polling are cleaned up when the plugin unloads, and the official account menu returns automatically.
- **Uninstall** from the plugin detail page, or call:
  ```json
  { "action": "remove_bundle", "target": "@local/dsh-desktop-restart" }
  ```
- **Leftovers**: only diagnostic logs under `$DSH_HOME/dsh-desktop-restart/` remain and can be deleted manually. Sessions, settings, and account data are not deleted.

## Compatibility and known limitations

- Supported on **Windows 11 + DSH Desktop `0.4.0-rc.1` / `0.4.0-rc.2`**; `engines.dsh` declares `^0.4.0-rc.1`. The restart flow has been verified on `0.4.0-rc.2`.
- Plain `dsh web` does not render the entry, and the Host route rejects restart requests with `501 unsupported`.
- DSH's `settings.launcher` is a single-occupant slot with no separate child slot for menu items. While enabled, the plugin supplies a compatible account menu that keeps Settings, Feedback, and Sign in / Sign out; disabling or removing it restores the official implementation immediately. The Settings shortcut hint uses the keycaps returned by DSH directly. `test/client.test.mjs` covers the Windows duplicate-plus regression, multiple modifiers, macOS symbols, and an unavailable shortcut. Re-check this compatibility when DSH changes the official menu or shortcut data structure.
- The implementation relies on the parent/child relationship between the Desktop main process and the Harness Host, plus Windows process command-line queries. If Desktop is started by an incompatible custom shell, the plugin refuses to exit so it cannot kill an unrelated process.
- Restarting closes and reopens the entire Desktop window and interrupts running sessions. Save important work first.

## Project layout

```text
dsh-desktop-restart/
├─ client.js                 # Client slot, account menu, confirmation dialogs, restart state machine
├─ index.js                  # Authenticated Host route and exit coordination
├─ restart-helper.mjs        # Detached relaunch helper
├─ windows-args.js           # Windows command-line argument recovery
├─ cordis.patch.yml          # DSH bundle registration
├─ locale/{zh,en}.json       # Plugin-manager metadata
├─ icon.svg                  # Plugin icon
├─ docs/                     # Preview art and localized detail documents
├─ scripts/audit-public.mjs  # Pre-release privacy audit
├─ test/                     # Client shortcut/style regression, unit, route, and end-to-end tests
├─ .github/workflows/ci.yml  # Windows CI
├─ LICENSE                   # MITNC-1.0
├─ CHANGELOG.md              # Release notes
├─ README.en.md              # English README (this file)
└─ package.json
```

## Changelog

Version `1.1.2` supports DSH Desktop `0.4.0-rc.1` and `0.4.0-rc.2`, migrates the Client's associated service injection key to `remote:account`, and verifies the authenticated restart flow on `0.4.0-rc.2`. See [CHANGELOG.md](CHANGELOG.md) for the full history and the [Releases](https://github.com/white-elephant-li/dsh-desktop-restart/releases) page for versioned downloads.

## License

[MIT + NO CLAUDE License (MITNC-1.0)](LICENSE)
