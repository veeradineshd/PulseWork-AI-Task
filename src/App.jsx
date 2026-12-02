import { useEffect, useState } from 'react'
import { Activity, BarChart3, Check, Plus, Settings } from 'lucide-react'
import AnalyticsPage from './components/AnalyticsPage.jsx'
import AuthPage from './components/AuthPage.jsx'
import Navbar from './components/Navbar.jsx'
import TaskCard from './components/TaskCard.jsx'
import TaskForm from './components/TaskForm.jsx'
import './App.css'

const initialTasks = [
  {
    id: 'task-1',
    title: 'Refresh landing page experience',
    description: 'Update the homepage layout with the latest brand direction and clearer product messaging.',
    project: 'Website Redesign',
    priority: 'High',
    status: 'In progress',
    dueDate: '2026-11-28',
    subtasksDone: 3,
    subtasksTotal: 5,
    assignees: ['AM', 'JD'],
    color: 'violet',
  },
  {
    id: 'task-2',
    title: 'Review onboarding flow',
    description: 'Walk through the new user journey and identify friction in the sign-up process.',
    project: 'Mobile App',
    priority: 'Medium',
    status: 'In progress',
    dueDate: '2026-11-29',
    subtasksDone: 2,
    subtasksTotal: 4,
    assignees: ['SK'],
    color: 'blue',
  },
  {
    id: 'task-3',
    title: 'Prepare November campaign assets',
    description: 'Finalize the social and email creative for the upcoming product launch.',
    project: 'Growth Campaign',
    priority: 'Low',
    status: 'To do',
    dueDate: '2026-12-02',
    subtasksDone: 1,
    subtasksTotal: 6,
    assignees: ['JD', 'SK'],
    color: 'orange',
  },
  {
    id: 'task-4',
    title: 'Ship analytics dashboard v2',
    description: 'Add saved views and finish the responsive pass for the analytics workspace.',
    project: 'Internal Tools',
    priority: 'High',
    status: 'Completed',
    dueDate: '2026-11-24',
    subtasksDone: 7,
    subtasksTotal: 7,
    assignees: ['AM'],
    color: 'green',
  },
]

const filters = ['All tasks', 'In progress', 'To do', 'Completed']
const pages = [
  { id: 'tasks', label: 'Tasks', icon: Check },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
]
const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authError, setAuthError] = useState('')
  const [tasks, setTasks] = useState(initialTasks)
  const [activeFilter, setActiveFilter] = useState('All tasks')
  const [search, setSearch] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [page, setPage] = useState('tasks')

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
    let taskId = `task-${Date.now()}`
    let attachmentUrl
    if (attachment) {
      const formData = new FormData()
      Object.entries(taskDetails).forEach(([key, value]) => formData.append(key, value))
      formData.append('attachment', attachment)

      const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3001/api').replace(/\/+$/, '')
      const response = await fetch(`${apiUrl}/tasks`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })
      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error?.message || 'Unable to upload the image. Please try again.')
      }
      if (!result.data?._id || !result.data?.attachmentUrl) {
        throw new Error('The task was created, but the server returned an invalid attachment response.')
      }
      taskId = result.data._id
      attachmentUrl = result.data.attachmentUrl
    }

    setTasks((currentTasks) => [
      {
        ...taskDetails,
        id: taskId,
        attachmentUrl,
        status: 'To do',
        subtasksDone: 0,
        subtasksTotal: 0,
        assignees: ['AM'],
        color: 'violet',
      },
      ...currentTasks,
    ])
    setActiveFilter('All tasks')
    setIsFormOpen(false)
  }

  function toggleTaskStatus(taskId) {
    setTasks((currentTasks) => currentTasks.map((task) => (
      task.id === taskId
        ? { ...task, status: task.status === 'Completed' ? 'In progress' : 'Completed' }
        : task
    )))
  }

  return (
    <div className="app-shell">
      <Navbar onSearch={setSearch} onLogout={logout} user={user} />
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
                  {visibleTasks.length > 0 ? visibleTasks.map((task) => (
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
    </div>
  )
}

export default App
