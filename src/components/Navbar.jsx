import { Bell, Command, Search } from 'lucide-react'

function Navbar({ onSearch, onLogout, user, unreadCount, onOpenNotifications }) {
  return (
    <header className="topbar">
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
      <div className="topbar-actions navbar-account">
        <button
          type="button"
          className="notification-button"
          aria-label={`Open live workspace${unreadCount ? `, ${unreadCount} unread updates` : ''}`}
          onClick={onOpenNotifications}
        >
          <Bell size={19} />
          {unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}
        </button>
        <span className="navbar-user">
          <span className="navbar-user-name">{user.fullName}</span>
          <span className="navbar-user-role">{user.role}</span>
        </span>
        <button type="button" className="button navbar-logout" onClick={onLogout}>Sign out</button>
      </div>
    </header>
  )
}

export default Navbar
