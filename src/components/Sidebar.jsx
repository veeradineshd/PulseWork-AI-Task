import {
  BarChart3,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Settings2,
  UsersRound,
} from 'lucide-react'

const primaryLinks = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'My tasks', icon: FolderKanban, count: '8' },
  { label: 'Projects', icon: BarChart3 },
  { label: 'Calendar', icon: CalendarDays },
]

const projects = [
  { label: 'Website Redesign', color: 'project-purple' },
  { label: 'Mobile App', color: 'project-blue' },
  { label: 'Growth Campaign', color: 'project-orange' },
]

function Sidebar({ activeNav, isOpen, onNavigate }) {
  return (
    <aside className={`sidebar${isOpen ? ' sidebar-open' : ''}`}>
      <div className="workspace-switcher">
        <span className="workspace-avatar">P</span>
        <span className="workspace-copy"><strong>PulseWorks</strong><small>Pro workspace</small></span>
        <ChevronDown size={15} />
      </div>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">
        {primaryLinks.map(({ label, icon: Icon, count }) => (
          <button key={label} className={`nav-link${activeNav === label ? ' nav-link-active' : ''}`} onClick={() => onNavigate(label)}>
            <Icon size={18} />
            <span>{label}</span>
            {count && <span className="nav-count">{count}</span>}
          </button>
        ))}
        <button className={`nav-link${activeNav === 'Team' ? ' nav-link-active' : ''}`} onClick={() => onNavigate('Team')}>
          <UsersRound size={18} /><span>Team</span>
        </button>
      </nav>

      <div className="sidebar-section-heading">
        <span className="sidebar-label">YOUR PROJECTS</span>
        <button className="sidebar-add" aria-label="Add project">+</button>
      </div>
      <nav className="sidebar-nav project-nav" aria-label="Projects">
        {projects.map(({ label, color }) => (
          <button key={label} className={`nav-link project-link${activeNav === label ? ' nav-link-active' : ''}`} onClick={() => onNavigate(label)}>
            <span className={`project-dot ${color}`} />
            <span>{label}</span>
          </button>
        ))}
        <button className={`nav-link project-link${activeNav === 'All projects' ? ' nav-link-active' : ''}`} onClick={() => onNavigate('All projects')}>
          <span className="project-dot project-empty" /><span>All projects</span>
        </button>
      </nav>

      <div className="sidebar-bottom">
        <div className="storage-card">
          <div className="storage-heading"><span>Workspace storage</span><strong>68%</strong></div>
          <div className="storage-track"><span /></div>
          <small>6.8 GB of 10 GB used</small>
          <button onClick={() => onNavigate('Upgrade plan')}>Upgrade plan <span>→</span></button>
        </div>
        <button className="nav-link" onClick={() => onNavigate('Help center')}><CircleHelp size={18} /><span>Help center</span></button>
        <button className="nav-link" onClick={() => onNavigate('Settings')}><Settings2 size={18} /><span>Settings</span></button>
        <div className="sidebar-user">
          <span className="avatar avatar-user">AM</span>
          <span className="sidebar-user-copy"><strong>Alex Morgan</strong><small>alex@pulseworks.io</small></span>
          <LifeBuoy size={17} />
        </div>
      </div>
    </aside>
  )
}

export default Sidebar
