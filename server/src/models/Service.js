import mongoose from 'mongoose'
import { cleanJson } from '../utils/cleanJson.js'

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    minutes: { type: Number, required: true, min: 10 },
    price: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
)

cleanJson(serviceSchema)

export const Service = mongoose.model('Service', serviceSchema)