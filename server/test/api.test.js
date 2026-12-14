import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { app } from '../src/app.js'
import { User } from '../src/models/User.js'
import { Service } from '../src/models/Service.js'
import { Appointment } from '../src/models/Appointment.js'

const testDb = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/dental_studio_test'

const upcoming = (weekday) => {
  const day = new Date()
  day.setDate(day.getDate() + 1)
  while (day.getDay() !== weekday) day.setDate(day.getDate() + 1)
  return day.toLocaleDateString('en-CA')
}

const monday = upcoming(1)
const sunday = upcoming(0)
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toLocaleDateString('en-CA')
const withToken = (token) => ({ Authorization: `Bearer ${token}` })

let dentist
let checkup
let filling
let amyToken
let benToken
let adminToken
let dentistToken
let amyAppointmentId
let benAppointmentId

async function loginAs(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password })
  return res.body.token
}

function book(token, details) {
  return request(app).post('/api/appointments').set(withToken(token)).send(details)
}

before(async () => {
  await mongoose.connect(testDb)
  await Promise.all([User.deleteMany({}), Service.deleteMany({}), Appointment.deleteMany({})])
  await Appointment.init()

  const passwordHash = await bcrypt.hash('password123', 10)
  dentist = await User.create({ name: 'Dr Test', email: 'dr@test.com', passwordHash, role: 'dentist', specialty: 'General' })
  await User.create({ name: 'Admin', email: 'admin@test.com', passwordHash, role: 'admin' })
  checkup = await Service.create({ name: 'Check-up', minutes: 30, price: 2000 })
  filling = await Service.create({ name: 'Filling', minutes: 60, price: 6000 })

  adminToken = await loginAs('admin@test.com', 'password123')
  dentistToken = await loginAs('dr@test.com', 'password123')
})

after(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})

test('registers a patient and returns a token', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Amy', email: 'amy@example.com', password: 'password123' })
  assert.equal(res.status, 201)
  assert.equal(res.body.user.role, 'patient')
  assert.equal(res.body.user.passwordHash, undefined)
  amyToken = res.body.token
})

test('rejects a duplicate email', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Amy Again', email: 'amy@example.com', password: 'password123' })
  assert.equal(res.status, 409)
})

test('rejects a short password', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Short', email: 'short@example.com', password: '123' })
  assert.equal(res.status, 400)
})

test('rejects a wrong password at login', async () => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'amy@example.com', password: 'wrongpassword' })
  assert.equal(res.status, 401)
})

test('guests only receive the public services list', async () => {
  const res = await request(app).get('/api/bootstrap')
  assert.equal(res.status, 200)
  assert.equal(res.body.services.length, 2)
  assert.deepEqual(res.body.appointments, [])
  assert.deepEqual(res.body.users, [])
})

test('blocks booking without a token', async () => {
  const res = await request(app).post('/api/appointments').send({})
  assert.equal(res.status, 401)
})

test('books an appointment', async () => {
  const res = await book(amyToken, {
    dentistId: dentist.id, serviceId: checkup.id, date: monday, time: '10:00', note: 'First visit',
  })
  assert.equal(res.status, 201)
  assert.equal(res.body.status, 'Booked')
  amyAppointmentId = res.body.id
})

test('stops a second patient taking the same time', async () => {
  const signup = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Ben', email: 'ben@example.com', password: 'password123' })
  benToken = signup.body.token

  const res = await book(benToken, { dentistId: dentist.id, serviceId: checkup.id, date: monday, time: '10:00' })
  assert.equal(res.status, 409)
})

test('blocks a longer treatment that overlaps an existing visit', async () => {
  const res = await book(benToken, { dentistId: dentist.id, serviceId: filling.id, date: monday, time: '09:30' })
  assert.equal(res.status, 409)
})

test('blocks Sundays and past times', async () => {
  const closed = await book(benToken, { dentistId: dentist.id, serviceId: checkup.id, date: sunday, time: '10:00' })
  assert.equal(closed.status, 409)

  const past = await book(benToken, { dentistId: dentist.id, serviceId: checkup.id, date: yesterday, time: '10:00' })
  assert.equal(past.status, 400)
})

test('shows each patient only their own appointments but everyone the busy times', async () => {
  const amy = await request(app).get('/api/bootstrap').set(withToken(amyToken))
  const ben = await request(app).get('/api/bootstrap').set(withToken(benToken))
  assert.equal(amy.body.appointments.length, 1)
  assert.equal(ben.body.appointments.length, 0)
  assert.equal(ben.body.busy.length, 1)
})

test('stops one patient changing another patient appointment', async () => {
  const res = await request(app)
    .put(`/api/appointments/${amyAppointmentId}`)
    .set(withToken(benToken))
    .send({ status: 'Cancelled' })
  assert.equal(res.status, 403)
})

test('stops a patient marking their own visit as completed', async () => {
  const res = await request(app)
    .put(`/api/appointments/${amyAppointmentId}`)
    .set(withToken(amyToken))
    .send({ status: 'Completed' })
  assert.equal(res.status, 403)
})

test('lets a patient cancel, which frees the slot for someone else', async () => {
  const cancel = await request(app)
    .put(`/api/appointments/${amyAppointmentId}`)
    .set(withToken(amyToken))
    .send({ status: 'Cancelled' })
  assert.equal(cancel.status, 200)
  assert.equal(cancel.body.status, 'Cancelled')

  const rebook = await book(benToken, { dentistId: dentist.id, serviceId: checkup.id, date: monday, time: '10:00' })
  assert.equal(rebook.status, 201)
  benAppointmentId = rebook.body.id
})

test('lets the dentist check a patient in and add a visit note', async () => {
  const res = await request(app)
    .put(`/api/appointments/${benAppointmentId}`)
    .set(withToken(dentistToken))
    .send({ status: 'Checked in', visitNote: 'All good' })
  assert.equal(res.status, 200)
  assert.equal(res.body.status, 'Checked in')
  assert.equal(res.body.visitNote, 'All good')
})

test('stops a patient changing a visit that is no longer booked', async () => {
  const res = await request(app)
    .put(`/api/appointments/${benAppointmentId}`)
    .set(withToken(benToken))
    .send({ status: 'Cancelled' })
  assert.equal(res.status, 400)
})

test('only admins manage services', async () => {
  const denied = await request(app)
    .post('/api/services')
    .set(withToken(amyToken))
    .send({ name: 'Sneaky', minutes: 30, price: 1 })
  assert.equal(denied.status, 403)

  const created = await request(app)
    .post('/api/services')
    .set(withToken(adminToken))
    .send({ name: 'X-ray', minutes: 30, price: 3000 })
  assert.equal(created.status, 201)

  const removed = await request(app)
    .delete(`/api/services/${created.body.id}`)
    .set(withToken(adminToken))
  assert.equal(removed.status, 200)
})

test('refuses to delete a service that has appointments', async () => {
  const res = await request(app)
    .delete(`/api/services/${checkup.id}`)
    .set(withToken(adminToken))
  assert.equal(res.status, 409)
})

test('only admins create dentists', async () => {
  const details = { name: 'Dr New', email: 'new@test.com', specialty: 'Surgery', password: 'password123' }

  const denied = await request(app).post('/api/users').set(withToken(amyToken)).send(details)
  assert.equal(denied.status, 403)

  const created = await request(app).post('/api/users').set(withToken(adminToken)).send(details)
  assert.equal(created.status, 201)
  assert.equal(created.body.role, 'dentist')
})

test('only admins delete appointments', async () => {
  const denied = await request(app)
    .delete(`/api/appointments/${benAppointmentId}`)
    .set(withToken(benToken))
  assert.equal(denied.status, 403)

  const removed = await request(app)
    .delete(`/api/appointments/${benAppointmentId}`)
    .set(withToken(adminToken))
  assert.equal(removed.status, 200)
})