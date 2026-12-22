import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const hostPath = fileURLToPath(new URL('./fixture-host.mjs', import.meta.url))
fork(hostPath, [], {
  stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
  env: process.env,
})

// Stay alive until the plugin's exit request terminates this disposable main
// process. This mirrors Electron's long-lived main process without starting the
// real Desktop application or touching the user's session.
setInterval(() => {}, 1000)
