import mongoose from 'mongoose'
import { app } from '../server/src/app.js'

let pending = null

function connect() {
  if (mongoose.connection.readyState === 1) return Promise.resolve()
  if (!pending) {
    pending = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .catch((err) => {
        pending = null
        throw err
      })
  }
  return pending
}

export default async function handler(req, res) {
  try {
    await connect()
  } catch {
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ error: 'Database unavailable' }))
    return
  }
  return app(req, res)
}