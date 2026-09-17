import { useAuth } from '../context/AuthContext';
import { useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const today = new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

const TITLES = {
  '/dashboard':'Dashboard', '/members':'Members', '/id-cards':'Member ID Cards',
  '/attendance':'Attendance', '/meetings/bod':'BOD Meetings', '/meetings/general':'General Meetings',
  '/projects':'Projects', '/reports':'Reports', '/profile':'My Profile', '/settings':'Settings',
};

export default function Topbar({ onMenuClick }) {
  const { profile, logout } = useAuth();
  const location = useLocation();
  const parts = location.pathname.split('/').filter(Boolean);
  const path  = '/' + parts.slice(0, 2).join('/');
  const title = TITLES[path] || TITLES['/' + parts[0]] || 'RACCO Portal';

  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos]   = useState({ top: 0, right: 0 });
  const btnRef = useRef(null);

  function toggleMenu() {
    if (!menuOpen && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      setMenuPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
    }
    setMenuOpen(v => !v);
  }

  // Close on outside click, Escape, or route change
  useEffect(() => {
    if (!menuOpen) return;
    function onClick(e) {
      if (btnRef.current && !btnRef.current.contains(e.target) && !e.target.closest('.profile-menu-portal')) {
        setMenuOpen(false);
      }
    }
    function onKey(e) { if (e.key === 'Escape') setMenuOpen(false); }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  return (
    <header className="app-topbar">
      <div style={{ display:'flex', alignItems:'center', gap:12 }}>
        <button className="hamburger" onClick={onMenuClick} aria-label="Menu">
          <i className="bi bi-list" />
        </button>
        <div>
          <div className="page-title">{title}</div>
          <div className="page-date">{today}</div>
        </div>
      </div>

      <div className="topbar-right">
        <div className="btn-icon"><i className="bi bi-bell-fill" /></div>

        {/* Profile dropdown */}
        <button
          ref={btnRef}
          className="btn-ghost d-flex align-items-center gap-2"
          onClick={toggleMenu}
          aria-expanded={menuOpen}
        >
          <span className="avatar-circle sm">
            {(profile?.full_name || '?').slice(0,1).toUpperCase()}
          </span>
          <span className="d-none d-lg-inline" style={{ fontSize:13 }}>
            {profile?.full_name || profile?.username}
          </span>
          <i className="bi bi-chevron-down" style={{ fontSize:11 }} />
        </button>

        {menuOpen && createPortal(
          <ul
            className="dropdown-menu show profile-menu-portal"
            style={{
              position:'fixed', top:menuPos.top, right:menuPos.right,
              background:'var(--card)', border:'1px solid var(--border)',
              zIndex:99999, minWidth:180, margin:0,
            }}
          >
            <li>
              <span className="dropdown-item-text" style={{ color:'var(--muted)', fontSize:12.5 }}>
                Signed in as <strong className="text-capitalize" style={{ color:'var(--text)' }}>{profile?.role}</strong>
              </span>
            </li>
            <li><hr className="dropdown-divider" style={{ borderColor:'var(--border)', margin:'4px 0' }} /></li>
            <li>
              <button className="dropdown-item" style={{ color:'var(--text)', fontSize:13.5 }} onClick={logout}>
                <i className="bi bi-box-arrow-right me-2" />Sign out
              </button>
            </li>
          </ul>,
          document.body
        )}
      </div>
    </header>
  );
}