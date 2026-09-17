import { NavLink } from 'react-router-dom';
import logo from '../assets/racco-logo.png';

const NAV = [
  { to: '/dashboard',       icon: 'bi-grid-1x2-fill',          label: 'Dashboard' },
  { to: '/members',         icon: 'bi-people-fill',             label: 'Members' },
  { to: '/id-cards',        icon: 'bi-credit-card-2-front-fill',label: 'Member ID Cards' },
  { to: '/attendance',      icon: 'bi-clipboard2-check-fill',   label: 'Attendance' },
  { to: '/meetings/bod',    icon: 'bi-briefcase-fill',          label: 'BOD Meetings' },
  { to: '/meetings/general',icon: 'bi-megaphone-fill',          label: 'General Meetings' },
  { to: '/projects',        icon: 'bi-kanban-fill',             label: 'Projects' },
  { to: '/reports',         icon: 'bi-bar-chart-fill',          label: 'Reports' },
  { to: '/profile',         icon: 'bi-person-circle',           label: 'My Profile' },
];

export default function Sidebar({ role, open, onNavigate }) {
  return (
    <aside className={`app-sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-brand">
        <img src={logo} className="sidebar-logo" alt="RACCO" />
        <div className="sidebar-sub">Attendance Management Portal</div>
      </div>

      <div className="nav-section-label">Main</div>
      {NAV.map(({ to, icon, label }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`}
        >
          <i className={`bi ${icon}`} />{label}
        </NavLink>
      ))}

      {role === 'admin' && (
        <>
          <div className="nav-section-label">Administration</div>
          <NavLink to="/settings" onClick={onNavigate} className={({ isActive }) => `nav-link-custom ${isActive ? 'active' : ''}`}>
            <i className="bi bi-gear-fill" />Settings
          </NavLink>
        </>
      )}

      <div className="nav-section-label">District 3220</div>
      <a
        className="nav-link-custom rmis"
        href="https://rmis.rotaract3220.org/login?callbackUrl=%2Fcalendar"
        target="_blank"
        rel="noreferrer"
        onClick={onNavigate}
      >
        <i className="bi bi-compass-fill" />
        RMIS Portal
        <i className="bi bi-arrow-up-right-square" style={{ marginLeft: 'auto', fontSize: 11 }} />
      </a>

      <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid var(--border)' }}>
        <div style={{ fontSize: 10, color: 'var(--muted)', textAlign: 'center', letterSpacing: '.04em' }}>
          RACCO · District 3220
        </div>
      </div>
    </aside>
  );
}
