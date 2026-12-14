import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { User } from './models/User.js'
import { Service } from './models/Service.js'
import { Appointment } from './models/Appointment.js'

const dateFromNow = (days) => {
  const day = new Date()
  day.setDate(day.getDate() + days)
  if (days !== 0 && day.getDay() === 0) day.setDate(day.getDate() + Math.sign(days))
  return day.toLocaleDateString('en-CA')
}

const hash = (password) => bcrypt.hash(password, 10)

async function run() {
  await mongoose.connect(config.mongoUri)

  if ((await User.countDocuments()) > 0) {
    console.log('Database already has data, nothing was changed.')
    await mongoose.disconnect()
    return
  }

  const demoPassword = await hash('Demo12345')

  const [, ayesha, bilal, sara, usman] = await User.create([
    { role: 'admin', name: 'Reception Desk', email: 'appadmin@example.com', phone: '0300 0000001', passwordHash: await hash('appadmin2026') },
    { role: 'dentist', name: 'Dr. Ayesha Malik', email: 'dentist@demo.com', phone: '0300 0000002', specialty: 'General Dentistry', passwordHash: demoPassword },
    { role: 'dentist', name: 'Dr. Bilal Ahmed', email: 'bilal@demo.com', phone: '0300 0000003', specialty: 'Orthodontics', passwordHash: demoPassword },
    { role: 'patient', name: 'Sara Ali', email: 'patient@demo.com', phone: '0300 0000004', passwordHash: demoPassword },
    { role: 'patient', name: 'Usman Tariq', email: 'usman@demo.com', phone: '0300 0000005', passwordHash: demoPassword },
  ])

  const [checkup, scaling, filling] = await Service.create([
    { name: 'Check-up', minutes: 30, price: 2000, description: 'Routine examination and advice.' },
    { name: 'Scaling and Polishing', minutes: 30, price: 5000, description: 'Removes plaque, tartar and stains.' },
    { name: 'Tooth Filling', minutes: 60, price: 6000, description: 'Repairs a decayed or damaged tooth.' },
  ])

  await Appointment.create([
    { patientId: sara.id, dentistId: ayesha.id, serviceId: checkup.id, date: dateFromNow(-14), time: '10:00', status: 'Completed', visitNote: 'Review in six months.' },
    { patientId: usman.id, dentistId: ayesha.id, serviceId: scaling.id, date: dateFromNow(0), time: '09:30', status: 'Checked in' },
    { patientId: sara.id, dentistId: ayesha.id, serviceId: filling.id, date: dateFromNow(0), time: '16:00', status: 'Booked', note: 'Sensitive lower left tooth.' },
    { patientId: sara.id, dentistId: bilal.id, serviceId: scaling.id, date: dateFromNow(5), time: '14:00', status: 'Booked' },
  ])

  console.log('Seed finished.')
  console.log('Admin:   appadmin@example.com / appadmin2026')
  console.log('Dentist: dentist@demo.com / Demo12345')
  console.log('Patient: patient@demo.com / Demo12345')
  await mongoose.disconnect()
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})