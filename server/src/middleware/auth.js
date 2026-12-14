import jwt from 'jsonwebtoken'
import { config } from '../config.js'

function readUser(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return null
  const payload = jwt.verify(token, config.jwtSecret)
  return { id: payload.id, role: payload.role, name: payload.name }
}

export function requireAuth(req, res, next) {
  try {
    const user = readUser(req)
    if (!user) {
      return res.status(401).json({ message: 'Please log in first' })
    }
    req.user = user
    next()
  } catch {
    res.status(401).json({ message: 'Your session has expired, please log in again' })
  }
}

export function optionalAuth(req, res, next) {
  try {
    req.user = readUser(req)
    next()
  } catch {
    res.status(401).json({ message: 'Your session has expired, please log in again' })
  }
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return res.status(403).json({ message: 'You do not have access to that' })
  }
  next()
}