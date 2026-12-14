import dotenv from 'dotenv'

dotenv.config()

export const config = {
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/dental_studio',
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
}