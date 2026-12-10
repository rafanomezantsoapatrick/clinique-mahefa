import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, FileText,
  LayoutDashboard, Menu, MessageCircle, Pencil, Plus, Search, Settings,
  Sparkles, Trash2, Users, X
} from 'lucide-react'

const API = import.meta.env.VITE_API_URL || '/api'
const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven']
const dateFormatter = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
})

function dateKey(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date, amount) {
  const result = new Date(date)
  result.setDate(result.getDate() + amount)
  return result
}

function getWeekDates(date, offset = 0) {
  const monday = new Date(date)
  monday.setHours(0, 0, 0, 0)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + offset * 7)
  return WEEKDAYS.map((day, index) => {
    const current = addDays(monday, index)
    return { day, date: current.getDate(), dateKey: dateKey(current) }
  })
}

function displayDate(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric'
  }).format(new Date(year, month - 1, day))
}

function getNextAppointmentSlot() {
  const date = new Date()
  date.setSeconds(0, 0)
  let minutes = Math.ceil((date.getHours() * 60 + date.getMinutes() + 1) / 30) * 30
  if (minutes >= 24 * 60) {
    date.setDate(date.getDate() + 1)
    minutes = 9 * 60
  }
  date.setHours(Math.floor(minutes / 60), minutes % 60)
  return {
    date: dateKey(date),
    time: `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }
}

async function readResponse(response) {
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error || `Erreur serveur (${response.status}).`)
  return data
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  })
  return readResponse(response)
}

function answerLabel(mode) {
  if (mode?.startsWith('ollama') || mode?.startsWith('groq')) return 'RÉPONSE GÉNÉRÉE PAR L’IA'
  if (mode === 'no-answer') return 'INFORMATION NON TROUVÉE'
  if (mode === 'conversational') return 'RÉPONSE CONVERSATIONNELLE'
  return 'RÉPONSE DOCUMENTAIRE (SECOURS)'
}

const defaultSettings = {
  clinicName: 'Clinique Mahefa',
  location: 'Antananarivo',
  practitioner: 'Dr. Olivier',
  room: 'Cabinet 2'
}

function readSettings() {
  try {
    return { ...defaultSettings, ...JSON.parse(localStorage.getItem('cabinet-settings') || '{}') }
  } catch {
    return defaultSettings
  }
}

export default function App() {
  const [user, setUser] = useState(null)
  const [view, setView] = useState('dashboard')
  const [appointments, setAppointments] = useState([])
  const [patients, setPatients] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [patientDialog, setPatientDialog] = useState(null)
  const [showDocumentDialog, setShowDocumentDialog] = useState(false)
  const [documents, setDocuments] = useState([])
  const [query, setQuery] = useState('')
  const [aiOpen, setAiOpen] = useState(true)
  const [assistantPrompt, setAssistantPrompt] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [settings, setSettings] = useState(readSettings)
  const [notice, setNotice] = useState('')
  const [weekOffset, setWeekOffset] = useState(0)
  const [appointmentFilter, setAppointmentFilter] = useState('all')
  const todayDate = dateKey(new Date())
  const weekDates = useMemo(() => getWeekDates(new Date(), weekOffset), [weekOffset])

  useEffect(() => {
    fetch(`${API}/auth/me`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ user }) => setUser(user))
      .catch(() => setUser(null))
  }, [])

  const logout = async () => {
    await fetch(`${API}/auth/logout`, { method: 'POST', credentials: 'include' })
    window.location.replace('/login')
  }

  useEffect(() => {
    if (!user) return
    let active = true
    Promise.all([
      fetch(`${API}/appointments`, { credentials: 'include' }).then(readResponse),
      fetch(`${API}/patients`, { credentials: 'include' }).then(readResponse),
      fetch(`${API}/documents`, { credentials: 'include' }).then(readResponse)
    ]).then(([items, people, clinicDocuments]) => {
      if (!active) return
      if (!Array.isArray(items) || !Array.isArray(people) || !Array.isArray(clinicDocuments)) {
        throw new Error('Le serveur a renvoyé des données invalides.')
      }
      setAppointments(items)
      setPatients(people)
      setDocuments(clinicDocuments)
      setLoadError('')
    }).catch((error) => {
      if (active) setLoadError(error.message || 'Impossible de charger les données de la clinique.')
    })
    return () => { active = false }
  }, [user])

  const todayAppointments = appointments.filter(
    (item) => item.date === todayDate && item.status !== 'cancelled'
  )

  const filteredPatients = patients.filter((patient) =>
    [patient.name, patient.phone, patient.email].some((value) =>
      String(value ?? '').toLowerCase().includes(query.toLowerCase())
    )
  )

  const filteredAppointments = appointments.filter((item) => {
    if (appointmentFilter === 'pending') return item.status === 'pending'
    if (appointmentFilter === 'week') {
      return item.date >= weekDates[0].dateKey && item.date <= weekDates[4].dateKey
    }
    return true
  })
  const viewLabels = {
    dashboard: 'Vue d’ensemble',
    appointments: 'Rendez-vous',
    patients: 'Patients',
    documents: 'Documents',
    settings: 'Paramètres'
  }

  const createPatient = async (patient) => {
    const saved = await apiRequest('/patients', { method: 'POST', body: JSON.stringify(patient) })
    setPatients((current) => [...current, saved])
    setPatientDialog(null)
    setNotice('Le patient a été ajouté.')
  }

  const updatePatient = async (patientId, updates) => {
    const saved = await apiRequest(`/patients/${patientId}`, { method: 'PATCH', body: JSON.stringify(updates) })
    setPatients((current) => current.map((patient) => patient.id === patientId ? saved : patient))
    setPatientDialog({ mode: 'view', patient: saved })
    setNotice('Le dossier patient a été mis à jour.')
  }

  const deletePatient = async (patientId) => {
    await apiRequest(`/patients/${patientId}`, { method: 'DELETE' })
    setPatients((current) => current.filter((patient) => patient.id !== patientId))
    setPatientDialog(null)
    setNotice('Le patient a été supprimé.')
  }

  const createDocument = async (document) => {
    const saved = await apiRequest('/documents', { method: 'POST', body: JSON.stringify(document) })
    setDocuments((current) => [...current, saved])
    setShowDocumentDialog(false)
    setNotice('Le document a été ajouté à la base de l’assistant.')
  }

  const deleteDocument = async (document) => {
    await apiRequest(`/documents/${document.id}`, { method: 'DELETE' })
    setDocuments((current) => current.filter((item) => item.id !== document.id))
    setNotice('Le document a été supprimé.')
  }

  const changeAppointmentStatus = async (appointment, status) => {
    const updated = await apiRequest(`/appointments/${appointment.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    })
    setAppointments((current) => current.map((item) => item.id === updated.id ? updated : item))
    setNotice(status === 'cancelled' ? 'Le rendez-vous a été annulé.' : 'Le rendez-vous a été confirmé.')
  }

  const saveSettings = (nextSettings) => {
    try {
      localStorage.setItem('cabinet-settings', JSON.stringify(nextSettings))
      setSettings(nextSettings)
      setNotice('Les paramètres ont été enregistrés sur cet appareil.')
    } catch {
      throw new Error('Impossible d’enregistrer les paramètres dans ce navigateur.')
    }
  }

  const askAssistant = (question) => {
    setAssistantPrompt(question)
    setAiOpen(true)
  }

  if (!user) {
    return <div style={{ padding: 40, textAlign: 'center', color: '#71817b' }}>Chargement…</div>
  }

  return <div className={`app-shell ${sidebarOpen ? 'menu-open' : ''}`}>
    <aside className={`sidebar ${sidebarOpen ? 'mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Activity size={18} /></div><span>Jean Patrick</span></div>
      <div className="clinic-switch"><div className="clinic-avatar">RJP</div><div><strong>{settings.clinicName}</strong><small>{settings.location}<ChevronRight size={13} /></small></div></div>
      <nav>
        <p className="nav-label">Espace de travail</p>
        <NavItem icon={<LayoutDashboard size={18} />} label="Vue ensemble" active={view === 'dashboard'} onClick={() => { setView('dashboard'); setSidebarOpen(false) }} />
        <NavItem icon={<CalendarDays size={18} />} label="Rendez-vous" active={view === 'appointments'} onClick={() => { setView('appointments'); setSidebarOpen(false) }} badge={appointments.length} />
        <NavItem icon={<Users size={18} />} label="Patients" active={view === 'patients'} onClick={() => { setView('patients'); setSidebarOpen(false) }} />
        <NavItem icon={<FileText size={18} />} label="Documents" active={view === 'documents'} onClick={() => { setView('documents'); setSidebarOpen(false) }} />
        <p className="nav-label second">Organisation</p>
        <NavItem icon={<MessageCircle size={18} />} label="Assistant IA" onClick={() => { setAiOpen(true); setSidebarOpen(false) }} />
        <NavItem icon={<Settings size={18} />} label="Paramètres" active={view === 'settings'} onClick={() => { setView('settings'); setSidebarOpen(false) }} />
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><Sparkles size={17} /><div><strong>Patrick IA</strong><span>Votre assistant clinique</span></div><button onClick={() => setAiOpen(true)} aria-label="Ouvrir Clairon IA"><ChevronRight size={16} /></button></div>
        <div className="user-row">
          <div className="avatar coral">CM</div>
          <div><strong>RJO</strong><span>{user.email}</span></div>
          <button
            onClick={logout}
            title="Déconnexion"
            aria-label="Déconnexion"
            style={{ marginLeft: 'auto', background: 'none', color: '#a34839', cursor: 'pointer', fontSize: 16 }}
          >
            ⏻
          </button>
        </div>
      </div>
    </aside>
    <main className="main-content">
      <header className="topbar">
        <button className="mobile-menu" type="button" aria-label="Menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((open) => !open)}><Menu size={20} /></button>
        <div className="breadcrumb">{dateFormatter.format(new Date())} <span>/</span> <strong>{viewLabels[view]}</strong></div>
        <div className="top-actions"><div className="avatar coral">CM</div></div>
      </header>
      <div className="content-wrap">
        {loadError && <p className="app-error" role="alert">{loadError}</p>}
        {notice && <p className="success-notice" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Fermer">×</button></p>}
        {view === 'dashboard' && <Dashboard
          appointments={todayAppointments}
          allAppointments={appointments}
          currentDate={new Date()}
          weekDates={weekDates}
          onNew={() => setShowModal(true)}
          onOpenAi={() => setAiOpen(true)}
          onAsk={askAssistant}
          onOpenAppointments={() => setView('appointments')}
          onPreviousWeek={() => setWeekOffset((offset) => offset - 1)}
          onNextWeek={() => setWeekOffset((offset) => offset + 1)}
        />}
        {view === 'appointments' && <Appointments
          appointments={filteredAppointments}
          total={appointments.length}
          filter={appointmentFilter}
          setFilter={setAppointmentFilter}
          onNew={() => setShowModal(true)}
          onStatusChange={changeAppointmentStatus}
        />}
        {view === 'patients' && <Patients patients={filteredPatients} query={query} setQuery={setQuery} onNew={() => setPatientDialog({ mode: 'create' })} onSelect={(patient) => setPatientDialog({ mode: 'view', patient })} />}
        {view === 'documents' && <Documents documents={documents} onNew={() => setShowDocumentDialog(true)} onDelete={deleteDocument} />}
        {view === 'settings' && <ClinicSettings settings={settings} onSave={saveSettings} />}
      </div>
    </main>
    {aiOpen && <AiPanel prompt={assistantPrompt} onPromptHandled={() => setAssistantPrompt('')} onClose={() => setAiOpen(false)} />}
    {showModal && <NewAppointment
      patients={patients}
      settings={settings}
      onClose={() => setShowModal(false)}
      onCreated={(item) => {
        setAppointments((current) => [...current, item])
        setShowModal(false)
      }}
    />}
    {patientDialog && <PatientDialog
      mode={patientDialog.mode}
      patient={patientDialog.patient}
      onClose={() => setPatientDialog(null)}
      onCreate={createPatient}
      onUpdate={updatePatient}
      onDelete={deletePatient}
      onEdit={() => setPatientDialog({ mode: 'edit', patient: patientDialog.patient })}
    />}
    {showDocumentDialog && <DocumentDialog onClose={() => setShowDocumentDialog(false)} onCreate={createDocument} />}
  </div>
}

function NavItem({ icon, label, active, badge, onClick, disabled = false }) {
  return <button
    className={`nav-item ${active ? 'active' : ''}`}
    onClick={onClick}
    disabled={disabled}
    aria-disabled={disabled}
  >
    {icon}<span>{label}</span>{badge !== undefined && <b>{badge}</b>}
  </button>
}

function Dashboard({
  appointments, allAppointments, currentDate, weekDates, onNew, onOpenAi, onAsk,
  onOpenAppointments, onPreviousWeek, onNextWeek
}) {
  const confirmedCount = appointments.filter((item) => item.status === 'confirmed').length
  const pendingCount = appointments.filter((item) => item.status === 'pending').length
  const patientCount = new Set(appointments.map((item) => item.patientId)).size

  return <>
    <section className="page-heading">
      <div>
        <p className="eyebrow">{dateFormatter.format(currentDate).toLocaleUpperCase('fr-FR')}</p>
        <h1>Page Administratif <span>✦</span></h1>
        <p className="subheading">Voici ce qui se passe à la clinique aujourd’hui.</p>
      </div>
      <button className="primary-btn" onClick={onNew}><Plus size={18} /> Nouveau rendez-vous</button>
    </section>
    <section className="stats-grid">
      <Stat label="Rendez-vous aujourd’hui" value={appointments.length} detail={`${confirmedCount} confirmé${confirmedCount > 1 ? 's' : ''}`} icon={<CalendarDays />} tone="mint" />
      <Stat label="Patients attendus" value={String(patientCount).padStart(2, '0')} detail="Aujourd’hui" icon={<Users />} tone="peach" />
      <Stat label="À confirmer" value={pendingCount} detail="À valider par l’équipe" icon={<Clock3 />} tone="lavender" />
    </section>
    <div className="dashboard-grid">
      <section className="panel agenda-panel">
        <div className="panel-heading">
          <div><h2>Votre journée</h2><p>{appointments.length} créneau{appointments.length !== 1 ? 'x' : ''} affiché{appointments.length !== 1 ? 's' : ''} <span className="live-dot" /> En temps réel</p></div>
          <button className="text-btn" onClick={onOpenAppointments}>Voir le calendrier <ChevronRight size={16} /></button>
        </div>
        <div className="day-list">
          {appointments.length
            ? appointments.map((item) => <AppointmentRow key={item.id} item={item} />)
            : <p className="empty-state">Aucun rendez-vous prévu aujourd’hui.</p>}
        </div>
        <button className="panel-footer" onClick={onOpenAppointments}>Afficher tous les rendez-vous <ChevronRight size={16} /></button>
      </section>
      <section className="panel ai-teaser">
        <div className="ai-orbit"><Sparkles size={22} /></div>
        <p className="eyebrow">ASSISTANT CLINIQUE</p>
        <h2>Une question sur votre journée ?</h2>
        <p>Clairon retrouve instantanément les protocoles et informations utiles de la clinique.</p>
        <button className="dark-btn" onClick={onOpenAi}>Poser une question <MessageCircle size={16} /></button>
        <div className="suggestions">
          <button type="button" onClick={() => onAsk('Quels soins dentaires sont proposés ?')}>Soins dentaires proposés</button>
          <button type="button" onClick={() => onAsk('Quelle est la politique d’annulation ?')}>Politique d’annulation</button>
        </div>
      </section>
    </div>
    <section className="panel week-panel">
      <div className="panel-heading">
        <div><h2>Cette semaine</h2><p>{displayDate(weekDates[0].dateKey)} — {displayDate(weekDates[4].dateKey)}</p></div>
        <div className="week-controls">
          <button type="button" onClick={onPreviousWeek} aria-label="Semaine précédente"><ChevronLeft size={16} /></button>
          <button type="button" onClick={onNextWeek} aria-label="Semaine suivante"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="week-grid">
        {weekDates.map(({ day, date, dateKey: key }) => {
          const hasAppointments = allAppointments.some((item) => item.date === key)
          return <div className={`week-day ${key === dateKey(currentDate) ? 'selected' : ''}`} key={key}>
            <span>{day}</span><strong>{date}</strong><i className={hasAppointments ? 'has-events' : ''} />
          </div>
        })}
      </div>
    </section>
  </>
}

function Stat({ label, value, detail, icon, tone }) {
  return <div className={`stat-card ${tone}`}><div className="stat-icon">{icon}</div><p>{label}</p><strong>{value}</strong><span>{detail}</span></div>
}

function AppointmentRow({ item }) {
  return <div className="appointment-row">
    <div className="time"><strong>{item.time}</strong><span>{item.duration} min</span></div>
    <div className="row-line" />
    <div className="patient-mini">
      <div className="avatar" style={{ background: item.patient?.color }}>{item.patient?.initials}</div>
      <div><strong>{item.patient?.name || 'Patient'}</strong><span>{item.type} · {item.room}</span></div>
    </div>
    <span className={`status ${item.status}`}>{item.status === 'confirmed' ? 'Confirmé' : 'À confirmer'}</span>
  </div>
}

function Appointments({ appointments, total, filter, setFilter, onNew, onStatusChange }) {
  const [actionError, setActionError] = useState('')
  const updateStatus = async (appointment, status) => {
    try {
      await onStatusChange(appointment, status)
      setActionError('')
    } catch (error) {
      setActionError(error.message || 'Impossible de modifier ce rendez-vous.')
    }
  }
  return <>
    <section className="page-heading">
      <div><p className="eyebrow">AGENDA CLINIQUE</p><h1>Rendez-vous</h1><p className="subheading">Gérez les consultations de votre équipe.</p></div>
      <button className="primary-btn" onClick={onNew}><Plus size={18} /> Nouveau rendez-vous</button>
    </section>
    <section className="panel full-panel">
      <div className="filter-row">
        <div className="tabs">
          <button className={filter === 'all' ? 'selected-tab' : ''} onClick={() => setFilter('all')}>Tous <b>{total}</b></button>
          <button className={filter === 'pending' ? 'selected-tab' : ''} onClick={() => setFilter('pending')}>À confirmer</button>
          <button className={filter === 'week' ? 'selected-tab' : ''} onClick={() => setFilter('week')}>Cette semaine</button>
        </div>
        <span className="result-count">{appointments.length} résultat{appointments.length !== 1 ? 's' : ''}</span>
      </div>
      {actionError && <p className="form-error" role="alert">{actionError}</p>}
      <div className="table-head">
        <span>DATE & HEURE</span>
        <span>PATIENT</span>
        <span>PRATICIEN</span>
        <span>STATUT</span>
      </div>
      {appointments.length ? appointments.map((item) => <div className="table-row" key={item.id}>
        <div><strong>{item.date === dateKey(new Date()) ? 'Aujourd’hui' : displayDate(item.date)}</strong><span>{item.time} · {item.duration} min</span></div>
        <div className="patient-mini"><div className="avatar" style={{ background: item.patient?.color }}>{item.patient?.initials}</div><strong>{item.patient?.name || 'Patient'}</strong></div>
        <span>{item.practitioner}</span>
        <div className="appointment-actions">
          <span className={`status ${item.status}`}>{item.status === 'confirmed' ? 'Confirmé' : item.status === 'cancelled' ? 'Annulé' : 'À confirmer'}</span>
          {item.status === 'pending' && <button className="icon-action" type="button" title="Confirmer le rendez-vous" aria-label="Confirmer le rendez-vous" onClick={() => updateStatus(item, 'confirmed')}><Check size={16} /></button>}
          {item.status !== 'cancelled' && <button className="icon-action danger" type="button" title="Annuler le rendez-vous" aria-label="Annuler le rendez-vous" onClick={() => {
            if (window.confirm(`Annuler le rendez-vous de ${item.patient?.name || 'ce patient'} ?`)) updateStatus(item, 'cancelled')
          }}><X size={16} /></button>}
        </div>
      </div>) : <p className="empty-state">Aucun rendez-vous ne correspond à ce filtre.</p>}
    </section>
  </>
}

function Patients({ patients, query, setQuery, onNew, onSelect }) {
  return <>
    <section className="page-heading">
      <div><p className="eyebrow">DOSSIER PATIENTS</p><h1>Patients</h1><p className="subheading">Retrouvez les dossiers et coordonnées de vos patients.</p></div>
      <button className="primary-btn" onClick={onNew}><Plus size={18} /> Nouveau patient</button>
    </section>
    <section className="panel full-panel">
      <div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un patient..." /></div>
      <div className="patient-grid">{patients.map((patient) => <div className="patient-card" key={patient.id}>
        <div className="patient-card-top"><div className="avatar large" style={{ background: patient.color }}>{patient.initials}</div><button className="more" onClick={() => onSelect(patient)} aria-label={`Ouvrir le dossier de ${patient.name}`}><Pencil size={15} /></button></div>
        <h3>{patient.name}</h3><p>{patient.age} ans · {patient.concern}</p>
        <div className="patient-contact"><span>{patient.phone}</span><span>{patient.email}</span></div>
        <button className="outline-btn small" onClick={() => onSelect(patient)}>Voir le dossier <ChevronRight size={14} /></button>
      </div>)}</div>
      {!patients.length && <p className="empty-state">Aucun patient ne correspond à cette recherche.</p>}
    </section>
  </>
}

function Documents({ documents, onNew, onDelete }) {
  const [error, setError] = useState('')
  const remove = async (document) => {
    if (!window.confirm(`Supprimer « ${document.title} » ?`)) return
    try {
      await onDelete(document)
      setError('')
    } catch (requestError) {
      setError(requestError.message || 'Impossible de supprimer le document.')
    }
  }
  return <>
    <section className="page-heading">
      <div><p className="eyebrow">BASE DE CONNAISSANCES DENTAIRES</p><h1>Documents dentaires</h1><p className="subheading">Les informations consultées par Clairon dans le RAG du cabinet.</p></div>
      <button className="primary-btn" onClick={onNew}><Plus size={18} /> Ajouter un document</button>
    </section>
    {error && <p className="app-error" role="alert">{error}</p>}
    <section className="panel full-panel"><div className="doc-list">{documents.map((document) => <div className="doc-row" key={document.id}>
      <div className="doc-icon"><FileText size={19} /></div>
      <div className="doc-description"><strong>{document.title}</strong><span>{document.text}</span></div>
      <span className="indexed" style={!document.indexed ? { color: '#8a6b45' } : undefined}>
        {document.indexed ? <><Check size={14} /> Indexé dans le RAG</> : 'Exclu du RAG'}
      </span>
      {document.editable && <button className="icon-action danger" type="button" title="Supprimer le document" aria-label={`Supprimer ${document.title}`} onClick={() => remove(document)}><Trash2 size={16} /></button>}
    </div>)}</div></section>
  </>
}

function AiPanel({ prompt, onPromptHandled, onClose }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const ask = useCallback(async (value) => {
    const text = String(value ?? question).trim()
    if (!text || loading) return
    setQuestion(text)
    setError('')
    setAnswer(null)
    setLoading(true)
    try {
      const response = await fetch(`${API}/ai/ask`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text })
      })
      const data = await readResponse(response)
      if (typeof data?.answer !== 'string' || !data.answer.trim()) {
        throw new Error('Le service IA a renvoyé une réponse vide.')
      }
      setAnswer(data)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de contacter l’assistant.')
    } finally {
      setLoading(false)
    }
  }, [question, loading])

  const promptRef = useRef('')
  useEffect(() => {
    if (prompt && prompt !== promptRef.current) {
      promptRef.current = prompt
      ask(prompt)
      onPromptHandled()
    }
  }, [prompt, ask, onPromptHandled])

  return <aside className="ai-panel">
    <div className="ai-header">
      <div className="ai-title"><div className="ai-small-mark"><Sparkles size={15} /></div><div><strong>Clairon IA</strong><span>Assistant clinique</span></div></div>
      <button onClick={onClose} aria-label="Fermer"><X size={18} /></button>
    </div>
    <div className="ai-body">
      {!answer && !loading && !error ? <>
        <div className="ai-welcome"><div className="ai-large-mark"><Sparkles size={25} /></div><h2>Bonjour Claire, que puis-je faire pour vous ?</h2><p>Je peux retrouver une information dans les protocoles de la clinique.</p></div>
        <div className="question-suggestions">
          <button onClick={() => ask('Que doit apporter un patient à son rendez-vous ?')}>Que doit apporter un patient ? <ChevronRight size={14} /></button>
          <button onClick={() => ask('Quelle est la politique d’annulation ?')}>Quelle est la politique d’annulation ? <ChevronRight size={14} /></button>
          <button onClick={() => ask('Quels soins dentaires sont proposés ?')}>Soins dentaires proposés <ChevronRight size={14} /></button>
        </div>
      </> : <div className="answer-view">
        <span className="answer-label">QUESTION</span><p className="question-text">{question}</p>
        <span className="answer-label">{answerLabel(answer?.mode)}</span>
        {loading ? <div className="typing"><i /><i /><i /></div> : error
          ? <p className="answer-text error-text" role="alert">{error}</p>
          : <>
            <p className="answer-text">{answer?.answer}</p>
            <div className="sources"><span>Sources consultées</span>{answer?.sources?.map((source) => <small key={source.id}><FileText size={12} /> {source.title}</small>)}</div>
          </>}
        {!loading && <button className="ask-again" onClick={() => {
          if (error) {
            ask(question)
            return
          }
          setAnswer(null)
          setError('')
          setQuestion('')
        }}>
          {error ? 'Réessayer' : 'Poser une autre question'}
        </button>}
      </div>}
    </div>
    <form className="ai-input" onSubmit={(event) => { event.preventDefault(); ask() }}>
      <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Écrire une question..." aria-label="Votre question" />
      <button type="submit" aria-label="Envoyer" disabled={loading || !question.trim()}><ChevronRight size={18} /></button>
    </form>
    <div className="ai-disclaimer">L’IA peut se tromper. Vérifiez les informations importantes.</div>
  </aside>
}

function NewAppointment({ patients, settings, onClose, onCreated }) {
  const [form, setForm] = useState(() => ({
    patientId: patients[0]?.id || '',
    ...getNextAppointmentSlot(),
    type: 'Consultation dentaire',
    practitioner: settings.practitioner,
    room: settings.room
  }))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      const response = await fetch(`${API}/appointments`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      onCreated(await readResponse(response))
    } catch (requestError) {
      setError(requestError.message || 'Impossible de créer le rendez-vous.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="modal-backdrop">
    <form className="modal" onSubmit={submit}>
      <div className="modal-head"><div><p className="eyebrow">NOUVEAU</p><h2>Créer un rendez-vous</h2></div><button type="button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
      <label>Patient<select required value={form.patientId} onChange={(event) => update('patientId', event.target.value)} disabled={!patients.length}>
        {patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}
      </select></label>
      <div className="form-grid">
        <label>Date<input type="date" min={dateKey(new Date())} required value={form.date} onChange={(event) => update('date', event.target.value)} /></label>
        <label>Heure<input type="time" required value={form.time} onChange={(event) => update('time', event.target.value)} /></label>
      </div>
      <label>Motif<select value={form.type} onChange={(event) => update('type', event.target.value)}><option>Consultation dentaire</option><option>Première visite dentaire</option><option>Suivi dentaire</option><option>Détartrage</option><option>Soin de carie</option><option>Blanchiment</option><option>Extraction</option><option>Urgence dentaire</option></select></label>
      <label>Praticien<input required value={form.practitioner} onChange={(event) => update('practitioner', event.target.value)} /></label>
      <label>Cabinet<input required value={form.room} onChange={(event) => update('room', event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button type="submit" className="primary-btn" disabled={saving || !patients.length}>{saving ? 'Création…' : 'Créer le rendez-vous'}</button></div>
    </form>
  </div>
}

function PatientDialog({ mode, patient, onClose, onCreate, onUpdate, onDelete, onEdit }) {
  const [form, setForm] = useState({
    name: patient?.name || '',
    age: patient?.age ?? '',
    phone: patient?.phone || '',
    email: patient?.email || '',
    concern: patient?.concern || ''
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    const values = { ...form, age: Number(form.age) }
    try {
      if (mode === 'edit') await onUpdate(patient.id, values)
      else await onCreate(values)
    } catch (requestError) {
      setError(requestError.message || 'Impossible d’enregistrer le patient.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(`Supprimer le dossier de ${patient.name} ?`)) return
    setError('')
    try {
      await onDelete(patient.id)
    } catch (requestError) {
      setError(requestError.message || 'Impossible de supprimer ce patient.')
    }
  }

  if (mode === 'view') return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="modal">
      <div className="modal-head"><div><p className="eyebrow">DOSSIER PATIENT</p><h2>{patient.name}</h2></div><button type="button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
      <div className="patient-details">
        <p><strong>Âge</strong><span>{patient.age} ans</span></p>
        <p><strong>Téléphone</strong><span>{patient.phone || 'Non renseigné'}</span></p>
        <p><strong>E-mail</strong><span>{patient.email || 'Non renseigné'}</span></p>
        <p><strong>Motif de suivi</strong><span>{patient.concern}</span></p>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button type="button" className="danger-btn" onClick={remove}><Trash2 size={15} /> Supprimer</button>
        <button type="button" className="primary-btn" onClick={onEdit}><Pencil size={15} /> Modifier</button>
      </div>
    </section>
  </div>

  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="modal" onSubmit={submit}>
      <div className="modal-head"><div><p className="eyebrow">{mode === 'edit' ? 'MODIFICATION' : 'NOUVEAU'}</p><h2>{mode === 'edit' ? 'Modifier le patient' : 'Créer un patient'}</h2></div><button type="button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
      <label>Nom complet<input required minLength="2" maxLength="100" value={form.name} onChange={(event) => update('name', event.target.value)} /></label>
      <label>Âge<input required type="number" min="0" max="120" value={form.age} onChange={(event) => update('age', event.target.value)} /></label>
      <label>Téléphone<input type="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} /></label>
      <label>E-mail<input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} /></label>
      <label>Motif dentaire<input maxLength="200" value={form.concern} onChange={(event) => update('concern', event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </form>
  </div>
}

function DocumentDialog({ onClose, onCreate }) {
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await onCreate({ title, text })
    } catch (requestError) {
      setError(requestError.message || 'Impossible d’ajouter ce document.')
    } finally {
      setSaving(false)
    }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form className="modal" onSubmit={submit}>
      <div className="modal-head"><div><p className="eyebrow">BASE DE CONNAISSANCES</p><h2>Ajouter un document</h2></div><button type="button" onClick={onClose} aria-label="Fermer"><X size={18} /></button></div>
      <label>Titre<input required minLength="2" maxLength="120" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label>Contenu<textarea required minLength="10" maxLength="20000" rows="8" value={text} onChange={(event) => setText(event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="modal-actions"><button type="button" className="outline-btn" onClick={onClose}>Annuler</button><button type="submit" className="primary-btn" disabled={saving}>{saving ? 'Ajout…' : 'Ajouter à l’assistant'}</button></div>
    </form>
  </div>
}

function ClinicSettings({ settings, onSave }) {
  const [form, setForm] = useState(settings)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
    setSaved(false)
  }
  const submit = (event) => {
    event.preventDefault()
    setError('')
    try {
      onSave(form)
      setSaved(true)
    } catch (requestError) {
      setError(requestError.message || 'Impossible d’enregistrer les paramètres.')
    }
  }
  return <>
    <section className="page-heading"><div><p className="eyebrow">CONFIGURATION</p><h1>Paramètres</h1><p className="subheading">Personnalisez les informations affichées pour votre clinique.</p></div></section>
    <form className="panel settings-form" onSubmit={submit}>
      <h2>Informations de la clinique</h2>
      <label>Nom de la clinique<input required maxLength="100" value={form.clinicName} onChange={(event) => update('clinicName', event.target.value)} /></label>
      <label>Ville<input required maxLength="100" value={form.location} onChange={(event) => update('location', event.target.value)} /></label>
      <label>Praticien par défaut<input required maxLength="100" value={form.practitioner} onChange={(event) => update('practitioner', event.target.value)} /></label>
      <label>Cabinet par défaut<input required maxLength="100" value={form.room} onChange={(event) => update('room', event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {saved && <p className="success-notice" role="status">Paramètres enregistrés.</p>}
      <div className="modal-actions"><button type="button" className="outline-btn" onClick={() => { setForm(settings); setSaved(false); setError('') }}>Réinitialiser</button><button type="submit" className="primary-btn">Enregistrer les paramètres</button></div>
    </form>
  </>
}
