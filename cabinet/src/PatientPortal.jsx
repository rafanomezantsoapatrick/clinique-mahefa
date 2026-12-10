import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Home, CalendarDays, Image, Sparkles, LogOut, Smile, Menu, X
} from 'lucide-react'
import PatientDashboard from './components/patient/PatientDashboard'
import PatientAppointments from './components/patient/PatientAppointments'
import PatientGallery from './components/patient/PatientGallery'
import PatientAssistant from './components/patient/PatientAssistant'
import './PatientPortal.css'

const API = import.meta.env.VITE_API_URL || '/api'

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Accueil', icon: Home },
  { id: 'appointments', label: 'Mes rendez-vous', icon: CalendarDays },
  { id: 'gallery', label: 'Galerie', icon: Image },
  { id: 'assistant', label: 'Assistant IA', icon: Sparkles }
]

export default function PatientPortal() {
  const [user, setUser] = useState(null)
  const [appointments, setAppointments] = useState([])
  const [view, setView] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const navigate = useNavigate()

  const loadAppointments = () => {
    fetch(`${API}/patient/appointments`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : []))
      .then(setAppointments)
      .catch(() => setAppointments([]))
  }

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ user }) => {
        if (user.role !== 'patient') {
          navigate('/patient/login')
          return
        }
        setUser(user)
        loadAppointments()
      })
      .catch(() => navigate('/patient/login'))
  }, [navigate])

  const logout = async () => {
    await fetch(`${API}/auth/logout`, { method: 'POST', credentials: 'include' })
    navigate('/patient/login')
  }

  const navigateTo = (id) => {
    setView(id)
    setSidebarOpen(false)
  }

  const initials = (user?.name || 'P')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')

  const currentNav = NAV_ITEMS.find((n) => n.id === view)

  if (!user) {
    return (
      <div className="patient-layout" style={{ display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center', color: '#71817b' }}>
          <div className="patient-spinner dark" style={{ margin: '0 auto 12px' }} />
          <p>Chargement de votre espace…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="patient-layout">
      {/* Sidebar */}
      <aside className={`patient-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="patient-sidebar-logo">
          <div className="patient-sidebar-logo-icon">
            <Smile size={20} />
          </div>
          <div className="patient-sidebar-logo-text">
            Clinique Mahefa
            <small>Espace patient</small>
          </div>
        </div>

        <nav className="patient-sidebar-nav">
          <p className="patient-sidebar-section">Navigation</p>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.id}
                className={`patient-sidebar-link ${view === item.id ? 'active' : ''}`}
                onClick={() => navigateTo(item.id)}
              >
                <Icon size={18} />
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="patient-sidebar-bottom">
          <div className="patient-sidebar-user">
            <div className="patient-sidebar-avatar">{initials}</div>
            <div className="patient-sidebar-user-info">
              <p className="patient-sidebar-user-name">{user.name || 'Patient'}</p>
              <p className="patient-sidebar-user-email">{user.email}</p>
            </div>
            <button className="patient-logout-icon" onClick={logout} title="Déconnexion" aria-label="Déconnexion">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Navbar */}
      <header className="patient-navbar">
        <div className="patient-navbar-left">
          <button className="patient-mobile-toggle" onClick={() => setSidebarOpen((o) => !o)} aria-label="Menu">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div>
            <p className="patient-navbar-breadcrumb">Espace patient /</p>
            <h1 className="patient-navbar-title">{currentNav?.label || 'Accueil'}</h1>
          </div>
        </div>
        <div className="patient-navbar-actions">
          <div className="patient-navbar-avatar">{initials}</div>
        </div>
      </header>

      {/* Contenu */}
      <main className="patient-content">
        <div className="patient-content-inner">
          {view === 'dashboard' && (
            <PatientDashboard
              user={user}
              appointments={appointments}
              onNavigate={navigateTo}
            />
          )}
          {view === 'appointments' && (
            <PatientAppointments
              appointments={appointments}
              onReload={loadAppointments}
            />
          )}
          {view === 'gallery' && <PatientGallery />}
          {view === 'assistant' && <PatientAssistant />}
        </div>
      </main>
    </div>
  )
}
