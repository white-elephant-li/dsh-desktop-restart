import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const pluginRoot = fileURLToPath(new URL('../', import.meta.url))
const pluginIndex = join(pluginRoot, 'index.js')
const helperScript = join(pluginRoot, 'restart-helper.mjs')
const fixtures = fileURLToPath(new URL('./fixtures/', import.meta.url))
const fixtureMain = join(fixtures, 'fixture-main.mjs')
const replacement = join(fixtures, 'fixture-replacement.mjs')
const ROUTE = '/dsh-desktop-restart'
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

function alive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error?.code === 'EPERM'
  }
}

function killIfAlive(pid) {
  if (!alive(pid)) return
  try { process.kill(pid, 'SIGTERM') } catch { /* already gone */ }
}

async function waitUntil(check, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs
  let lastError
  while (Date.now() < deadline) {
    try {
      const value = await check()
      if (value) return value
    } catch (error) {
      lastError = error
    }
    await wait(80)
  }
  throw new Error(`timed out waiting for ${label}${lastError ? `: ${String(lastError)}` : ''}`)
}

test('a confirmed POST replaces a disposable main+host chain through the real helper', { timeout: 30000 }, async (t) => {
  const temporary = mkdtempSync(join(tmpdir(), 'ddr-e2e-'))
  const restartDir = join(temporary, 'dsh-desktop-restart')
  const marker = join(temporary, 'replacement.json')
  let oldMainPid
  let oldHostPid
  let newPid
  let main
  t.after(async () => {
    killIfAlive(newPid)
    killIfAlive(oldMainPid)
    killIfAlive(oldHostPid)
    if (main && main.exitCode === null) {
      try { main.kill('SIGTERM') } catch { /* already gone */ }
    }
    await wait(100)
    rmSync(temporary, { recursive: true, force: true })
  })

  main = spawn(process.execPath, [fixtureMain], {
    cwd: temporary,
    env: {
      ...process.env,
      DSH_HOME: temporary,
      RESTART_DIR: restartDir,
      PLUGIN_INDEX: pluginIndex,
      REPLACEMENT_SCRIPT: replacement,
      MARKER_PATH: marker,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let stdout = ''
  let stderr = ''
  main.stdout.setEncoding('utf8')
  main.stderr.setEncoding('utf8')
  main.stdout.on('data', chunk => { stdout += chunk })
  main.stderr.on('data', chunk => { stderr += chunk })
  const ready = await waitUntil(() => {
    const match = /READY (\d+) (\d+)/.exec(stdout)
    if (!match) return null
    return { port: Number(match[1]), hostPid: Number(match[2]) }
  }, 8000, 'the disposable Host to become ready')
  oldMainPid = main.pid
  oldHostPid = ready.hostPid
  assert.equal(alive(oldMainPid), true)
  assert.equal(alive(oldHostPid), true)

  const response = await fetch(`http://127.0.0.1:${ready.port}${ROUTE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-dsh-desktop-restart': '1' },
    body: '{}',
  })
  assert.equal(response.status, 202)
  const accepted = await response.json()
  assert.equal(accepted.ok, true)
  assert.equal(accepted.restarting, true)

  await waitUntil(() => existsSync(marker), 15000, 'the replacement process to write its marker')
  const replacementState = JSON.parse(readFileSync(marker, 'utf8'))
  newPid = replacementState.pid
  assert.notEqual(newPid, oldMainPid)
  assert.notEqual(newPid, oldHostPid)
  assert.deepEqual(replacementState.argv, [marker])
  assert.equal(replacementState.electronRunAsNode, null)
  assert.equal(replacementState.nodeChannelFd, null)
  assert.equal(replacementState.nodeChannelSerializationMode, null)
  assert.equal(replacementState.nodeUniqueId, null)
  assert.equal(replacementState.cwd.toLowerCase(), temporary.toLowerCase())

  await waitUntil(() => !alive(oldMainPid) && !alive(oldHostPid), 5000, 'the old main and Host processes to exit')
  // The helper observes a newly spawned process for 2.2 seconds before it logs
  // success. Wait past that window so killing the stand-in below is not
  // mistaken for an early relaunch failure.
  await wait(2700)
  const logPath = join(restartDir, 'restart.log')
  await waitUntil(() => existsSync(logPath) && readFileSync(logPath, 'utf8').includes(`started new DeepSeek Harness process ${newPid}`),
    4000, 'the helper success log')
  const log = readFileSync(logPath, 'utf8')
  assert.match(log, new RegExp(`waiting for main process ${oldMainPid} to exit`))
  assert.match(log, new RegExp(`loaded spec for main PID ${oldMainPid} and host PID ${oldHostPid}`))
  const lastRestart = JSON.parse(readFileSync(join(restartDir, 'last-restart.json'), 'utf8'))
  assert.equal(lastRestart.previousMainPid, oldMainPid)
  assert.equal(lastRestart.previousHostPid, oldHostPid)
  assert.equal(lastRestart.newPid, newPid)

  killIfAlive(newPid)
  await waitUntil(() => !alive(newPid), 4000, 'the replacement process to stop after cleanup')
  newPid = undefined
})

test('the helper honours a cancellation marker before touching any process', async (t) => {
  const temporary = mkdtempSync(join(tmpdir(), 'ddr-cancel-'))
  const marker = join(temporary, 'replacement.json')
  const specPath = join(temporary, 'launch.json')
  const cancelPath = `${specPath}.cancel`
  const logPath = join(temporary, 'restart.log')
  const main = spawn(process.execPath, ['-e', 'setInterval(()=>{},1000)'], { stdio: 'ignore' })
  t.after(() => {
    killIfAlive(main.pid)
    rmSync(temporary, { recursive: true, force: true })
  })
  writeFileSync(specPath, JSON.stringify({
    version: 1,
    mainPid: main.pid,
    hostPid: 999999,
    mainExecutable: process.execPath,
    mainArgs: [replacement, marker],
    cwd: temporary,
    logPath,
    cancelPath,
    handoffDelayMs: 20,
  }))
  writeFileSync(cancelPath, 'cancel\n')

  const helper = spawn(process.execPath, [helperScript, specPath], {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    stdio: 'ignore',
  })
  const exitCode = await new Promise((resolve, reject) => {
    helper.once('error', reject)
    helper.once('exit', resolve)
  })
  assert.equal(exitCode, 0)
  assert.equal(alive(main.pid), true)
  assert.equal(existsSync(marker), false)
  assert.equal(existsSync(specPath), false)
  assert.equal(existsSync(cancelPath), false)
  assert.match(readFileSync(logPath, 'utf8'), /cancelled before main-process exit was requested/)
})
