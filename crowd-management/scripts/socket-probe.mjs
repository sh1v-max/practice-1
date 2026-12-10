// Socket.IO probe (Phase 0): connect to the Kloudspot server, print every
// event it sends for 30 seconds, then disconnect and show a summary.
//
// Run from the crowd-management folder:
//   npm run probe:socket
// which runs: node --env-file=.env scripts/socket-probe.mjs
//
// The server needs a login token. Paste it after TOKEN= in the .env file.
// --env-file=.env makes Node read that file into process.env before the
// script starts. The token is NEVER printed.

import { io } from 'socket.io-client'

const SERVER_URL = 'https://hiring-dev.internal.kloudspot.com'
const LISTEN_SECONDS = 30
const token = process.env.TOKEN

// 1. Open the "phone line".
//    io() starts connecting straight away. Socket.IO adds its own path
//    (/socket.io/) to the URL, so we give it only the server address.
const socket = io(SERVER_URL, {
  transports: ['websocket'], // skip the HTTP-polling warm-up, go straight to WebSocket
  // If a token is given, send it the standard Socket.IO way (the `auth` payload).
  auth: token ? { token } : undefined,
})

console.log(`Connecting to ${SERVER_URL} ${token ? '(with token)' : '(no token)'}...`)

// 2. Built-in events: did the call connect, fail, or drop?
socket.on('connect', () => {
  console.log(`✅ Connected. Socket id: ${socket.id}`)
  console.log(`Listening for ${LISTEN_SECONDS} seconds...\n`)
})

socket.on('connect_error', (err) => {
  console.log(`❌ Could not connect: ${err.message}`)
})

socket.on('disconnect', (reason) => {
  console.log(`🔌 Disconnected: ${reason}`)
})

// 3. Every event the SERVER sends, whatever its name.
//    onAny() catches all of them, so we also see events the brief didn't mention.
const counts = {}

socket.onAny((eventName, ...args) => {
  counts[eventName] = (counts[eventName] ?? 0) + 1
  const time = new Date().toISOString().slice(11, 19) // HH:mm:ss (UTC)

  // Print the first 3 of each event in full, after that just a dot, so the
  // terminal doesn't flood.
  if (counts[eventName] <= 3) {
    console.log(`[${time}] 📨 ${eventName}`)
    console.log(JSON.stringify(args.length === 1 ? args[0] : args, null, 2))
    console.log()
  } else {
    process.stdout.write('.')
  }
})

// 4. After 30 seconds: hang up and print what we saw.
setTimeout(() => {
  console.log('\n\n===== Summary =====')
  if (Object.keys(counts).length === 0) {
    console.log('No events received.')
  } else {
    for (const [name, count] of Object.entries(counts)) {
      console.log(`${name}: ${count} message(s) in ${LISTEN_SECONDS} s`)
    }
  }
  socket.disconnect()
  process.exit(0)
}, LISTEN_SECONDS * 1000)
