import http from 'http'
import mongoose from 'mongoose'
import { app } from './app.js'
import { config } from './config.js'
import { setupRealtime } from './realtime.js'

async function start() {
  await mongoose.connect(config.mongoUri)
  console.log('Connected to MongoDB')

  const server = http.createServer(app)
  setupRealtime(server)

  server.listen(config.port, () => {
    console.log(`API listening on port ${config.port}`)
  })
}

start().catch((err) => {
  console.error('Could not start the server', err)
  process.exit(1)
})