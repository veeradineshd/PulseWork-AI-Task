import { Bell, ChevronDown, Command, Menu, Plus, Search } from 'lucide-react'

function Navbar({ onMenuClick, onSearch, onCreateClick }) {
  return (
    <header className="topbar">
      <button className="mobile-menu-button icon-button" aria-label="Open navigation" onClick={onMenuClick}>
        <Menu size={20} />
      </button>
      <a className="brand" href="#" aria-label="PulseWorks home">
        <span className="brand-mark"><Command size={19} strokeWidth={2.5} /></span>
        <span>pulse<span className="brand-light">works</span></span>
        <span className="brand-ai">AI</span>
      </a>
      <label className="global-search">
        <Search size={17} />
        <input type="search" placeholder="Search anything..." onChange={(event) => onSearch(event.target.value)} />
        <kbd>⌘ K</kbd>
      </label>
      <div className="topbar-actions">
        <button className="button button-outline quick-create" onClick={onCreateClick}>
          <Plus size={16} /> Create
        </button>
        <button className="icon-button notification-button" aria-label="Notifications">
          <Bell size={19} />
          <span />
        </button>
        <button className="profile-button" aria-label="Open profile menu">
          <span className="avatar avatar-user">AM</span>
          <span className="profile-name">Alex Morgan</span>
          <ChevronDown size={15} />
        </button>
      </div>
    </header>
  )
}

export default Navbar
