import { useMemo, useState } from 'react'
import { ArrowDownUp, ArrowRight, Plus, SlidersHorizontal } from 'lucide-react'
import Navbar from './components/Navbar.jsx'
import Sidebar from './components/Sidebar.jsx'
import SystemBanner from './components/SystemBanner.jsx'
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

function App() {
  const [tasks, setTasks] = useState(initialTasks)
  const [activeFilter, setActiveFilter] = useState('All tasks')
  const [activeNav, setActiveNav] = useState('Overview')
  const [search, setSearch] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [today] = useState(() => new Date())

  const visibleTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchesFilter = activeFilter === 'All tasks' || task.status === activeFilter
      const matchesSearch = !normalizedSearch || `${task.title} ${task.project} ${task.description}`.toLowerCase().includes(normalizedSearch)
      return matchesFilter && matchesSearch
    })
  }, [activeFilter, search, tasks])

  const taskCounts = useMemo(() => ({
    total: tasks.length,
    inProgress: tasks.filter((task) => task.status === 'In progress').length,
    completed: tasks.filter((task) => task.status === 'Completed').length,
    todo: tasks.filter((task) => task.status === 'To do').length,
  }), [tasks])

  function createTask(taskDetails) {
    setTasks((currentTasks) => [
      {
        ...taskDetails,
        id: `task-${Date.now()}`,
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
      <Navbar
        onMenuClick={() => setIsSidebarOpen((isOpen) => !isOpen)}
        onSearch={setSearch}
        onCreateClick={() => setIsFormOpen(true)}
      />
      <div className="app-body">
        <Sidebar
          activeNav={activeNav}
          isOpen={isSidebarOpen}
          onNavigate={(destination) => {
            setActiveNav(destination)
            setIsSidebarOpen(false)
          }}
        />
        {isSidebarOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setIsSidebarOpen(false)} />}
        <main className="main-content">
          <SystemBanner
            status={import.meta.env.VITE_SYSTEM_STATUS || 'operational'}
            message={import.meta.env.VITE_SYSTEM_MESSAGE || 'All systems are running smoothly. Your workspace is up to date.'}
          />
          <section className="page-content">
            <div className="welcome-row">
              <div>
                <p className="eyebrow">{today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                <h1>{activeNav === 'Overview' ? 'Good morning, Alex' : activeNav}</h1>
                <p className="welcome-subtitle">Here&apos;s what&apos;s happening with your projects today.</p>
              </div>
              <button className="button button-primary create-button" onClick={() => setIsFormOpen(true)}>
                <Plus size={18} strokeWidth={2.5} />
                <span>New task</span>
              </button>
            </div>

            <section className="stats-grid" aria-label="Task summary">
              <article className="stat-card">
                <span className="stat-icon stat-icon-purple"><SlidersHorizontal size={18} /></span>
                <span className="stat-label">Total tasks</span>
                <strong>{taskCounts.total}</strong>
                <span className="stat-footnote"><span className="trend-positive">+12%</span> vs last month</span>
              </article>
              <article className="stat-card">
                <span className="stat-icon stat-icon-blue"><ArrowDownUp size={18} /></span>
                <span className="stat-label">In progress</span>
                <strong>{taskCounts.inProgress}</strong>
                <span className="stat-footnote">{taskCounts.todo} waiting to start</span>
              </article>
              <article className="stat-card">
                <span className="stat-icon stat-icon-green"><ArrowRight size={18} /></span>
                <span className="stat-label">Completed</span>
                <strong>{taskCounts.completed}</strong>
                <span className="stat-footnote">Great work this week</span>
              </article>
              <article className="stat-card stat-card-progress">
                <div className="stat-progress-heading">
                  <span className="stat-label">Weekly progress</span>
                  <strong>68%</strong>
                </div>
                <div className="progress-track"><span /></div>
                <span className="stat-footnote">34 of 50 tasks completed</span>
                <span className="progress-caption">Keep the momentum going!</span>
              </article>
            </section>

            <section className="tasks-section">
              <div className="section-heading">
                <div>
                  <h2>My tasks <span className="heading-count">{taskCounts.total}</span></h2>
                  <p>Your tasks across all projects</p>
                </div>
                <button className="text-button view-all-button" onClick={() => setActiveFilter('All tasks')}>
                  View all <ArrowRight size={16} />
                </button>
              </div>
              <div className="task-toolbar">
                <div className="task-filters" role="tablist" aria-label="Filter tasks">
                  {filters.map((filter) => (
                    <button
                      key={filter}
                      className={`filter-button${activeFilter === filter ? ' is-active' : ''}`}
                      onClick={() => setActiveFilter(filter)}
                      role="tab"
                      aria-selected={activeFilter === filter}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
                <button className="button button-outline filter-control" onClick={() => setSearch('')}>
                  <SlidersHorizontal size={16} />
                  <span>Clear search</span>
                </button>
              </div>
              <div className="task-list">
                {visibleTasks.length > 0 ? visibleTasks.map((task) => (
                  <TaskCard key={task.id} task={task} onToggleStatus={toggleTaskStatus} />
                )) : (
                  <div className="empty-state">
                    <div className="empty-state-icon"><SlidersHorizontal size={22} /></div>
                    <h3>No tasks found</h3>
                    <p>Try a different search or create a new task to get started.</p>
                    <button className="button button-primary" onClick={() => setIsFormOpen(true)}>
                      <Plus size={17} /> Create a task
                    </button>
                  </div>
                )}
              </div>
            </section>
          </section>
        </main>
      </div>
      {isFormOpen && <TaskForm onClose={() => setIsFormOpen(false)} onCreateTask={createTask} />}
    </div>
  )
}

export default App
