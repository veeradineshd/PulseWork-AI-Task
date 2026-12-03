import { useState } from 'react'
import { CalendarDays, Check, Circle, LoaderCircle, MoreHorizontal, Sparkles } from 'lucide-react'

const priorityClasses = {
  High: 'priority-high',
  Medium: 'priority-medium',
  Low: 'priority-low',
}
const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

function formatDueDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function TaskCard({ task, onToggleStatus }) {
  const isComplete = task.status === 'Completed'
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [summary, setSummary] = useState('')
  const [summaryError, setSummaryError] = useState('')

  async function summarizeTask() {
    setIsSummarizing(true)
    setSummaryError('')

    try {
      const response = await fetch(`${apiUrl}/ai/summarize`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: task.title, description: task.description }),
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error?.message || 'Unable to summarize this task. Please try again.')
      }

      if (typeof result.data?.summary !== 'string' || !result.data.summary.trim()) {
        throw new Error('The summary service returned an invalid response.')
      }

      setSummary(result.data.summary.trim())
    } catch (error) {
      setSummaryError(error.message || 'Unable to summarize this task. Please try again.')
    } finally {
      setIsSummarizing(false)
    }
  }

  return (
    <article className={`task-card${isComplete ? ' task-card-completed' : ''}`}>
      <button
        className={`task-check${isComplete ? ' task-check-checked' : ''}`}
        aria-label={isComplete ? `Reopen ${task.title}` : `Mark ${task.title} complete`}
        onClick={() => onToggleStatus(task.id)}
      >
        {isComplete ? <Check size={14} strokeWidth={2.8} /> : <Circle size={19} />}
      </button>
      <div className="task-main">
        <div className="task-title-row">
          <h3>{task.title}</h3>
          <button
            type="button"
            className="task-summarize-button"
            aria-label={`Summarize ${task.title} with AI`}
            title="Task details are sent to OpenAI when you request a summary."
            onClick={summarizeTask}
            disabled={isSummarizing}
          >
            {isSummarizing ? <LoaderCircle size={14} className="spin-icon" /> : <Sparkles size={14} />}
            <span>{isSummarizing ? 'Summarizing…' : summary ? 'Summarize again' : 'AI summary'}</span>
          </button>
          <button className="task-more icon-button" aria-label={`More options for ${task.title}`}><MoreHorizontal size={19} /></button>
        </div>
        <p className="task-description">{task.description}</p>
        {summary && <p className="task-ai-summary" aria-live="polite"><strong>AI summary:</strong> {summary}</p>}
        {summaryError && <p className="task-ai-error" role="alert">{summaryError}</p>}
        {task.attachmentUrl && (
          <a className="task-attachment" href={task.attachmentUrl} target="_blank" rel="noreferrer">
            <img src={task.attachmentUrl} alt={`${task.title} attachment`} />
          </a>
        )}
        <div className="task-meta">
          <span className={`project-pill ${task.color}`}><span />{task.project}</span>
          <span className={`priority-pill ${priorityClasses[task.priority]}`}><span />{task.priority}</span>
          <span className={`status-pill status-${task.status.toLowerCase().replace(' ', '-')}`}>{task.status}</span>
          <span className="task-date"><CalendarDays size={14} />{formatDueDate(task.dueDate)}</span>
        </div>
      </div>
      <div className="task-progress">
        <span>{task.subtasksDone}/{task.subtasksTotal}</span>
        <small>subtasks</small>
      </div>
      <div className="task-assignees" aria-label="Assigned team members">
        {task.assignees.map((initials, index) => <span key={`${task.id}-${initials}`} className={`avatar avatar-${index}`}>{initials}</span>)}
      </div>
    </article>
  )
}

export default TaskCard
