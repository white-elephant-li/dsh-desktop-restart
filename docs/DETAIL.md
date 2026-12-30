# Restart DeepSeek Harness

![Restart action in the DSH Desktop account popup with the Ctrl+, Settings hint](preview.svg)

Adds **Restart** to the DSH Desktop account popup at the bottom left. While enabled, the plugin supplies a compatible account menu through the single-occupant `settings.launcher` slot and keeps the official Settings, Feedback, and Sign in / Sign out actions. Disabling or removing the plugin restores the shipped menu immediately; no DSH core files are modified.

## Behavior

- The Settings row renders the official tokenized shortcut keycaps, showing `Ctrl+,` on Windows without duplicating the plus separator.
- Restart shares the transparent resting surface, text and icon colors, and hover / keyboard-focus feedback of every other menu row.
- Choosing Restart opens a confirmation dialog. Cancel, the close button, Escape, and clicking the mask perform no action.
- Confirm sends one authenticated `POST /dsh-desktop-restart` request; after the old Desktop and Host processes exit, a detached helper relaunches Desktop with its original command line.
- Restart requests are single-flight and failures keep the dialog open with Retry / Close feedback.

## Notes

- Restarting interrupts running chats, tasks, and tools.
- Supports Windows DSH Desktop `0.4.0-rc.1` and `0.4.0-rc.2`; the restart flow has been verified on `0.4.0-rc.2`. Plain `dsh web` does not show the entry and rejects restart requests.
- Local diagnostics are written under `$DSH_HOME/dsh-desktop-restart/` and contain only PIDs, timestamps, startup results, and errors—not credentials.
