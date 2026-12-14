import mongoose from 'mongoose'
import { cleanJson } from '../utils/cleanJson.js'

export const STATUSES = ['Booked', 'Checked in', 'Completed', 'Missed', 'Cancelled']

const appointmentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dentistId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: 'Booked' },
    note: { type: String, default: '', maxlength: 200 },
    visitNote: { type: String, default: '', maxlength: 300 },
    slotKey: { type: String },
  },
  { timestamps: true }
)

appointmentSchema.index({ slotKey: 1 }, { unique: true, sparse: true })

appointmentSchema.pre('validate', async function () {
  this.slotKey = this.status === 'Cancelled'
    ? undefined
    : `${this.dentistId}|${this.date}|${this.time}`
})

cleanJson(appointmentSchema)

export const Appointment = mongoose.model('Appointment', appointmentSchema)