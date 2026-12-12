import { useCallback, useEffect, useState } from 'react'
import { Activity, BarChart3, Check, MessageCircle, Plus, Settings } from 'lucide-react'
import AnalyticsPage from './components/AnalyticsPage.jsx'
import AuthPage from './components/AuthPage.jsx'
import Navbar from './components/Navbar.jsx'
import TaskCard from './components/TaskCard.jsx'
import TaskForm from './components/TaskForm.jsx'
import PdfChatWidget from './components/PdfChatWidget.jsx'
import WorkspaceLive from './components/WorkspaceLive.jsx'
import './App.css'

const filters = ['All tasks', 'In progress', 'To do', 'Completed']
const pages = [
  { id: 'tasks', label: 'Tasks', icon: Check },
  { id: 'live', label: 'Live workspace', icon: MessageCircle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]
const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [tasks, setTasks] = useState([])
  const [loadedTaskUserId, setLoadedTaskUserId] = useState(null)
  const [taskError, setTaskError] = useState('')
  const [activeFilter, setActiveFilter] = useState('All tasks')
  const [search, setSearch] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [page, setPage] = useState('tasks')
  const [unreadCount, setUnreadCount] = useState(0)
  const updateUnreadCount = useCallback((value) => setUnreadCount(value), [])

  useEffect(() => {
    let active = true
    fetch(`${apiUrl}/auth/me`, { credentials: 'include' })
      .then(async (response) => {
        if (response.status === 401) return null
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.error?.message || 'Unable to verify your session.')
        }
        return result.data.user
      })
      .then((authenticatedUser) => {
        if (active) setUser(authenticatedUser)
      })
      .catch((error) => {
        if (active) setAuthError(error.message || 'Unable to reach the authentication service.')
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!user) return undefined
    let active = true
    fetch(`${apiUrl}/tasks`, { credentials: 'include' })
      .then(async (response) => {
        const result = await response.json()
        if (!response.ok) {
          throw new Error(result.error?.message || 'Unable to load workspace tasks.')
        }
        return result.data.map((task) => ({
          ...task,
          id: task._id,
          subtasksDone: 0,
          subtasksTotal: 0,
          assignees: [],
        }))
      })
      .then((workspaceTasks) => {
        if (active) {
          setTasks(workspaceTasks)
          setTaskError('')
        }
      })
      .catch((error) => {
        if (active) setTaskError(error.message || 'Unable to load workspace tasks.')
      })
      .finally(() => {
        if (active) setLoadedTaskUserId(user.id || user._id)
      })
    return () => { active = false }
  }, [user])

  async function logout() {
    try {
      const response = await fetch(`${apiUrl}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
      if (!response.ok) {
        throw new Error('Unable to sign out. Please try again.')
      }
      setUser(null)
      setTasks([])
      setLoadedTaskUserId(null)
      setTaskError('')
      setUnreadCount(0)
      setAuthError('')
    } catch (error) {
      setAuthError(error.message || 'Unable to reach the authentication service.')
    }
  }

  if (authLoading) {
    return <main className="auth-loading" role="status">Checking your session…</main>
  }

  if (!user) {
    return <AuthPage initialError={authError} onAuthenticated={(authenticatedUser) => {
      setUser(authenticatedUser)
      setAuthError('')
    }} />
  }

  const normalizedSearch = search.trim().toLowerCase()
  const visibleTasks = tasks.filter((task) => {
    const matchesFilter = activeFilter === 'All tasks' || task.status === activeFilter
    const taskText = `${task.title} ${task.project} ${task.description}`.toLowerCase()
    const matchesSearch = taskText.includes(normalizedSearch)
    return matchesFilter && matchesSearch
  })

  const completedTasks = tasks.filter((task) => task.status === 'Completed').length
  const inProgressTasks = tasks.filter((task) => task.status === 'In progress').length

  async function createTask(taskDetails, attachment) {
    let body = JSON.stringify(taskDetails)
    const headers = { 'Content-Type': 'application/json' }
    if (attachment) {
      const formData = new FormData()
      Object.entries(taskDetails).forEach(([key, value]) => formData.append(key, value))
      formData.append('attachment', attachment)
      body = formData
      delete headers['Content-Type']
    }
    const response = await fetch(`${apiUrl}/tasks`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body,
    })
    const result = await response.json()
    if (!response.ok) {
      throw new Error(result.error?.message || 'Unable to create your task.')
    }
    setTasks((currentTasks) => [{
      ...result.data,
      id: result.data._id,
      subtasksDone: 0,
      subtasksTotal: 0,
      assignees: [],
    }, ...currentTasks])
    setTaskError('')
    setActiveFilter('All tasks')
    setIsFormOpen(false)
  }

  async function toggleTaskStatus(taskId) {
    const task = tasks.find((item) => item.id === taskId)
    if (!task) return
    setTaskError('')
    try {
      const response = await fetch(`${apiUrl}/tasks/${taskId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: task.status === 'Completed' ? 'In progress' : 'Completed' }),
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error?.message || 'Unable to update task status.')
      }
      setTasks((currentTasks) => currentTasks.map((item) => (
        item.id === taskId ? { ...item, ...result.data, id: result.data._id } : item
      )))
    } catch (error) {
      setTaskError(error.message || 'Unable to update task status.')
    }
  }

  const tasksLoading = Boolean(user) && loadedTaskUserId !== (user.id || user._id)

  return (
    <div className="app-shell">
      <Navbar
        onSearch={setSearch}
        onLogout={logout}
        user={user}
        unreadCount={unreadCount}
        onOpenNotifications={() => {
          setPage('live')
          setUnreadCount(0)
        }}
      />
      <div className="workspace-layout">
        <aside className="vertical-navbar">
          <p className="vertical-navbar-heading">WORKSPACE</p>
          <nav aria-label="Workspace pages">
            {pages.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                className={`vertical-navbar-link${page === id ? ' vertical-navbar-active' : ''}`}
                onClick={() => setPage(id)}
                aria-pressed={page === id}
              >
                <Icon size={17} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <main className="main-content">
          {page === 'tasks' && (
            <section className="page-content">
              <div className="welcome-row">
                <div>
                  <h1>My Tasks</h1>
                  <p className="welcome-subtitle">Add tasks and keep track of them.</p>
                </div>
                <button className="button button-primary create-button" onClick={() => setIsFormOpen(true)}>
                  <Plus size={18} strokeWidth={2.5} />
                  <span>New task</span>
                </button>
              </div>

              <section className="tasks-section">
                {taskError && <p className="task-load-error" role="alert">{taskError}</p>}
                <div className="section-heading">
                  <h2>{activeFilter} ({visibleTasks.length})</h2>
                </div>
                <div className="task-toolbar">
                  <div className="task-filters" aria-label="Filter tasks">
                    {filters.map((filter) => (
                      <button
                        key={filter}
                        type="button"
                        className={`filter-button${activeFilter === filter ? ' is-active' : ''}`}
                        onClick={() => setActiveFilter(filter)}
                        aria-pressed={activeFilter === filter}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="task-list">
                  {tasksLoading ? <p className="task-load-message" role="status">Loading workspace tasks…</p> : visibleTasks.length > 0 ? visibleTasks.map((task) => (
                    <TaskCard key={task.id} task={task} onToggleStatus={toggleTaskStatus} />
                  )) : (
                    <div className="empty-state">
                      <h3>No tasks found</h3>
                      <p>Try another filter or add a new task.</p>
                      <button className="button button-primary" onClick={() => setIsFormOpen(true)}>
                        <Plus size={17} /> Add task
                      </button>
                    </div>
                  )}
                </div>
              </section>
            </section>
          )}

          <WorkspaceLive
            user={user}
            isActive={page === 'live'}
            onUnreadCountChange={updateUnreadCount}
          />

          {page === 'analytics' && (
            <AnalyticsPage
              taskCount={tasks.length}
              completedTasks={completedTasks}
              inProgressTasks={inProgressTasks}
            />
          )}

          {page === 'settings' && (
            <section className="page-content">
              <div className="welcome-row">
                <div>
                  <h1>Settings</h1>
                  <p className="welcome-subtitle">Workspace and account information.</p>
                </div>
              </div>
              <section className="settings-section">
                <div className="settings-heading">
                  <span className="settings-icon"><Settings size={19} /></span>
                  <div><h2>Workspace</h2><p>Basic details for your team space.</p></div>
                </div>
                <dl className="settings-list">
                  <div><dt>Workspace name</dt><dd>PulseWorks</dd></div>
                  <div><dt>Plan</dt><dd>Pro workspace</dd></div>
                  <div><dt>Tasks in this session</dt><dd>{tasks.length}</dd></div>
                </dl>
              </section>
              <section className="settings-section">
                <div className="settings-heading">
                  <span className="settings-icon"><Activity size={19} /></span>
                  <div><h2>External data</h2><p>How the sample analytics feed works.</p></div>
                </div>
                <p className="settings-note">
                  Analytics loads public example tasks from JSONPlaceholder using a read-only request.
                  No sign-in details, task content, or API keys are sent to that service.
                </p>
              </section>
            </section>
          )}
        </main>
      </div>
      {isFormOpen && <TaskForm onClose={() => setIsFormOpen(false)} onCreateTask={createTask} />}
      <PdfChatWidget />
    </div>
  )
}

export default App
