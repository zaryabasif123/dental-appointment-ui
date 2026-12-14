const emailPattern = /^\S+@\S+\.\S+$/
const datePattern = /^\d{4}-\d{2}-\d{2}$/
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

export const isValidEmail = (value) => emailPattern.test(String(value))

export const isValidDate = (value) =>
  datePattern.test(String(value)) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime())

export const isValidTime = (value) => timePattern.test(String(value))

export const isPast = (date, time) => new Date(`${date}T${time}:00`) < new Date()