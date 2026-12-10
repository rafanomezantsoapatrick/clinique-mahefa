import { CalendarDays, Clock, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react'

function ToothIllustration() {
  return (
    <svg className="patient-hero-illustration" viewBox="0 0 120 120" fill="none">
      <defs>
        <linearGradient id="toothGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#dff0e7" />
          <stop offset="100%" stopColor="#b9daca" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="55" fill="#1c6b55" opacity="0.08" />
      <path
        d="M60 20c-12 0-22 8-22 22 0 8 3 15 3 22 0 10 4 18 8 18 3 0 4-3 5-8 1-4 2-8 6-8s5 4 6 8c1 5 2 8 5 8 4 0 8-8 8-18 0-7 3-14 3-22 0-14-10-22-22-22z"
        fill="url(#toothGrad)"
        stroke="#1c6b55"
        strokeWidth="2.5"
      />
      <ellipse cx="52" cy="42" rx="4" ry="6" fill="white" opacity="0.7" />
      <circle cx="78" cy="30" r="3" fill="#d28a67" opacity="0.6" />
      <circle cx="90" cy="45" r="2" fill="#d28a67" opacity="0.4" />
    </svg>
  )
}

export default function PatientDashboard({ user, appointments, onNavigate }) {
  const today = new Date()
  const upcoming = appointments
    .filter((a) => a.status !== 'cancelled' && new Date(a.date + 'T' + a.time) >= today)
    .sort((a, b) => new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time))
    .slice(0, 3)

  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length
  const pendingCount = appointments.filter((a) => a.status === 'pending').length

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr + 'T00:00:00')
      return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    } catch {
      return dateStr
    }
  }

  return (
    <>
      {/* Hero */}
      <section className="patient-hero">
        <div className="patient-hero-text">
          <p className="patient-hero-greeting">Bonjour</p>
          <h2 className="patient-hero-title">{user.name || 'Patient'} <span>✦</span></h2>
          <p className="patient-hero-subtitle">
            Bienvenue dans votre espace personnel. Gérez vos rendez-vous et posez vos questions à notre assistant.
          </p>
        </div>
        <ToothIllustration />
      </section>

      {/* Stats */}
      <section className="patient-stats">
        <div className="patient-stat-card mint">
          <div className="patient-stat-icon"><CalendarDays size={18} /></div>
          <p className="patient-stat-label">Rendez-vous</p>
          <p className="patient-stat-value">{appointments.length}</p>
          <p className="patient-stat-detail">Total à venir</p>
        </div>
        <div className="patient-stat-card peach">
          <div className="patient-stat-icon"><CheckCircle2 size={18} /></div>
          <p className="patient-stat-label">Confirmés</p>
          <p className="patient-stat-value">{confirmedCount}</p>
          <p className="patient-stat-detail">Prêts à venir</p>
        </div>
        <div className="patient-stat-card lavender">
          <div className="patient-stat-icon"><Clock size={18} /></div>
          <p className="patient-stat-label">En attente</p>
          <p className="patient-stat-value">{pendingCount}</p>
          <p className="patient-stat-detail">À valider</p>
        </div>
      </section>

      {/* Prochain RDV */}
      <section className="patient-section">
        <div className="patient-section-header">
          <h3 className="patient-section-title">
            <span className="patient-section-title-icon"><CalendarDays size={20} /></span>
            Prochains rendez-vous
          </h3>
          <button onClick={() => onNavigate('appointments')} className="patient-btn patient-btn-outline">
            Voir tout <ArrowRight size={14} />
          </button>
        </div>

        {upcoming.length === 0 ? (
          <div className="patient-empty">
            <p>Aucun rendez-vous à venir.</p>
            <button onClick={() => onNavigate('appointments')} className="patient-btn patient-btn-primary" style={{ marginTop: 12 }}>
              Prendre rendez-vous
            </button>
          </div>
        ) : (
          <ul className="patient-appointments-list">
            {upcoming.map((a) => {
              const d = new Date(a.date + 'T00:00:00')
              return (
                <li key={a.id} className="patient-appointment-item">
                  <div className="patient-appointment-date">
                    <span className="patient-appointment-day">{String(d.getDate()).padStart(2, '0')}</span>
                    <span className="patient-appointment-month">{d.toLocaleDateString('fr-FR', { month: 'short' })}</span>
                  </div>
                  <div className="patient-appointment-info">
                    <p className="patient-appointment-title">{a.type}</p>
                    <p className="patient-appointment-time">
                      <Clock size={13} /> {a.time} · {formatDate(a.date)}
                    </p>
                  </div>
                  <span className={`patient-status ${a.status}`}>
                    {a.status === 'pending' ? '⏳ En attente' : a.status === 'confirmed' ? '✓ Confirmé' : '✗ Annulé'}
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {/* CTA Assistant */}
      <section className="patient-section" style={{ background: 'linear-gradient(135deg, #1d4b3d, #12372f)', color: 'white', border: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(197, 231, 215, 0.15)', color: '#c5e7d7', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
            <Sparkles size={26} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: 0, fontSize: 18, fontFamily: 'Manrope, sans-serif' }}>Une question ?</h3>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: '#b7cdc4' }}>
              Notre assistant IA Clairon peut vous aider sur les soins, les rendez-vous, les urgences.
            </p>
          </div>
          <button onClick={() => onNavigate('assistant')} className="patient-btn" style={{ background: '#d6ecdf', color: '#194c3d' }}>
            Poser une question <ArrowRight size={14} />
          </button>
        </div>
      </section>
    </>
  )
}
