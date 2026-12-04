import express from 'express'
import mongoose from 'mongoose'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import Task from '../models/Task.js'
import WorkspaceActivity from '../models/WorkspaceActivity.js'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { requireAuth } from '../middleware/auth.js'
import { validate } from '../middleware/validate.js'
import { createTaskSchema, updateTaskSchema } from '../schemas/taskSchemas.js'
import { publishWorkspaceActivity } from '../realtime.js'

const router = express.Router()
router.use(requireAuth)
const uploadAttachment = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10 },
  fileFilter(_request, file, callback) {
    if (!file.mimetype.startsWith('image/')) {
      const error = new Error('Attachment must be an image.')
      error.status = 400
      callback(error)
      return
    }
    callback(null, true)
  },
}).single('attachment')

function parseAttachment(request, response, next) {
  uploadAttachment(request, response, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE') error.status = 413
    else if (error instanceof multer.MulterError) error.status = 400
    next(error)
  })
}

async function uploadToCloudinary(file) {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    const error = new Error('Cloudinary is not configured.')
    error.status = 503
    throw error
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  })

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload_stream(
      { folder: 'pulseworks/tasks', resource_type: 'image' },
      (error, result) => {
        if (error) {
          reject(error)
          return
        }
        if (!result?.secure_url?.startsWith('https://res.cloudinary.com/')) {
          reject(new Error('Cloudinary did not return a secure image URL.'))
          return
        }
        resolve(result.secure_url)
      },
    ).end(file.buffer)
  })
}

function requireValidId(request, _response, next) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    const error = new Error('Task ID is invalid.')
    error.status = 400
    next(error)
    return
  }
  next()
}

async function recordTaskActivity(user, action, task) {
  const activity = await WorkspaceActivity.create({
    actor: user._id,
    actorName: user.fullName,
    action,
    taskTitle: task.title,
    project: task.project,
  })
  publishWorkspaceActivity(activity)
}

router.route('/')
  .get(asyncHandler(async (_request, response) => {
    const tasks = await Task.find().sort({ createdAt: -1 })
    response.json({ data: tasks })
  }))
  .post(parseAttachment, validate(createTaskSchema), asyncHandler(async (request, response) => {
    const attachmentUrl = request.file ? await uploadToCloudinary(request.file) : undefined
    const task = await Task.create({
      ...request.validatedBody,
      ...(attachmentUrl ? { attachmentUrl } : {}),
    })
    await recordTaskActivity(request.user, 'created', task)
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
    await recordTaskActivity(request.user, 'updated', task)
    response.json({ data: task })
  }))
  .delete(asyncHandler(async (request, response) => {
    const task = await Task.findByIdAndDelete(request.params.id)
    if (!task) {
      const error = new Error('Task not found.')
      error.status = 404
      throw error
    }
    await recordTaskActivity(request.user, 'deleted', task)
    response.status(204).end()
  }))

export default router
