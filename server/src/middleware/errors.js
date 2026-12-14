export function notFound(req, res) {
  res.status(404).json({ message: 'That route does not exist' })
}

export function errorHandler(err, req, res, _next) {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((item) => item.message).join(', ')
    return res.status(400).json({ message })
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'One of the values or ids is not valid' })
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That record already exists' })
  }
  console.error(err)
  res.status(500).json({ message: 'Something went wrong on our side' })
}