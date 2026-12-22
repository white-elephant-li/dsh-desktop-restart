/**
 * Host half of `@local/dsh-desktop-restart`.
 *
 * One authenticated exact route serves the Desktop account-popup action:
 *   GET  /dsh-desktop-restart  -> process identity, readiness, and last error
 *   POST /dsh-desktop-restart  -> start one detached relaunch helper and ask
 *                                 the Electron main process to exit
 *
 * DeepSeek Harness Desktop 0.3.0-rc.4 does not expose a renderer restart API
 * or ctx.appExit in its Host process. The helper therefore waits for the owned
 * Desktop main and Host processes to release the app, then launches the same
 * installed executable again. No core files are changed.
 */
import { execFile, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mainArgumentsFromCommandLine } from './windows-args.js'

export const name = 'dsh-desktop-restart'
export const inject = ['webServer']

/** Exact route path owned by this bundle. */
export const ROUTE_PATH = '/dsh-desktop-restart'
/** Request header the account popup sends; cross-origin forms cannot set it. */
export const RESTART_HEADER = 'x-dsh-desktop-restart'

const HELPER_SCRIPT = fileURLToPath(new URL('./restart-helper.mjs', import.meta.url))

/** Directory for launch specs, the helper log, and the last successful restart. */
export function restartHome(env = process.env) {
  const base = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME
    : join(homedir(), '.dsh')
  return join(base, 'dsh-desktop-restart')
}

/**
 * Whether this Host belongs to the Electron Desktop application. In Desktop it
 * is the forked Node-mode child of the main process and carries an IPC channel;
 * a standalone `dsh web` process is plain Node without that channel.
 */
export function isDesktopHost(host = process) {
  return process.platform === 'win32'
    && typeof host.versions?.electron === 'string'
    && typeof host.send === 'function'
    && Number.isSafeInteger(host.ppid)
    && host.ppid > 0
}

function writeJsonHead(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Content-Length', Buffer.byteLength(body))
  return body
}

function sendJson(res, status, payload) {
  res.end(writeJsonHead(res, status, payload))
}

function sendJsonHead(res, status, payload) {
  writeJsonHead(res, status, payload)
  res.end()
}

function errorMessage(error) {
  return error instanceof Error ? error.message : String(error)
}

function hostCwd(host) {
  return typeof host.cwd === 'function' ? host.cwd() : process.cwd()
}

/** Query the parent process identity through Windows' own process inventory. */
export function readWindowsProcessInfo(pid, env = process.env, timeout = 5000) {
  try {
    if (process.platform !== 'win32') return Promise.resolve({ executablePath: process.execPath, commandLine: '' })
    const root = env.SystemRoot || 'C:\\Windows'
    const powershell = join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe')
    if (!existsSync(powershell)) return Promise.reject(new Error('Windows PowerShell is unavailable, so the Desktop main process cannot be verified.'))
    const script = [
      "$ProgressPreference='SilentlyContinue';",
      '[Console]::OutputEncoding=[System.Text.Encoding]::UTF8;',
      `$p=Get-CimInstance Win32_Process -Filter 'ProcessId=${Number(pid)}';`,
      'if ($null -eq $p) { exit 3 };',
      '$p | Select-Object ExecutablePath,CommandLine | ConvertTo-Json -Compress',
    ].join(' ')
    return new Promise((resolvePromise, reject) => {
      execFile(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
        env,
        timeout,
        windowsHide: true,
        maxBuffer: 32 * 1024,
      }, (error, stdout) => {
        if (error) {
          reject(new Error(`Could not inspect the Desktop main process: ${error.message}`))
          return
        }
        try {
          const parsed = JSON.parse(stdout.trim())
          resolvePromise({
            executablePath: typeof parsed.ExecutablePath === 'string' ? parsed.ExecutablePath : undefined,
            commandLine: typeof parsed.CommandLine === 'string' ? parsed.CommandLine : undefined,
          })
        } catch (parseError) {
          reject(new Error(`Could not parse the Desktop main process details: ${errorMessage(parseError)}`))
        }
      })
    })
  } catch (error) {
    return Promise.reject(error)
  }
}

function normalizeForCompare(path) {
  return normalize(String(path ?? '')).toLowerCase()
}

/**
 * Build the launch plan. `mainExecutable` is the installed Electron executable
 * (also this Host's execPath); `mainArgs` are the parent main process's original
 * arguments recovered by readParentProcess.
 */
export function buildLaunchSpec({
  host = process,
  parent = {},
  now = Date.now,
  random = randomBytes,
  directory = restartHome(host.env),
} = {}) {
  const suffix = `${now()}-${random(4).toString('hex')}`
  const specPath = join(directory, `launch-${host.pid}-${suffix}.json`)
  const logPath = join(directory, 'restart.log')
  const mainExecutable = host.execPath
  let mainArgs = []
  if (typeof parent.commandLine === 'string' && parent.commandLine.trim() !== '') {
    const executable = parent.executablePath ?? mainExecutable
    const tokens = mainArgumentsFromCommandLine({ executablePath: executable, commandLine: parent.commandLine })
    // The parser strips the verified executable token and returns only the
    // arguments that spawn() needs for the replacement main process.
    mainArgs = tokens
  }
  return {
    directory,
    specPath,
    cancelPath: `${specPath}.cancel`,
    logPath,
    spec: {
      version: 1,
      mainPid: host.ppid,
      hostPid: host.pid,
      mainExecutable,
      mainArgs,
      cwd: hostCwd(host),
      logPath,
      cancelPath: `${specPath}.cancel`,
      handoffDelayMs: 300,
      createdAt: new Date(now()).toISOString(),
    },
  }
}

/** Remove Node/Electron child-only variables before starting the helper. */
function helperEnvironment(host) {
  return {
    ...host.env,
    ELECTRON_RUN_AS_NODE: '1',
  }
}

/** Start the detached helper and resolve only after the OS actually spawned it. */
function spawnHelper(specPath, host, spawnProcess) {
  const child = spawnProcess(host.execPath, [HELPER_SCRIPT, specPath], {
    cwd: hostCwd(host),
    env: helperEnvironment(host),
    detached: true,
    stdio: 'ignore',
    windowsHide: true,
  })
  return new Promise((resolve, reject) => {
    let settled = false
    const onSpawn = () => {
      if (settled) return
      settled = true
      resolve(child)
    }
    const onError = (error) => {
      if (settled) return
      settled = true
      child.off?.('spawn', onSpawn)
      reject(error)
    }
    child.once('spawn', onSpawn)
    child.once('error', onError)
  })
}

function safeKill(killProcess, pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return
  try { killProcess(pid, 'SIGTERM') } catch { /* best effort */ }
}

/**
 * Create the HTTP route handler plus its in-process single-flight state.
 *
 * @param ctx - plugin context carrying `webServer` (and optional test doubles)
 * @param options - injectable runtime pieces used by unit and integration tests
 */
export function createRestartRoute(ctx, options = {}) {
  const host = options.host ?? process
  const env = host.env ?? process.env
  const spawnProcess = options.spawnProcess ?? spawn
  const killProcess = options.killProcess ?? ((pid, signal) => process.kill(pid, signal))
  const readParentProcess = options.readParentProcess ?? ((pid) => readWindowsProcessInfo(pid, env))
  const canRestart = options.canRestart ?? isDesktopHost(host)
  const directory = options.directory ?? restartHome(env)
  const now = options.now ?? Date.now
  const state = {
    restarting: false,
    error: null,
    errorCode: null,
    helperPid: null,
    specPath: null,
    cancelPath: null,
    startedAt: null,
    killRequested: false,
  }

  function statusPayload() {
    return {
      ok: true,
      service: name,
      pid: host.pid,
      mainPid: host.ppid,
      canRestart,
      restarting: state.restarting,
      error: state.error,
      errorCode: state.errorCode,
      startedAt: state.startedAt,
    }
  }

  function cleanupFailedLaunch(launch, helper) {
    if (helper !== undefined) safeKill(killProcess, helper.pid)
    try { if (launch?.specPath) rmSync(launch.specPath, { force: true }) } catch { /* best effort */ }
    state.helperPid = null
    state.specPath = null
    state.cancelPath = null
  }

  function cancelRelaunch(reason) {
    const cancelPath = state.cancelPath
    if (cancelPath) {
      try { writeFileSync(cancelPath, `${reason}\n`, { encoding: 'utf8', mode: 0o600 }) } catch { /* best effort */ }
    }
    safeKill(killProcess, state.helperPid)
    if (state.specPath) {
      try { rmSync(state.specPath, { force: true }) } catch { /* best effort */ }
    }
    state.helperPid = null
    if (cancelPath) {
      // The helper removes its own cancellation marker in finish(). This timer
      // covers the case where it was terminated before observing the marker.
      const timer = setTimeout(() => {
        try { rmSync(cancelPath, { force: true }) } catch { /* best effort */ }
      }, 1500)
      timer.unref?.()
    }
  }

  function requestMainExit() {
    if (state.killRequested || !state.restarting) return
    state.killRequested = true
    setTimeout(() => {
      try {
        killProcess(host.ppid, 'SIGTERM')
      } catch (error) {
        cancelRelaunch('exit-failed')
        state.restarting = false
        state.error = errorMessage(error)
        state.errorCode = 'exit-failed'
        console.error('[dsh-desktop-restart] could not exit the Desktop main process:', error)
      }
    }, 120)
  }

  async function handler(req, res) {
    const method = req.method ?? 'GET'
    if (method === 'GET') {
      sendJson(res, 200, statusPayload())
      return
    }
    if (method === 'HEAD') {
      sendJsonHead(res, 200, statusPayload())
      return
    }
    if (method !== 'POST') {
      sendJson(res, 405, { ok: false, errorCode: 'method-not-allowed', error: 'Method not allowed.' })
      return
    }

    req.resume()
    const contentType = String(req.headers['content-type'] ?? '').split(';', 1)[0].trim().toLowerCase()
    if (contentType !== 'application/json') {
      sendJson(res, 415, { ok: false, errorCode: 'content-type', error: 'Expected application/json.' })
      return
    }
    if (req.headers[RESTART_HEADER] !== '1') {
      sendJson(res, 403, { ok: false, errorCode: 'header', error: `Missing ${RESTART_HEADER}: 1 request header.` })
      return
    }
    if (!canRestart) {
      sendJson(res, 501, {
        ok: false,
        errorCode: 'unsupported',
        error: 'Restart is available only inside the packaged Windows DeepSeek Harness Desktop application.',
      })
      return
    }
    if (state.restarting) {
      sendJson(res, 202, { ...statusPayload(), alreadyRestarting: true })
      return
    }

    state.restarting = true
    state.error = null
    state.errorCode = null
    state.killRequested = false
    state.startedAt = now()

    let launch
    let helper
    try {
      const parent = await readParentProcess(host.ppid)
      const mainExecutable = normalize(host.execPath)
      if (parent.executablePath && normalizeForCompare(parent.executablePath) !== normalizeForCompare(mainExecutable)) {
        throw new Error('The parent process is not the installed DeepSeek Harness executable.')
      }
      launch = buildLaunchSpec({ host, parent, now, directory })
      mkdirSync(directory, { recursive: true })
      writeFileSync(launch.specPath, JSON.stringify(launch.spec, null, 2), {
        encoding: 'utf8',
        mode: 0o600,
        flag: 'wx',
      })
      helper = await spawnHelper(launch.specPath, host, spawnProcess)
      helper.unref?.()
      state.helperPid = helper.pid ?? null
      state.specPath = launch.specPath
      state.cancelPath = launch.cancelPath
    } catch (error) {
      cleanupFailedLaunch(launch, helper)
      state.restarting = false
      state.startedAt = null
      state.error = errorMessage(error)
      state.errorCode = 'launch-failed'
      console.error('[dsh-desktop-restart] could not prepare the restart:', error)
      sendJson(res, 500, { ok: false, errorCode: 'launch-failed', error: state.error })
      return
    }

    try {
      sendJson(res, 202, { ...statusPayload(), accepted: true })
    } catch (error) {
      console.error('[dsh-desktop-restart] could not deliver the restart response:', error)
    }
    if (res.writableFinished) requestMainExit()
    else {
      res.once('finish', requestMainExit)
      res.once('close', requestMainExit)
    }
  }

  return { handler, state }
}

/**
 * Mount the authenticated route. The default auth policy keeps the operation
 * available only to admitted peers of this local Desktop Host.
 */
export function apply(ctx) {
  const route = createRestartRoute(ctx)
  ctx.effect(
    () => ctx.webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      auth: 'required',
      handler: route.handler,
    }),
    'dsh-desktop-restart: desktop restart route',
  )
}
