import { Command, Search } from 'lucide-react'

function Navbar({ onSearch }) {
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
      <div className="topbar-actions">
        <span className="navbar-avatar" aria-label="Alex Morgan">AM</span>
      </div>
    </header>
  )
}

export default Navbar
