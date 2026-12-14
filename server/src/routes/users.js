import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { User } from '../models/User.js'
import { Appointment } from '../models/Appointment.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { isValidEmail } from '../utils/validators.js'

const router = Router()

router.use(requireAuth)

const clean = (value) => String(value ?? '').trim()

router.post('/', requireRole('admin'), asyncHandler(async (req, res) => {
  const name = clean(req.body.name)
  const email = clean(req.body.email).toLowerCase()
  const phone = clean(req.body.phone)
  const specialty = clean(req.body.specialty)
  const password = String(req.body.password || '')

  if (!name || !isValidEmail(email)) {
    return res.status(400).json({ message: 'A name and a valid email are needed.' })
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'A password of at least 8 characters is needed for a new dentist.' })
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ message: 'That email is already in use.' })
  }

  const dentist = await User.create({
    name,
    email,
    phone,
    specialty,
    role: 'dentist',
    passwordHash: await bcrypt.hash(password, 10),
  })
  res.status(201).json(dentist)
}))

router.put('/:id', asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id)
  if (!target) {
    return res.status(404).json({ message: 'User not found.' })
  }

  const isSelf = target.id === req.user.id
  const adminEditingDentist = req.user.role === 'admin' && target.role === 'dentist'
  if (!isSelf && !adminEditingDentist) {
    return res.status(403).json({ message: 'You cannot edit that profile.' })
  }

  if (req.body.name !== undefined) target.name = clean(req.body.name)
  if (req.body.phone !== undefined) target.phone = clean(req.body.phone)

  if (adminEditingDentist) {
    if (req.body.specialty !== undefined) target.specialty = clean(req.body.specialty)

    if (req.body.email !== undefined) {
      const email = clean(req.body.email).toLowerCase()
      if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'That email address does not look right.' })
      }
      if (await User.exists({ email, _id: { $ne: target._id } })) {
        return res.status(409).json({ message: 'That email is already in use.' })
      }
      target.email = email
    }

    const password = String(req.body.password || '')
    if (password) {
      if (password.length < 8) {
        return res.status(400).json({ message: 'Password needs at least 8 characters.' })
      }
      target.passwordHash = await bcrypt.hash(password, 10)
    }
  }

  await target.save()
  res.json(target)
}))

router.delete('/:id', requireRole('admin'), asyncHandler(async (req, res) => {
  const target = await User.findById(req.params.id)
  if (!target || target.role !== 'dentist') {
    return res.status(404).json({ message: 'Dentist not found.' })
  }
  if (await Appointment.exists({ dentistId: target._id })) {
    return res.status(409).json({ message: 'This dentist has appointments, so the profile cannot be deleted.' })
  }
  await target.deleteOne()
  res.json({ message: 'Dentist deleted' })
}))

export default router