import { CalendarDays, Check, Circle, MoreHorizontal } from 'lucide-react'

const priorityClasses = {
  High: 'priority-high',
  Medium: 'priority-medium',
  Low: 'priority-low',
}

function formatDueDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function TaskCard({ task, onToggleStatus }) {
  const isComplete = task.status === 'Completed'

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
          <button className="task-more icon-button" aria-label={`More options for ${task.title}`}><MoreHorizontal size={19} /></button>
        </div>
        <p className="task-description">{task.description}</p>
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
