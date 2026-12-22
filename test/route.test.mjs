import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRestartRoute, ROUTE_PATH, RESTART_HEADER } from '../index.js'

const EXECUTABLE = 'C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe'

function makeHarness(t, options = {}) {
  const root = mkdtempSync(join(tmpdir(), 'ddr-route-'))
  const directory = join(root, 'dsh-desktop-restart')
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const host = {
    pid: 4321,
    ppid: 1234,
    execPath: EXECUTABLE,
    env: { ...process.env, DSH_HOME: root },
    cwd: () => root,
    versions: { electron: '39.0.0' },
    send() {},
    ...options.host,
  }
  const spawnCalls = []
  const killCalls = []
  const failures = options.spawnFailures ?? []
  let spawnFailureIndex = 0
  const spawnProcess = (command, args, spawnOptions) => {
    const call = { command, args, options: spawnOptions, child: null }
    const fail = spawnFailureIndex < failures.length ? failures[spawnFailureIndex++] : null
    const child = new EventEmitter()
    child.pid = 8000 + spawnCalls.length
    child.unrefCalled = false
    child.unref = () => { child.unrefCalled = true }
    call.child = child
    spawnCalls.push(call)
    if (fail) queueMicrotask(() => child.emit('error', new Error(fail)))
    else queueMicrotask(() => child.emit('spawn'))
    return child
  }
  let killBehavior = options.killBehavior ?? (() => {})
  const killProcess = (pid, signal) => {
    killCalls.push([pid, signal])
    killBehavior(pid, signal, killCalls.length)
  }
  const readParentProcess = options.readParentProcess ?? (async () => ({
    executablePath: EXECUTABLE,
    commandLine: `"${EXECUTABLE}" --sample "two words"`,
  }))
  const route = createRestartRoute({}, {
    host,
    canRestart: options.canRestart ?? true,
    directory,
    spawnProcess,
    killProcess,
    readParentProcess,
  })
  const server = createServer((req, res) => {
    Promise.resolve(route.handler(req, res)).catch((error) => {
      res.statusCode = 500
      res.end(String(error))
    })
  })
  let origin
  const listening = new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      origin = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
  t.after(async () => {
    server.closeAllConnections?.()
    await new Promise(resolve => server.close(resolve))
  })
  return {
    root, directory, host, route, spawnCalls, killCalls, listening,
    get origin() { return origin },
    setKillBehavior(fn) { killBehavior = fn },
  }
}

function post(harness, headers = {}) {
  return fetch(`${harness.origin}${ROUTE_PATH}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      [RESTART_HEADER]: '1',
      ...headers,
    },
    body: '{}',
  })
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

test('GET reports readiness and unsupported hosts return 501', async (t) => {
  const harness = makeHarness(t, { canRestart: false })
  await harness.listening
  const status = await (await fetch(`${harness.origin}${ROUTE_PATH}`)).json()
  assert.equal(status.ok, true)
  assert.equal(status.canRestart, false)
  assert.equal(status.restarting, false)
  const unsupported = await post(harness)
  assert.equal(unsupported.status, 501)
  assert.equal((await unsupported.json()).errorCode, 'unsupported')
  assert.equal(harness.spawnCalls.length, 0)
  const method = await fetch(`${harness.origin}${ROUTE_PATH}`, { method: 'DELETE' })
  assert.equal(method.status, 405)
  assert.equal(harness.killCalls.length, 0)
})

test('POST validates content type and the anti-cross-site header', async (t) => {
  const harness = makeHarness(t)
  await harness.listening
  const wrongType = await fetch(`${harness.origin}${ROUTE_PATH}`, {
    method: 'POST', headers: { [RESTART_HEADER]: '1' }, body: '{}',
  })
  assert.equal(wrongType.status, 415)
  const missingHeader = await fetch(`${harness.origin}${ROUTE_PATH}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
  })
  assert.equal(missingHeader.status, 403)
  const lookalikeType = await fetch(`${harness.origin}${ROUTE_PATH}`, {
    method: 'POST', headers: { 'content-type': 'application/jsonp', [RESTART_HEADER]: '1' }, body: '{}',
  })
  assert.equal(lookalikeType.status, 415)
  assert.equal(harness.spawnCalls.length, 0)
  assert.equal(harness.killCalls.length, 0)
})

test('accepted POST starts one detached helper, exits the main process, and reports the spec', async (t) => {
  let resolveParent
  const parentInfo = new Promise(resolve => { resolveParent = resolve })
  const harness = makeHarness(t, { readParentProcess: () => parentInfo })
  await harness.listening

  const first = post(harness)
  await wait(20)
  // A second click arrives while the first request is still preparing. It
  // must not start a second helper or a second exit request.
  const second = await post(harness)
  assert.equal(second.status, 202)
  assert.equal((await second.json()).alreadyRestarting, true)
  resolveParent({
    executablePath: EXECUTABLE,
    commandLine: `"${EXECUTABLE}" --profile "sample profile"`,
  })
  const firstResponse = await first
  assert.equal(firstResponse.status, 202)
  const payload = await firstResponse.json()
  assert.equal(payload.ok, true)
  assert.equal(payload.accepted, true)
  assert.equal(payload.restarting, true)

  await wait(220)
  assert.equal(harness.spawnCalls.length, 1)
  assert.equal(harness.killCalls.length, 1)
  assert.deepEqual(harness.killCalls[0], [harness.host.ppid, 'SIGTERM'])
  const spawn = harness.spawnCalls[0]
  assert.equal(spawn.command, EXECUTABLE)
  assert.equal(spawn.args[0].endsWith('restart-helper.mjs'), true)
  assert.equal(spawn.options.detached, true)
  assert.equal(spawn.options.stdio, 'ignore')
  assert.equal(spawn.options.env.ELECTRON_RUN_AS_NODE, '1')
  assert.equal(spawn.child.unrefCalled, true)
  const specPath = spawn.args[1]
  assert.equal(existsSync(specPath), true)
  const spec = JSON.parse(readFileSync(specPath, 'utf8'))
  assert.equal(spec.mainPid, harness.host.ppid)
  assert.equal(spec.hostPid, harness.host.pid)
  assert.deepEqual(spec.mainArgs, ['--profile', 'sample profile'])
  assert.equal(spec.mainExecutable, EXECUTABLE)
  assert.equal(spec.cwd, harness.root)
  const status = await (await fetch(`${harness.origin}${ROUTE_PATH}`)).json()
  assert.equal(status.restarting, true)
  assert.equal(status.startedAt > 0, true)
})

test('a helper spawn failure returns 500, cleans the spec, and allows a retry', async (t) => {
  const harness = makeHarness(t, { spawnFailures: ['simulated spawn failure'] })
  await harness.listening
  const failed = await post(harness)
  assert.equal(failed.status, 500)
  const failure = await failed.json()
  assert.equal(failure.ok, false)
  assert.equal(failure.errorCode, 'launch-failed')
  assert.match(failure.error, /simulated spawn failure/)
  assert.equal(harness.route.state.restarting, false)
  assert.equal(harness.killCalls.length, 0)
  const status = await (await fetch(`${harness.origin}${ROUTE_PATH}`)).json()
  assert.equal(status.restarting, false)
  assert.equal(status.errorCode, 'launch-failed')

  const retry = await post(harness)
  assert.equal(retry.status, 202)
  await wait(220)
  assert.equal(harness.spawnCalls.length, 2)
  assert.equal(harness.killCalls.length, 1)
})

test('an exit-hook failure is visible through GET, cancels the helper, and can be retried', async (t) => {
  const harness = makeHarness(t, {
    killBehavior: (pid, _signal, call) => {
      if (call === 1) throw new Error('access denied')
    },
  })
  await harness.listening
  const accepted = await post(harness)
  assert.equal(accepted.status, 202)
  await wait(240)
  const status = await (await fetch(`${harness.origin}${ROUTE_PATH}`)).json()
  assert.equal(status.restarting, false)
  assert.equal(status.errorCode, 'exit-failed')
  assert.match(status.error, /access denied/)
  const specPath = harness.spawnCalls[0].args[1]
  assert.equal(existsSync(`${specPath}.cancel`), true)
  assert.equal(existsSync(specPath), false)
  // call 2 is the cancellation request for the detached helper PID.
  assert.deepEqual(harness.killCalls[1], [harness.spawnCalls[0].child.pid, 'SIGTERM'])

  const retry = await post(harness)
  assert.equal(retry.status, 202)
  await wait(220)
  assert.equal(harness.spawnCalls.length, 2)
  assert.equal(harness.killCalls.at(-1)[0], harness.host.ppid)
})

test('a parent executable mismatch refuses to terminate an unrelated process', async (t) => {
  const harness = makeHarness(t, {
    readParentProcess: async () => ({
      executablePath: 'C:\\Windows\\System32\\not-deepseek.exe',
      commandLine: '"C:\\Windows\\System32\\not-deepseek.exe"',
    }),
  })
  await harness.listening
  const failed = await post(harness)
  assert.equal(failed.status, 500)
  const payload = await failed.json()
  assert.equal(payload.errorCode, 'launch-failed')
  assert.match(payload.error, /parent process is not/i)
  assert.equal(harness.spawnCalls.length, 0)
  assert.equal(harness.killCalls.length, 0)
})
