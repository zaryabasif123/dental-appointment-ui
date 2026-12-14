export function cleanJson(schema) {
  schema.set('toJSON', {
    versionKey: false,
    transform: (doc, ret) => {
      ret.id = String(ret._id)
      delete ret._id
      delete ret.passwordHash
      delete ret.slotKey
      return ret
    },
  })
}