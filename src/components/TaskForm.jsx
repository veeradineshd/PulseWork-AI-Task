import { useState } from 'react'
import { X } from 'lucide-react'
import { taskSchema } from '../schemas/taskSchema.js'
import { getLocalDateString } from '../utils/date.js'

function getDefaultDueDate() {
  const date = new Date()
  date.setDate(date.getDate() + 3)
  return getLocalDateString(date)
}

function TaskForm({ onClose, onCreateTask }) {
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const formValues = Object.fromEntries(formData.entries())
    const attachment = formValues.attachment
    delete formValues.attachment
    const result = taskSchema.safeParse(formValues)

    if (!result.success) {
      setErrors(result.error.flatten().fieldErrors)
      setFormError('Please fix the highlighted fields before creating your task.')
      return
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      await onCreateTask(result.data, attachment instanceof File && attachment.size > 0 ? attachment : null)
    } catch (error) {
      setFormError(error.message || 'Unable to create your task. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function clearFieldError(event) {
    const { name } = event.target
    setErrors((currentErrors) => ({ ...currentErrors, [name]: undefined }))
    setFormError('')
  }

  function validateAttachment(event) {
    const file = event.target.files[0]
    setErrors((currentErrors) => ({ ...currentErrors, attachment: undefined }))
    setFormError('')
    if (file && !file.type.startsWith('image/')) {
      setErrors((currentErrors) => ({ ...currentErrors, attachment: ['Choose an image file.'] }))
    } else if (file && file.size > 5 * 1024 * 1024) {
      setErrors((currentErrors) => ({ ...currentErrors, attachment: ['Image must be 5 MB or smaller.'] }))
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSubmitting) onClose()
    }}>
      <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-form-title">
        <div className="modal-heading">
          <div>
            <p className="eyebrow">MAKE IT HAPPEN</p>
            <h2 id="task-form-title">Create a new task</h2>
            <p>Give your team a clear next step.</p>
          </div>
          <button className="icon-button modal-close" aria-label="Close form" onClick={onClose} disabled={isSubmitting}><X size={20} /></button>
        </div>
        <form className="task-form" onSubmit={handleSubmit} noValidate>
          <label className="form-field">
            <span>Task name <span className="required-mark">*</span></span>
            <input name="title" placeholder="e.g. Plan product launch" maxLength="60" onChange={clearFieldError} autoFocus />
            <small className="field-hint">3–60 characters</small>
            {errors.title?.map((error) => <small className="field-error" key={error}>{error}</small>)}
          </label>
          <label className="form-field">
            <span>Description <span className="required-mark">*</span></span>
            <textarea name="description" rows="3" placeholder="What needs to be done?" maxLength="500" onChange={clearFieldError} />
            <small className="field-hint">10–500 characters</small>
            {errors.description?.map((error) => <small className="field-error" key={error}>{error}</small>)}
          </label>
          <div className="form-row">
            <label className="form-field">
              <span>Project <span className="required-mark">*</span></span>
              <select name="project" defaultValue="Website Redesign" onChange={clearFieldError}>
                <option>Website Redesign</option>
                <option>Mobile App</option>
                <option>Internal Tools</option>
                <option>Growth Campaign</option>
              </select>
              {errors.project?.map((error) => <small className="field-error" key={error}>{error}</small>)}
            </label>
            <label className="form-field">
              <span>Priority <span className="required-mark">*</span></span>
              <select name="priority" defaultValue="Medium" onChange={clearFieldError}>
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>
              {errors.priority?.map((error) => <small className="field-error" key={error}>{error}</small>)}
            </label>
          </div>
          <label className="form-field">
            <span>Due date <span className="required-mark">*</span></span>
            <input type="date" name="dueDate" min={getLocalDateString()} defaultValue={getDefaultDueDate()} onChange={clearFieldError} />
            {errors.dueDate?.map((error) => <small className="field-error" key={error}>{error}</small>)}
          </label>
          <label className="form-field">
            <span>Image attachment <span className="field-hint">(optional, max 5 MB)</span></span>
            <input type="file" name="attachment" accept="image/*" onChange={validateAttachment} />
            {errors.attachment?.map((error) => <small className="field-error" key={error}>{error}</small>)}
          </label>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="form-actions">
            <button type="button" className="button button-outline" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={isSubmitting || Boolean(errors.attachment)}>
              {isSubmitting ? 'Creating…' : 'Create task'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default TaskForm
