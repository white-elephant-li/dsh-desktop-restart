/**
 * Detached Desktop relaunch helper.
 *
 * Usage: ELECTRON_RUN_AS_NODE=1 "<DeepSeek Harness.exe>" restart-helper.mjs <spec.json>
 *
 * The helper is started before the Host terminates the Electron main process.
 * It waits for both the old main and its Harness Host to exit, then starts the
 * original Desktop executable in a clean application environment (without the
 * ELECTRON_RUN_AS_NODE=1 that belongs only to this helper).
 */
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const HELPER_ONLY_ENV_KEYS = [
  'ELECTRON_RUN_AS_NODE',
  'NODE_CHANNEL_FD',
  'NODE_CHANNEL_SERIALIZATION_MODE',
  'NODE_UNIQUE_ID',
  'ELECTRON_NO_ATTACH_CONSOLE',
]

const specPath = process.argv[2]
if (typeof specPath !== 'string' || specPath === '') {
  process.stderr.write('restart-helper: missing launch spec path\n')
  process.exit(2)
}

let spec
try {
  spec = JSON.parse(readFileSync(specPath, 'utf8'))
} catch (error) {
  process.stderr.write(`restart-helper: could not read launch spec: ${String(error)}\n`)
  process.exit(2)
}

const logPath = typeof spec.logPath === 'string' ? spec.logPath : join(dirname(specPath), 'restart.log')
const cancelPath = typeof spec.cancelPath === 'string' ? spec.cancelPath : `${specPath}.cancel`
const log = (message) => {
  try { appendFileSync(logPath, `[${new Date().toISOString()}] [restart-helper] ${message}\n`) } catch { /* best effort */ }
}

function processAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

async function waitForExit(pid, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!processAlive(pid)) return true
    await sleep(100)
  }
  return !processAlive(pid)
}

function cleanAppEnvironment() {
  const env = { ...process.env }
  for (const key of HELPER_ONLY_ENV_KEYS) delete env[key]
  return env
}

function notifyFailure(message) {
  log(`FAILED: ${message}`)
  if (process.platform !== 'win32') return
  try {
    const root = process.env.SystemRoot || 'C:\\Windows'
    const powershell = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    const script = [
      'Add-Type -AssemblyName PresentationFramework;',
      '[void][System.Windows.MessageBox]::Show(',
      "$env:DSH_RESTART_ERROR_MESSAGE, $env:DSH_RESTART_ERROR_TITLE, 'OK', 'Error')",
    ].join(' ')
    const notification = spawn(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
      env: {
        ...process.env,
        DSH_RESTART_ERROR_TITLE: '重启 DeepSeek Harness 失败',
        DSH_RESTART_ERROR_MESSAGE: `${message}\n\n重启日志：${logPath}`,
      },
      detached: true,
      windowsHide: true,
      stdio: 'ignore',
    })
    notification.on('error', () => {})
    notification.unref()
  } catch { /* no secondary surface available */ }
}

function finish(code = 0) {
  try { rmSync(specPath, { force: true }) } catch { /* best effort */ }
  try { rmSync(cancelPath, { force: true }) } catch { /* best effort */ }
  process.exit(code)
}

log(`loaded spec for main PID ${spec.mainPid} and host PID ${spec.hostPid}`)

// The Host has already sent its 202 response and will terminate the main process
// shortly after. Stay cancellable during that short handoff so a failed exit
// request can abort the relaunch before any process is killed.
await sleep(typeof spec.handoffDelayMs === 'number' ? spec.handoffDelayMs : 300)
if (existsSync(cancelPath)) {
  log('cancelled before main-process exit was requested')
  finish(0)
}

log(`waiting for main process ${spec.mainPid} to exit`)
if (!(await waitForExit(spec.mainPid, 20000))) {
  notifyFailure(`DeepSeek Harness 主进程（PID ${spec.mainPid}）未在 20 秒内退出，未启动新实例。`)
  finish(1)
}
if (existsSync(cancelPath)) {
  log('cancelled after main process exit')
  finish(0)
}

// The Host is expected to exit when its IPC channel to the main process closes.
// If it does not, terminate the stale Host so two Harnesses cannot coexist.
if (processAlive(spec.hostPid)) {
  log(`waiting for host process ${spec.hostPid} to exit`)
  if (!(await waitForExit(spec.hostPid, 12000))) {
    log(`host process ${spec.hostPid} is still alive; terminating the stale Host`)
    try { process.kill(spec.hostPid, 'SIGTERM') } catch { /* already gone */ }
    await waitForExit(spec.hostPid, 2000)
  }
}

if (existsSync(cancelPath)) {
  log('cancelled before relaunch')
  finish(0)
}

await sleep(250)
const appEnv = cleanAppEnvironment()
log(`relaunching ${spec.mainExecutable}`)

let child
try {
  child = spawn(spec.mainExecutable, Array.isArray(spec.mainArgs) ? spec.mainArgs : [], {
    cwd: spec.cwd,
    env: appEnv,
    detached: true,
    windowsHide: false,
    stdio: 'ignore',
  })
} catch (error) {
  notifyFailure(`无法重新启动 DeepSeek Harness：${error instanceof Error ? error.message : String(error)}`)
  finish(1)
}

let earlyExit = null
child.once('exit', (code, signal) => { earlyExit = { code, signal } })
child.once('error', (error) => {
  earlyExit = { error: error instanceof Error ? error.message : String(error) }
})

// Give the Electron main process time to fail immediately (bad arguments,
// missing executable, profile lock). A healthy UI process stays alive.
await sleep(2200)
if (earlyExit !== null) {
  let detail
  if (earlyExit.error !== undefined) detail = `错误：${earlyExit.error}`
  else detail = `退出码：${String(earlyExit.code)}${earlyExit.signal ? `，信号：${earlyExit.signal}` : ''}`
  notifyFailure(`新的 DeepSeek Harness 实例启动失败（${detail}）。请查看重启日志或手动重新打开应用。`)
  finish(1)
}

log(`started new DeepSeek Harness process ${child.pid}`)
try {
  // Record success for diagnostics. This file lives beside the log and never
  // contains credentials, command line secrets, or the environment.
  writeFileSync(join(dirname(logPath), 'last-restart.json'), JSON.stringify({
    previousMainPid: spec.mainPid,
    previousHostPid: spec.hostPid,
    newPid: child.pid,
    startedAt: new Date().toISOString(),
  }, null, 2) + '\n', { mode: 0o600 })
} catch { /* diagnostics only */ }
child.unref()
finish(0)
