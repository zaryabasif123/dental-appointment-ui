import { Appointment } from '../models/Appointment.js'
import { Service } from '../models/Service.js'
import { User } from '../models/User.js'

export const SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
]

const toMinutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

export async function slotProblem({ id, dentistId, serviceId, date, time }) {
  const dentist = await User.exists({ _id: dentistId, role: 'dentist' })
  if (!dentist) return 'That dentist does not exist.'

  const service = await Service.findById(serviceId)
  if (!service) return 'That service does not exist.'

  if (!SLOTS.includes(time)) return 'Please choose one of the clinic time slots.'
  if (new Date(`${date}T12:00:00`).getDay() === 0) return 'The clinic is closed on Sundays.'

  const start = toMinutes(time)
  const end = start + service.minutes
  if (end > toMinutes('17:00')) return 'The visit must fit between 09:00 and 17:00.'

  const filter = { dentistId, date, status: { $ne: 'Cancelled' } }
  if (id) filter._id = { $ne: id }
  const others = await Appointment.find(filter)

  const serviceIds = others.map((other) => other.serviceId)
  const services = await Service.find({ _id: { $in: serviceIds } })
  const lengths = new Map(services.map((item) => [String(item._id), item.minutes]))

  const clash = others.some((other) => {
    const otherStart = toMinutes(other.time)
    const otherEnd = otherStart + (lengths.get(String(other.serviceId)) ?? 30)
    return start < otherEnd && otherStart < end
  })

  return clash ? 'That dentist is already booked at this time.' : ''
}