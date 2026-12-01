import mongoose from 'mongoose'

const taskSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 500 },
  project: {
    type: String,
    required: true,
    enum: ['Website Redesign', 'Mobile App', 'Internal Tools', 'Growth Campaign'],
  },
  priority: { type: String, required: true, enum: ['Low', 'Medium', 'High'] },
  status: { type: String, enum: ['To do', 'In progress', 'Completed'], default: 'To do' },
  dueDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  attachmentUrl: {
    type: String,
    validate: {
      validator: (value) => !value || /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+$/.test(value),
      message: 'Attachment URL must be a secure Cloudinary image URL.',
    },
  },
}, { timestamps: true, strict: 'throw' })

export default mongoose.model('Task', taskSchema)
