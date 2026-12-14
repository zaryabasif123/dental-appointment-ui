import mongoose from 'mongoose'
import { cleanJson } from '../utils/cleanJson.js'

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    phone: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['patient', 'dentist', 'admin'], default: 'patient' },
    specialty: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
)

cleanJson(userSchema)

export const User = mongoose.model('User', userSchema)