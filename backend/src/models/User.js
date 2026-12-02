import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false, minlength: 8, maxlength: 128 },
  role: { type: String, enum: ['admin', 'member'], default: 'member', required: true },
}, {
  timestamps: true,
  strict: 'throw',
  toJSON: {
    transform(_document, result) {
      delete result.password
      return result
    },
  },
})

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 12)
  }
})

export default mongoose.model('User', userSchema)
