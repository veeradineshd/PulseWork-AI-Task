import mongoose from 'mongoose'

const workspaceMessageSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String, required: true, trim: true, maxlength: 80 },
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
}, { timestamps: true, strict: 'throw' })

export default mongoose.model('WorkspaceMessage', workspaceMessageSchema)
