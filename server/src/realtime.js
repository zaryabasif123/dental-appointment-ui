import { WebSocketServer, WebSocket } from 'ws'
import jwt from 'jsonwebtoken'
import { config } from './config.js'

let wss = null

function countOnline() {
  return [...wss.clients].filter((client) => client.readyState === WebSocket.OPEN).length
}

export function broadcast(type, payload = {}) {
  if (!wss) return
  const message = JSON.stringify({ type, payload })
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message)
    }
  })
}

export function sendTo(userIds, type, payload) {
  if (!wss) return
  const message = JSON.stringify({ type, payload })
  wss.clients.forEach((client) => {
    const allowed = client.user && (client.user.role === 'admin' || userIds.includes(client.user.id))
    if (allowed && client.readyState === WebSocket.OPEN) {
      client.send(message)
    }
  })
}

export function setupRealtime(server) {
  wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', (socket, req) => {
    const url = new URL(req.url, 'http://localhost')
    const token = url.searchParams.get('token')

    try {
      socket.user = jwt.verify(token, config.jwtSecret)
    } catch {
      socket.close(4001, 'Unauthorised')
      return
    }

    socket.isAlive = true
    socket.on('pong', () => {
      socket.isAlive = true
    })

    const announcePresence = () => broadcast('presence', { online: countOnline() })
    announcePresence()
    socket.on('close', announcePresence)
  })

  const heartbeat = setInterval(() => {
    wss.clients.forEach((client) => {
      if (client.isAlive === false) {
        client.terminate()
        return
      }
      client.isAlive = false
      client.ping()
    })
  }, 30000)

  wss.on('close', () => clearInterval(heartbeat))
}