import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppLayout, ProtectedRoute, RequireRole } from './components/AppLayout';
import Splash from './components/Splash';

import Login       from './pages/Login';
import Dashboard   from './pages/Dashboard';
import Members     from './pages/Members';
import MemberProfile from './pages/MemberProfile';
import IDCards     from './pages/IDCards';
import { Attendance, Meetings, Projects, Reports, Profile, Settings } from './pages/Pages';

export default function App() {
  const [splashDone, setSplashDone] = useState(() => sessionStorage.getItem('racco_splash_shown') === 'true');

  function handleSplashDone() {
    sessionStorage.setItem('racco_splash_shown', 'true');
    setSplashDone(true);
  }

  return (
    <>
      {!splashDone && <Splash onDone={handleSplashDone} />}
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/dashboard"        element={<Dashboard />} />
              <Route path="/members"          element={<Members />} />
              <Route path="/members/:id"      element={<MemberProfile />} />
              <Route path="/id-cards"         element={<IDCards />} />
              <Route path="/attendance"       element={<Attendance />} />
              <Route path="/meetings/bod"     element={<Meetings type="BOD" />} />
              <Route path="/meetings/general" element={<Meetings type="General" />} />
              <Route path="/projects"         element={<Projects />} />
              <Route path="/reports"          element={<Reports />} />
              <Route path="/profile"          element={<Profile />} />
              <Route path="/settings"         element={<RequireRole roles={['admin']}><Settings /></RequireRole>} />
            </Route>
            <Route path="/"  element={<Navigate to="/dashboard" replace />} />
            <Route path="*"  element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </>
  );
}
