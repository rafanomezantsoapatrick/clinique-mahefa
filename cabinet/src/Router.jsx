import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import App from './App.jsx'
import Login from './Login.jsx'
import PatientLogin from './PatientLogin.jsx'
import PatientRegister from './PatientRegister.jsx'
import PatientPortal from './PatientPortal.jsx'

const API = import.meta.env.VITE_API_URL || '/api'

function AuthGate({ role, redirectTo, children }) {
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ user }) => {
        if (role && user.role !== role) setUser(null)
        else setUser(user)
      })
      .catch(() => setUser(null))
      .finally(() => setChecking(false))
  }, [role])

  if (checking) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#71817b' }}>Vérification…</div>
  }
  if (!user) return <Navigate to={redirectTo} replace />
  return children
}

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        {/* La racine redirige vers la page de login admin */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Login admin */}
        <Route path="/login" element={<Login onLogin={() => window.location.replace('/admin')} />} />

        {/* Dashboard admin (protégé) */}
        <Route path="/admin" element={
          <AuthGate role="admin" redirectTo="/login">
            <App />
          </AuthGate>
        } />

        {/* Routes patient */}
        <Route path="/patient/login" element={<PatientLogin />} />
        <Route path="/patient/register" element={<PatientRegister />} />
        <Route path="/patient" element={
          <AuthGate role="patient" redirectTo="/patient/login">
            <PatientPortal />
          </AuthGate>
        } />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
