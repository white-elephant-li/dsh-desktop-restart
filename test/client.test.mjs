import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8')

function loadClientDefinition() {
  let definition
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(value) { definition = value },
      },
    },
  }
  vm.runInNewContext(source, sandbox, { filename: 'client.js' })
  assert.ok(definition, 'client module definition should be registered')
  return definition
}

function loadClientPlugin() {
  const definition = loadClientDefinition()
  assert.equal(definition.id, '@local/dsh-desktop-restart')
  const plugin = definition.factory((id) => {
    if (id === 'react') return { createElement() {} }
    throw new Error(`unexpected client dependency: ${id}`)
  })
  return plugin
}

test('the Settings hint keeps the tokenized separators returned by DSH', () => {
  const { formatShortcutHint } = loadClientPlugin()

  // DSH presentBinding() emits ['Ctrl', '+', ','] on Windows; the '+' tokens
  // are keycaps, so adding another separator would render "Ctrl+++,".
  assert.equal(formatShortcutHint({ keys: Object.freeze(['Ctrl', '+', ',']) }), 'Ctrl+,')
  assert.equal(formatShortcutHint({ keys: ['Ctrl', '+', 'Shift', '+', ','] }), 'Ctrl+Shift+,')
  assert.equal(formatShortcutHint({ keys: ['⌘', ','] }), '⌘,')
})

test('the Settings hint is empty when the shortcut is unavailable', () => {
  const { formatShortcutHint } = loadClientPlugin()

  assert.equal(formatShortcutHint(undefined), '')
  assert.equal(formatShortcutHint({}), '')
  assert.equal(formatShortcutHint({ keys: undefined }), '')
})

test('the account menu uses the token-safe formatter for its Settings row', () => {
  assert.doesNotMatch(source, /settingsShortcut\?\.keys\?\.join\(['"]\+['"]\)/)
  assert.match(source, /shortcut:\s*formatShortcutHint\(settingsShortcut\)/)
})

test('the Client declares the current Cordis associated service key', () => {
  const plugin = loadClientPlugin()

  assert.ok(plugin.inject.includes('remote:account'))
  assert.equal(plugin.inject.includes('remote.account'), false)
})

test('the Restart row uses the shared menu surface and interaction colors', () => {
  assert.match(source, /\.ddr-menu-item\s*\{[^}]*\bbackground:\s*transparent;/)
  assert.match(source, /\.ddr-menu-item:hover:not\(\[aria-disabled="true"\]\)\s*\{\s*background:\s*var\(--dsw-alias-interactive-bg-hover\);/)
  assert.match(source, /\.ddr-menu-item:focus-visible\s*\{\s*background:\s*var\(--dsw-alias-interactive-bg-hover\);/)
  assert.match(source, /\.ddr-menu-item:active:not\(\[aria-disabled="true"\]\)\s*\{\s*background:\s*var\(--dsw-alias-interactive-bg-active\);/)

  // Restart keeps typographic emphasis only; it must not restore a brand
  // tint at rest or override the shared hover/focus feedback or icon color.
  const restartRule = source.match(/\.ddr-menu-item--restart\s*\{([^}]*)\}/)
  assert.ok(restartRule, 'the Restart row rule should exist')
  assert.doesNotMatch(restartRule[1], /\b(?:background|color)\b/)
  assert.doesNotMatch(source, /\.ddr-menu-item--restart(?::hover|:focus-visible|:active|\s+\.ddr-menu-icon)/)
})
