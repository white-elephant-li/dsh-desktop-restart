#!/usr/bin/env node
/**
 * Public-release preflight. Fails on machine-specific values, accidental
 * screenshots/logs, credentials, and incomplete package metadata before a
 * repository is pushed to GitHub.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir, userInfo } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const self = 'scripts/audit-public.mjs'
const findings = []
const scanned = []

const ignoredDirectories = new Set(['.git'])
const forbiddenDirectories = new Set(['node_modules', 'coverage', 'dist'])
const textExtensions = new Set([
  '.cjs', '.css', '.html', '.js', '.json', '.md', '.mjs', '.svg', '.txt', '.yaml', '.yml',
  '.gitignore', '.gitattributes',
])
const forbiddenNames = [
  /^\.env(?:\.|$)/i,
  /\.log$/i,
  /\.tgz$/i,
  /\.(?:png|jpe?g|webp|gif|bmp|ico)$/i,
  /^(?:Thumbs\.db|Desktop\.ini|\.DS_Store)$/i,
]
const requiredFiles = [
  '.gitattributes',
  '.gitignore',
  'LICENSE',
  'README.md',
  'README.en.md',
  'CHANGELOG.md',
  'client.js',
  'cordis.patch.yml',
  'docs/DETAIL.md',
  'docs/DETAIL.zh.md',
  'docs/preview.svg',
  'icon.svg',
  'index.js',
  'locale/en.json',
  'locale/zh.json',
  'package.json',
  'restart-helper.mjs',
  'windows-args.js',
]

const localMachineValues = new Set()
for (const value of [homedir(), dirname(root), userInfo().username]) {
  if (typeof value === 'string' && value.trim().length >= 4) localMachineValues.add(value.trim().toLowerCase())
}

const genericChecks = [
  {
    id: 'windows-user-path',
    label: 'absolute Windows user-profile path',
    pattern: /[A-Za-z]:\\{1,2}Users\\{1,2}[^\\\s"']+/gi,
  },
  {
    id: 'loopback-port',
    label: 'machine-specific loopback URL',
    pattern: /https?:\/\/(?:localhost|127\.0\.0\.1):\d+/gi,
  },
  {
    id: 'email',
    label: 'personal email address',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    id: 'cn-mobile',
    label: 'Chinese mobile number',
    pattern: /(?<!\d)1[3-9]\d{9}(?!\d)/g,
  },
  {
    id: 'github-token',
    label: 'GitHub token',
    pattern: /\b(?:github_pat_|gh[pousr]_)[A-Za-z0-9_]{16,}\b/g,
  },
  {
    id: 'api-key',
    label: 'API key pattern',
    pattern: /\b(?:sk-[A-Za-z0-9_-]{16,}|AKIA[0-9A-Z]{16})\b/g,
  },
  {
    id: 'private-key',
    label: 'private-key block',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  },
  {
    id: 'bearer-token',
    label: 'bearer credential',
    pattern: /\bBearer\s+[A-Za-z0-9._~-]{20,}/gi,
  },
]

function addFinding(file, line, message) {
  findings.push(`${file}${line ? `:${line}` : ''} — ${message}`)
}

function walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name)
    const relativePath = relative(root, absolute).split(sep).join('/')
    if (entry.isDirectory()) {
      if (ignoredDirectories.has(entry.name)) continue
      if (forbiddenDirectories.has(entry.name)) {
        addFinding(relativePath, 0, 'generated or local directory must not be published')
        continue
      }
      walk(absolute)
      continue
    }
    scanned.push(relativePath)
    if (forbiddenNames.some(pattern => pattern.test(entry.name))) {
      addFinding(relativePath, 0, 'local-only asset, secret file, archive, or log')
    }
  }
}

for (const required of requiredFiles) {
  if (!existsSync(join(root, required))) addFinding(required, 0, 'required public-release file is missing')
}

walk(root)

for (const relativePath of scanned) {
  if (relativePath === self) continue
  const absolute = join(root, ...relativePath.split('/'))
  if (statSync(absolute).size > 2 * 1024 * 1024) {
    addFinding(relativePath, 0, 'text file exceeds the 2 MiB public-release scan limit')
    continue
  }
  const extension = extname(relativePath).toLowerCase()
  const base = relativePath.split('/').at(-1) ?? ''
  if (!textExtensions.has(extension) && !textExtensions.has(base) && !/^(?:LICENSE|README)(?:\.|$)/i.test(base)) continue
  const content = readFileSync(absolute, 'utf8')
  const lines = content.split(/\r?\n/)
  const lower = content.toLowerCase()
  for (const localValue of localMachineValues) {
    if (lower.includes(localValue)) {
      const line = lines.findIndex(candidate => candidate.toLowerCase().includes(localValue)) + 1
      addFinding(relativePath, line, 'contains a value from this machine (home directory, workspace parent, or username)')
    }
  }
  for (const check of genericChecks) {
    for (const lineIndex of lines.keys()) {
      check.pattern.lastIndex = 0
      const match = check.pattern.exec(lines[lineIndex])
      if (match) addFinding(relativePath, lineIndex + 1, `contains ${check.label} (${match[0].slice(0, 80)})`)
    }
  }
}

for (const localePath of ['locale/en.json', 'locale/zh.json']) {
  try {
    const locale = JSON.parse(readFileSync(join(root, localePath), 'utf8'))
    if (!locale.meta?.title || !locale.meta?.description || !locale.meta?.detail) {
      addFinding(localePath, 0, 'meta.title, meta.description, and meta.detail are all required')
    }
    if (locale.meta?.detail && !existsSync(join(root, locale.meta.detail))) {
      addFinding(localePath, 0, `declared detail document is missing: ${locale.meta.detail}`)
    }
  } catch (error) {
    addFinding(localePath, 0, `invalid JSON: ${error instanceof Error ? error.message : String(error)}`)
  }
}

try {
  const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  if (!manifest.license) addFinding('package.json', 0, 'license must be declared')
  if (manifest.private !== true) addFinding('package.json', 0, 'keep private=true until an intentional npm release')
  const expectedFiles = [
    'CHANGELOG.md', 'client.js', 'cordis.patch.yml', 'docs', 'icon.svg', 'index.js', 'locale/*.json',
    'README.md', 'restart-helper.mjs', 'windows-args.js',
  ]
  for (const requiredFile of expectedFiles) {
    if (!manifest.files?.includes(requiredFile)) addFinding('package.json', 0, `files must include ${requiredFile}`)
  }
} catch (error) {
  addFinding('package.json', 0, `invalid JSON: ${error instanceof Error ? error.message : String(error)}`)
}

if (findings.length > 0) {
  process.stderr.write(`Public-release audit failed with ${findings.length} finding(s):\n`)
  for (const finding of findings) process.stderr.write(`  - ${finding}\n`)
  process.exit(1)
}

process.stdout.write(`Public-release audit passed: ${scanned.length} files scanned, no local or secret data found.\n`)
