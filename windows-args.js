/**
 * Split one Windows command line using the same quoting rules as the Microsoft
 * C runtime. The Desktop main process is relaunched from the command line WMI
 * reports for its PID, so quoted executable paths and arguments must survive.
 *
 * @param {string} commandLine
 * @returns {string[]}
 */
export function splitWindowsCommandLine(commandLine) {
  const args = []
  let current = ''
  let inQuotes = false
  let started = false
  let backslashes = 0

  const flushBackslashes = () => {
    if (backslashes > 0) current += '\\'.repeat(backslashes)
    backslashes = 0
  }

  for (let index = 0; index < commandLine.length; index += 1) {
    const char = commandLine[index]
    if (char === '\\') {
      backslashes += 1
      started = true
      continue
    }
    if (char === '"') {
      const half = Math.floor(backslashes / 2)
      current += '\\'.repeat(half)
      if (backslashes % 2 === 1) {
        current += '"'
      } else if (inQuotes && commandLine[index + 1] === '"') {
        current += '"'
        index += 1
      } else {
        inQuotes = !inQuotes
      }
      backslashes = 0
      started = true
      continue
    }
    flushBackslashes()
    if (!inQuotes && (char === ' ' || char === '\t' || char === '\n' || char === '\r')) {
      if (started) {
        args.push(current)
        current = ''
        started = false
      }
      continue
    }
    current += char
    started = true
  }
  flushBackslashes()
  if (started) args.push(current)
  return args
}

/**
 * Recover the Desktop main process arguments from its executable path and raw
 * command line. An unrecognised executable prefix yields no arguments instead
 * of forwarding an unverified command line to a newly launched app.
 *
 * @param {{ executablePath?: string, commandLine?: string }} processInfo
 * @returns {string[]}
 */
export function mainArgumentsFromCommandLine(processInfo) {
  const tokens = typeof processInfo.commandLine === 'string'
    ? splitWindowsCommandLine(processInfo.commandLine)
    : []
  if (tokens.length === 0) return []
  const executable = (processInfo.executablePath ?? tokens[0]).replace(/\//g, '\\').toLowerCase()
  const first = tokens[0].replace(/\//g, '\\').toLowerCase()
  return first === executable ? tokens.slice(1) : []
}
