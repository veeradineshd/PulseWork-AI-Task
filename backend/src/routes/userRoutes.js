import bcrypt from 'bcryptjs'
import express from 'express'
import mongoose from 'mongoose'
import User from '../models/User.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth, requireRole } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { createUserSchema, updateUserSchema } from '../schemas/userSchemas.js'

const router = express.Router()
router.use(requireAuth, requireRole('admin'))

function requireValidId(request, _response, next) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    const error = new Error('User ID is invalid.')
    error.status = 400
    next(error)
    return
  }
  next()
}

router.route('/')
  .get(asyncHandler(async (_request, response) => {
    const users = await User.find().sort({ createdAt: -1 })
    response.json({ data: users })
  }))
  .post(validate(createUserSchema), asyncHandler(async (request, response) => {
    const user = await User.create(request.validatedBody)
    response.status(201).json({ data: user })
  }))

router.route('/:id')
  .all(requireValidId)
  .get(asyncHandler(async (request, response) => {
    const user = await User.findById(request.params.id)
    if (!user) {
      const error = new Error('User not found.')
      error.status = 404
      throw error
    }
    response.json({ data: user })
  }))
  .patch(validate(updateUserSchema), asyncHandler(async (request, response) => {
    if (request.params.id === request.user.id && request.validatedBody.role === 'member') {
      const error = new Error('You cannot remove your own Admin role.')
      error.status = 400
      throw error
    }

    const updates = { ...request.validatedBody }
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 12)
    }

    const user = await User.findByIdAndUpdate(request.params.id, updates, {
      new: true,
      runValidators: true,
    })
    if (!user) {
      const error = new Error('User not found.')
      error.status = 404
      throw error
    }
    response.json({ data: user })
  }))
  .delete(asyncHandler(async (request, response) => {
    if (request.params.id === request.user.id) {
      const error = new Error('You cannot delete your own account.')
      error.status = 400
      throw error
    }

    const user = await User.findByIdAndDelete(request.params.id)
    if (!user) {
      const error = new Error('User not found.')
      error.status = 404
      throw error
    }
    response.status(204).end()
  }))

export default router
