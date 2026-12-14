import { Router } from 'express'
import { User } from '../models/User.js'
import { Service } from '../models/Service.js'
import { Appointment } from '../models/Appointment.js'
import { optionalAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

router.get('/', optionalAuth, asyncHandler(async (req, res) => {
  const services = await Service.find().sort({ name: 1 })

  if (!req.user) {
    return res.json({ services, users: [], appointments: [], busy: [] })
  }

  const { id, role } = req.user
  const busy = await Appointment
    .find({ status: { $ne: 'Cancelled' } })
    .select('dentistId serviceId date time status')

  let appointments
  let users

  if (role === 'admin') {
    appointments = await Appointment.find()
    users = await User.find()
  } else if (role === 'dentist') {
    appointments = await Appointment.find({ dentistId: id })
    const patientIds = appointments.map((item) => item.patientId)
    users = await User.find({ $or: [{ _id: id }, { _id: { $in: patientIds } }] })
  } else {
    appointments = await Appointment.find({ patientId: id })
    const self = await User.findById(id)
    const dentists = await User.find({ role: 'dentist' }).select('name role specialty')
    users = [self, ...dentists]
  }

  res.json({ services, users, appointments, busy })
}))

export default router