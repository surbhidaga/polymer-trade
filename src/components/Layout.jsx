import { useState } from 'react'

const NAV = [
  { id: 'dashboard', label: 'Dashboard',    icon: '📊' },
  { id: 'rfq',       label: 'New RFQ',       icon: '📋' },
  { id: 'offers',    label: 'Offer Book',    icon: '📦' },
  { id: 'match',     label: 'Match & Quote', icon: '⚡' },
  { id: 'trades',    label: 'Trades',        icon: '✅' },
  { id: 'risk',      label: 'Risk Monitor',  icon: '🛡️' },
]

export default function Layout({ children, currentView, onNavigate }) {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  const pageTitle = NAV.find(n => n.id === currentView)?.label ?? 'Dashboard'

  return (
    <div className="app-container">
      {/* Desktop Sidebar */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">⚗️</span>
            {!collapsed && <span className="logo-text">PolyTrade <span>Nepal</span></span>}
          </div>
          <button className="sidebar-toggle" onClick={() => setCollapsed(c => !c)}>
            {collapsed ? '▶' : '◀'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(item => (
            <button
              key={item.id}
              className={`nav-item ${currentView === item.id ? 'active' : ''}`}
              onClick={() => { onNavigate(item.id); setMobileOpen(false) }}
            >
              <span className="nav-icon">{item.icon}</span>
              {!collapsed && <span className="nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>

        {!collapsed && (
          <div className="sidebar-footer">
            <div className="user-info">
              <div className="user-avatar">RK</div>
              <div>
                <div className="user-name">Rajesh K.</div>
                <div className="user-role">Trading Desk</div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 45 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="main-wrapper">
        <header className="top-header">
          <div className="header-left">
            <button className="mobile-menu-btn" onClick={() => setMobileOpen(o => !o)}>☰</button>
            <h1 className="page-title">{pageTitle}</h1>
          </div>
          <div className="header-right">
            <span className="live-badge">● LIVE</span>
            <span className="date-display">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
        </header>

        <main className="main-content">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav">
        {NAV.slice(0, 5).map(item => (
          <button
            key={item.id}
            className={`mobile-nav-item ${currentView === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <span>{item.icon}</span>
            <span>{item.label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}
