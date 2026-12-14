import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { User } from '../models/User.js'
import { config } from '../config.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { isValidEmail } from '../utils/validators.js'

const router = Router()

function signToken(user) {
  return jwt.sign(
    { id: String(user._id), role: user.role, name: user.name },
    config.jwtSecret,
    { expiresIn: '7d' }
  )
}

router.post('/register', asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  const email = String(req.body.email || '').trim().toLowerCase()
  const phone = String(req.body.phone || '').trim()
  const password = String(req.body.password || '')

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required.' })
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ message: 'That email address does not look right.' })
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password needs at least 8 characters.' })
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ message: 'That email is already registered.' })
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const user = await User.create({ name, email, phone, passwordHash, role: 'patient' })

  res.status(201).json({ token: signToken(user), user })
}))

router.post('/login', asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')

  const user = await User.findOne({ email })
  const matches = user && (await bcrypt.compare(password, user.passwordHash))

  if (!matches) {
    return res.status(401).json({ message: 'Incorrect email or password.' })
  }

  res.json({ token: signToken(user), user })
}))

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id)
  if (!user) {
    return res.status(401).json({ message: 'That account no longer exists.' })
  }
  res.json(user)
}))

export default router