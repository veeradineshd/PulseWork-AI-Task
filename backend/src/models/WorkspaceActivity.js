import mongoose from 'mongoose'

const workspaceActivitySchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  actorName: { type: String, required: true, trim: true, maxlength: 80 },
  action: { type: String, enum: ['created', 'updated', 'deleted'], required: true },
  taskTitle: { type: String, required: true, trim: true, maxlength: 60 },
  project: { type: String, required: true },
}, { timestamps: true, strict: 'throw' })

export default mongoose.model('WorkspaceActivity', workspaceActivitySchema)
