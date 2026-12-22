import { writeFileSync } from 'node:fs'

const marker = process.argv[2]
writeFileSync(marker, JSON.stringify({
  pid: process.pid,
  argv: process.argv.slice(2),
  electronRunAsNode: process.env.ELECTRON_RUN_AS_NODE ?? null,
  nodeChannelFd: process.env.NODE_CHANNEL_FD ?? null,
  nodeChannelSerializationMode: process.env.NODE_CHANNEL_SERIALIZATION_MODE ?? null,
  nodeUniqueId: process.env.NODE_UNIQUE_ID ?? null,
  cwd: process.cwd(),
}, null, 2) + '\n')

// The helper waits briefly to catch a malformed relaunch. Stay alive past that
// window so the test exercises the successful path.
setInterval(() => {}, 1000)
