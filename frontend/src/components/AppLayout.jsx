// AppLayout.jsx
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { useAuth } from '../context/AuthContext';

export function AppLayout() {
  const { role } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <div className="app-shell">
      <Sidebar role={role} open={open} onNavigate={() => setOpen(false)} />
      <div className="app-main">
        <Topbar onMenuClick={() => setOpen(v => !v)} />
        <main className="app-content fade-in"><Outlet /></main>
      </div>
    </div>
  );
}

// RouteGuards.jsx
import { Navigate } from 'react-router-dom';
import { useAuth as _useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { session, loading } = _useAuth();
  if (loading) return <Loader />;
  return session ? children : <Navigate to="/login" replace />;
}
export function RequireRole({ roles, children }) {
  const { role, loading } = _useAuth();
  if (loading) return <Loader />;
  if (!roles.includes(role)) return (
    <div className="app-card" style={{ maxWidth: 420, margin: '60px auto', textAlign: 'center' }}>
      <i className="bi bi-shield-lock" style={{ fontSize: 28, color: 'var(--red2)' }} />
      <h5 className="mt-3">Access restricted</h5>
      <p className="muted mb-0">Your role doesn't have permission to view this page.</p>
    </div>
  );
  return children;
}
function Loader() {
  return <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
    <div className="skeleton" style={{ width: 160, height: 8, borderRadius: 4 }} />
  </div>;
}
