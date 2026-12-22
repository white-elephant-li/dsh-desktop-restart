import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'

const plugin = await import(pathToFileURL(process.env.PLUGIN_INDEX).href)
const replacement = process.env.REPLACEMENT_SCRIPT
const marker = process.env.MARKER_PATH
const directory = process.env.RESTART_DIR

const route = plugin.createRestartRoute({}, {
  canRestart: true,
  directory,
  // A disposable "Desktop main" process: it is this Host's parent and will be
  // replaced by a harmless marker-writing stand-in rather than a new Desktop.
  readParentProcess: async (pid) => {
    if (pid !== process.ppid) throw new Error('unexpected parent PID')
    return {
      executablePath: process.execPath,
      commandLine: `"${process.execPath}" "${replacement}" "${marker}"`,
    }
  },
})

const server = createServer((req, res) => {
  Promise.resolve(route.handler(req, res)).catch((error) => {
    res.statusCode = 500
    res.end(String(error))
  })
})

await new Promise((resolve, reject) => {
  server.once('error', reject)
  server.listen(0, '127.0.0.1', resolve)
})

let closing = false
function close() {
  if (closing) return
  closing = true
  server.closeAllConnections?.()
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(0), 500).unref()
}
process.once('disconnect', close)
process.once('SIGTERM', close)

process.stdout.write(`READY ${server.address().port} ${process.pid}\n`)
setInterval(() => {}, 1000)
