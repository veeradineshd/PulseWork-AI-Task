import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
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

function App() {
  const [tasks, setTasks] = useState(initialTasks)
  const [activeFilter, setActiveFilter] = useState('All tasks')
  const [search, setSearch] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)

  const visibleTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchesFilter = activeFilter === 'All tasks' || task.status === activeFilter
      const matchesSearch = !normalizedSearch || `${task.title} ${task.project} ${task.description}`.toLowerCase().includes(normalizedSearch)
      return matchesFilter && matchesSearch
    })
  }, [activeFilter, search, tasks])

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
        onSearch={setSearch}
      />
      <div className="workspace-layout">
        <aside className="vertical-navbar">
          <p className="vertical-navbar-heading">TASKS</p>
          <nav aria-label="Task status filters">
            {filters.map((filter) => (
              <button
                key={filter}
                type="button"
                className={`vertical-navbar-link${activeFilter === filter ? ' vertical-navbar-active' : ''}`}
                onClick={() => setActiveFilter(filter)}
                aria-pressed={activeFilter === filter}
              >
                {filter}
              </button>
            ))}
          </nav>
        </aside>
        <main className="main-content">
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
                <div>
                  <h2>{activeFilter} ({visibleTasks.length})</h2>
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
        </main>
      </div>
      {isFormOpen && <TaskForm onClose={() => setIsFormOpen(false)} onCreateTask={createTask} />}
    </div>
  )
}

export default App
