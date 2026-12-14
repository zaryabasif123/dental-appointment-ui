import { Router } from 'express'
import { Service } from '../models/Service.js'
import { Appointment } from '../models/Appointment.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const fields = ['name', 'description', 'minutes', 'price']

function pickFields(body) {
  const picked = {}
  for (const field of fields) {
    if (body[field] !== undefined) {
      picked[field] = body[field]
    }
  }
  return picked
}

router.get('/', asyncHandler(async (req, res) => {
  res.json(await Service.find().sort({ name: 1 }))
}))

router.post('/', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
  const service = await Service.create(pickFields(req.body))
  res.status(201).json(service)
}))

router.put('/:id', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, pickFields(req.body), {
    new: true,
    runValidators: true,
  })
  if (!service) {
    return res.status(404).json({ message: 'Service not found.' })
  }
  res.json(service)
}))

router.delete('/:id', requireAuth, requireRole('admin'), asyncHandler(async (req, res) => {
  if (await Appointment.exists({ serviceId: req.params.id })) {
    return res.status(409).json({ message: 'This service has appointments, so it cannot be deleted.' })
  }
  const service = await Service.findByIdAndDelete(req.params.id)
  if (!service) {
    return res.status(404).json({ message: 'Service not found.' })
  }
  res.json({ message: 'Service deleted' })
}))

export default router