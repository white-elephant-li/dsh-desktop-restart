import test from 'node:test'
import assert from 'node:assert/strict'
import { mainArgumentsFromCommandLine, splitWindowsCommandLine } from '../windows-args.js'

test('splits quoted Windows executable paths and quoted arguments', () => {
  assert.deepEqual(
    splitWindowsCommandLine('"C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe" --profile "desk top" --name=x'),
    ['C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe', '--profile', 'desk top', '--name=x'],
  )
})

test('handles the standard backslash and quote rules', () => {
  assert.deepEqual(
    splitWindowsCommandLine('exe a\\\\b "a\\\\\\"b" "" "a b""c"'),
    ['exe', 'a\\\\b', 'a\\"b', '', 'a b"c'],
  )
})

test('packaged Desktop yields no relaunch arguments', () => {
  const executable = 'C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe'
  assert.deepEqual(mainArgumentsFromCommandLine({
    executablePath: executable,
    commandLine: `"${executable}"`,
  }), [])
})

test('development-style arguments follow the executable', () => {
  assert.deepEqual(mainArgumentsFromCommandLine({
    executablePath: 'C:\\electron\\electron.exe',
    commandLine: '"C:\\electron\\electron.exe" "C:\\repo\\apps\\desktop" --inspect=9333',
  }), ['C:\\repo\\apps\\desktop', '--inspect=9333'])
})

test('an unrecognised executable prefix yields no forwarded arguments', () => {
  assert.deepEqual(mainArgumentsFromCommandLine({
    executablePath: 'C:\\Program Files\\DeepSeek Harness\\DeepSeek Harness.exe',
    commandLine: '"C:\\Windows\\System32\\other.exe" --foreign-flag',
  }), [])
})
