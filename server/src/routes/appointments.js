import { Router } from 'express'
import { Appointment, STATUSES } from '../models/Appointment.js'
import { User } from '../models/User.js'
import { requireAuth } from '../middleware/auth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { isValidDate, isValidTime, isPast } from '../utils/validators.js'
import { slotProblem } from '../utils/slots.js'
import { broadcast, sendTo } from '../realtime.js'

const router = Router()

router.use(requireAuth)

const clashMessage = 'That dentist is already booked at this time.'
const patientFields = ['serviceId', 'dentistId', 'date', 'time', 'note']
const adminFields = ['patientId', 'serviceId', 'dentistId', 'date', 'time', 'note', 'visitNote']
const slotFields = ['dentistId', 'serviceId', 'date', 'time']

async function announce(appointment, label) {
  const patient = await User.findById(appointment.patientId).select('name')
  const patientId = String(appointment.patientId)
  const dentistId = String(appointment.dentistId)

  sendTo([patientId, dentistId], 'update', {
    id: `${appointment.id}-${Date.now()}`,
    patientId,
    dentistId,
    text: `${patient?.name ?? 'A patient'}, ${appointment.date} at ${appointment.time}: ${label}`,
  })
  broadcast('changed')
}

router.post('/', asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user

  if (role === 'dentist') {
    return res.status(403).json({ message: 'Dentists cannot book appointments.' })
  }

  const isAdmin = role === 'admin'
  const { dentistId, serviceId, date, time } = req.body
  const patientId = isAdmin ? req.body.patientId : userId
  const status = isAdmin && STATUSES.includes(req.body.status) ? req.body.status : 'Booked'
  const note = String(req.body.note || '').slice(0, 200)

  if (!patientId || !dentistId || !serviceId) {
    return res.status(400).json({ message: 'Please choose a patient, dentist and service.' })
  }
  if (!isValidDate(date) || !isValidTime(time)) {
    return res.status(400).json({ message: 'Please choose a valid date and time.' })
  }
  if (!isAdmin && isPast(date, time)) {
    return res.status(400).json({ message: 'That time has already passed.' })
  }
  if (isAdmin && !(await User.exists({ _id: patientId, role: 'patient' }))) {
    return res.status(400).json({ message: 'That patient does not exist.' })
  }

  if (status !== 'Cancelled') {
    const problem = await slotProblem({ dentistId, serviceId, date, time })
    if (problem) {
      return res.status(409).json({ message: problem })
    }
  }

  try {
    const appointment = await Appointment.create({
      patientId, dentistId, serviceId, date, time, status, note,
    })
    await announce(appointment, appointment.status)
    res.status(201).json(appointment)
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: clashMessage })
    }
    throw err
  }
}))

router.put('/:id', asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found.' })
  }

  const { role, id: userId } = req.user
  const body = req.body
  const wasCancelled = appointment.status === 'Cancelled'

  if (role === 'patient') {
    if (String(appointment.patientId) !== userId) {
      return res.status(403).json({ message: 'You can only change your own appointments.' })
    }
    if (appointment.status !== 'Booked') {
      return res.status(400).json({ message: 'Only booked appointments can be changed.' })
    }
    if (body.status !== undefined && !['Booked', 'Cancelled'].includes(body.status)) {
      return res.status(403).json({ message: 'Patients can only book or cancel appointments.' })
    }
    for (const key of patientFields) {
      if (body[key] !== undefined) appointment[key] = body[key]
    }
    if (body.status === 'Cancelled') appointment.status = 'Cancelled'
  } else if (role === 'dentist') {
    if (String(appointment.dentistId) !== userId) {
      return res.status(403).json({ message: 'That appointment is not on your schedule.' })
    }
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return res.status(400).json({ message: 'That status is not valid.' })
      }
      appointment.status = body.status
    }
    if (body.visitNote !== undefined) {
      appointment.visitNote = String(body.visitNote).slice(0, 300)
    }
  } else {
    for (const key of adminFields) {
      if (body[key] !== undefined) appointment[key] = body[key]
    }
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) {
        return res.status(400).json({ message: 'That status is not valid.' })
      }
      appointment.status = body.status
    }
  }

  if (!isValidDate(appointment.date) || !isValidTime(appointment.time)) {
    return res.status(400).json({ message: 'Please choose a valid date and time.' })
  }

  const slotChanged = slotFields.some((key) => appointment.isModified(key))

  if (appointment.status !== 'Cancelled' && (slotChanged || wasCancelled)) {
    if (role !== 'admin' && slotChanged && isPast(appointment.date, appointment.time)) {
      return res.status(400).json({ message: 'That time has already passed.' })
    }
    const problem = await slotProblem({
      id: appointment.id,
      dentistId: appointment.dentistId,
      serviceId: appointment.serviceId,
      date: appointment.date,
      time: appointment.time,
    })
    if (problem) {
      return res.status(409).json({ message: problem })
    }
  }

  try {
    await appointment.save()
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: clashMessage })
    }
    throw err
  }

  await announce(appointment, appointment.status)
  res.json(appointment)
}))

router.delete('/:id', asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Only reception can delete appointments.' })
  }

  const appointment = await Appointment.findById(req.params.id)
  if (!appointment) {
    return res.status(404).json({ message: 'Appointment not found.' })
  }

  await appointment.deleteOne()
  await announce(appointment, 'removed')
  res.json({ message: 'Appointment deleted' })
}))

export default router