import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/useApp';
import './Navbar.css';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/upload', label: 'Practice' },
  { to: '/ai-interview', label: 'AI Interview' },
  { to: '/group-discussion', label: 'Group Discussion' },
  { to: '/dashboard', label: 'Dashboard' },
];

export default function Navbar() {
  const { user, logout } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    setMobileOpen(false);
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-brand">
          <span className="brand-icon">IC</span>
          <span className="brand-name">InterviewCoach</span>
          <span className="badge badge-blue brand-badge">AI</span>
        </Link>

        <div className="navbar-links navbar-links-desktop">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`navbar-link ${location.pathname === link.to ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="navbar-actions navbar-actions-desktop">
          {user ? (
            <div className="flex items-center gap-12">
              <div className="user-avatar" data-tooltip={user.email || user.name}>
                {(user.name || user.email || 'U')[0].toUpperCase()}
              </div>
              {user.isGuest && <span className="badge badge-yellow">Guest</span>}
              <button className="btn btn-ghost btn-sm" onClick={handleLogout} type="button">
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-8">
              <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
              <Link to="/login" className="btn btn-primary btn-sm">Get started</Link>
            </div>
          )}
        </div>

        <button
          className="navbar-menu-btn"
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-panel"
          onClick={() => setMobileOpen((current) => !current)}
        >
          {mobileOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      <div id="mobile-nav-panel" className={`navbar-panel ${mobileOpen ? 'open' : ''}`}>
        <div className="container navbar-panel-inner">
          <div className="navbar-links navbar-links-mobile">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`navbar-link ${location.pathname === link.to ? 'active' : ''}`}
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="navbar-panel-actions">
            {user ? (
              <>
                <div className="navbar-mobile-user">
                  <div className="user-avatar" data-tooltip={user.email || user.name}>
                    {(user.name || user.email || 'U')[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="navbar-user-name">{user.name || 'User'}</p>
                    <p className="navbar-user-email">{user.email || (user.isGuest ? 'Guest session' : '')}</p>
                  </div>
                </div>
                <button className="btn btn-outline" onClick={handleLogout} type="button">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline" onClick={() => setMobileOpen(false)}>Sign in</Link>
                <Link to="/login" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Get started</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
