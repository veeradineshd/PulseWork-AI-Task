import express from 'express'
import mongoose from 'mongoose'
import Task from '../models/Task.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validate } from '../middleware/validate.js'
import { createTaskSchema, updateTaskSchema } from '../schemas/taskSchemas.js'

const router = express.Router()

function requireValidId(request, _response, next) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    const error = new Error('Task ID is invalid.')
    error.status = 400
    next(error)
    return
  }
  next()
}

router.route('/')
  .get(asyncHandler(async (_request, response) => {
    const tasks = await Task.find().sort({ createdAt: -1 })
    response.json({ data: tasks })
  }))
  .post(validate(createTaskSchema), asyncHandler(async (request, response) => {
    const task = await Task.create(request.validatedBody)
    response.status(201).json({ data: task })
  }))

router.route('/:id')
  .all(requireValidId)
  .get(asyncHandler(async (request, response) => {
    const task = await Task.findById(request.params.id)
    if (!task) {
      const error = new Error('Task not found.')
      error.status = 404
      throw error
    }
    response.json({ data: task })
  }))
  .patch(validate(updateTaskSchema), asyncHandler(async (request, response) => {
    const task = await Task.findByIdAndUpdate(request.params.id, request.validatedBody, {
      new: true,
      runValidators: true,
    })
    if (!task) {
      const error = new Error('Task not found.')
      error.status = 404
      throw error
    }
    response.json({ data: task })
  }))
  .delete(asyncHandler(async (request, response) => {
    const task = await Task.findByIdAndDelete(request.params.id)
    if (!task) {
      const error = new Error('Task not found.')
      error.status = 404
      throw error
    }
    response.status(204).end()
  }))

export default router
