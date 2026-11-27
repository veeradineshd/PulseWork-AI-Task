import { useEffect, useState } from 'react'
import { Activity, AlertCircle, BarChart3, CheckCircle2, LoaderCircle, RefreshCw } from 'lucide-react'
import { fetchPublicActivity } from '../utils/publicActivity.js'

function AnalyticsPage({ taskCount, completedTasks, inProgressTasks }) {
  const [activityItems, setActivityItems] = useState([])
  const [activityStatus, setActivityStatus] = useState('loading')
  const [activityError, setActivityError] = useState('')
  const [refreshCount, setRefreshCount] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let didTimeOut = false
    const timeoutId = window.setTimeout(() => {
      didTimeOut = true
      controller.abort()
    }, 8000)

    async function loadActivity() {
      try {
        const items = await fetchPublicActivity(controller.signal)
        setActivityItems(items)
        setActivityStatus('loaded')
      } catch (error) {
        if (controller.signal.aborted && !didTimeOut) return
        setActivityError(didTimeOut
          ? 'The public activity request timed out. Please try again.'
          : error.message)
        setActivityStatus('error')
      } finally {
        window.clearTimeout(timeoutId)
      }
    }

    loadActivity()

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [refreshCount])

  function refreshActivity() {
    setActivityStatus('loading')
    setActivityError('')
    setRefreshCount((count) => count + 1)
  }

  return (
    <section className="page-content">
      <div className="welcome-row">
        <div>
          <h1>Analytics</h1>
          <p className="welcome-subtitle">A quick look at work across your workspace.</p>
        </div>
      </div>
      <div className="analytics-grid">
        <article className="analytics-card">
          <span className="analytics-icon"><Activity size={19} /></span>
          <p>Total tasks</p>
          <strong>{taskCount}</strong>
        </article>
        <article className="analytics-card">
          <span className="analytics-icon analytics-icon-green"><CheckCircle2 size={19} /></span>
          <p>Completed</p>
          <strong>{completedTasks}</strong>
        </article>
        <article className="analytics-card">
          <span className="analytics-icon analytics-icon-blue"><BarChart3 size={19} /></span>
          <p>In progress</p>
          <strong>{inProgressTasks}</strong>
        </article>
      </div>
      <section className="tasks-section activity-section">
        <div className="section-heading activity-heading">
          <div>
            <h2>Public sample activity</h2>
            <p>Example items from JSONPlaceholder; this demo sends no account data.</p>
          </div>
          <button
            className="button activity-refresh"
            onClick={refreshActivity}
            disabled={activityStatus === 'loading'}
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
        {activityStatus === 'loading' && (
          <p className="activity-message" role="status"><LoaderCircle size={18} className="spin-icon" /> Loading sample activity…</p>
        )}
        {activityStatus === 'error' && (
          <p className="activity-message activity-error" role="alert"><AlertCircle size={18} /> {activityError}</p>
        )}
        {activityStatus === 'loaded' && (
          <ul className="activity-list">
            {activityItems.map((item) => (
              <li key={item.id}>
                {item.completed
                  ? <CheckCircle2 size={17} className="activity-complete" />
                  : <Activity size={17} className="activity-pending" />}
                <span>{item.title}</span>
                <small>{item.completed ? 'Completed' : 'Open'}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  )
}

export default AnalyticsPage
