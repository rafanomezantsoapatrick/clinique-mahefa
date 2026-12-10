import { useState } from 'react'
import { CalendarDays, Clock, Plus, Check, AlertCircle } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || '/api'

export default function PatientAppointments({ appointments, onReload }) {
  const [showNewAppointment, setShowNewAppointment] = useState(false)
  const [newAppointment, setNewAppointment] = useState({
    date: '',
    time: '09:00',
    type: 'Consultation dentaire'
  })
  const [appointmentError, setAppointmentError] = useState('')
  const [appointmentSaving, setAppointmentSaving] = useState(false)

  const createAppointment = async (e) => {
    e.preventDefault()
    setAppointmentError('')
    setAppointmentSaving(true)
    try {
      const res = await fetch(`${API}/patient/appointments`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newAppointment)
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Erreur')
      setShowNewAppointment(false)
      setNewAppointment({ date: '', time: '09:00', type: 'Consultation dentaire' })
      onReload()
    } catch (err) {
      setAppointmentError(err.message)
    } finally {
      setAppointmentSaving(false)
    }
  }

  return (
    <section className="patient-section">
      <div className="patient-section-header">
        <h3 className="patient-section-title">
          <span className="patient-section-title-icon"><CalendarDays size={20} /></span>
          Mes rendez-vous
        </h3>
        <button onClick={() => setShowNewAppointment(true)} className="patient-btn patient-btn-primary">
          <Plus size={16} /> Prendre rendez-vous
        </button>
      </div>

      {showNewAppointment && (
        <form onSubmit={createAppointment} className="patient-form">
          <h4 className="patient-form-title">Nouveau rendez-vous</h4>
          <div className="patient-form-grid">
            <label>Date
              <input type="date" required min={new Date().toISOString().split('T')[0]}
                value={newAppointment.date}
                onChange={(e) => setNewAppointment({ ...newAppointment, date: e.target.value })} />
            </label>
            <label>Heure
              <input type="time" required value={newAppointment.time}
                onChange={(e) => setNewAppointment({ ...newAppointment, time: e.target.value })} />
            </label>
          </div>
          <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 600, color: '#4f625b' }}>
            Motif
            <select value={newAppointment.type}
              onChange={(e) => setNewAppointment({ ...newAppointment, type: e.target.value })}>
              <option>Consultation dentaire</option>
              <option>Détartrage</option>
              <option>Soin de carie</option>
              <option>Blanchiment</option>
              <option>Extraction</option>
              <option>Urgence dentaire</option>
            </select>
          </label>
          {appointmentError && (
            <p className="patient-error" style={{ marginTop: 12 }}>
              <AlertCircle size={14} style={{ display: 'inline', marginRight: 6 }} />
              {appointmentError}
            </p>
          )}
          <div className="patient-form-actions">
            <button type="button" onClick={() => setShowNewAppointment(false)} className="patient-btn patient-btn-outline">Annuler</button>
            <button type="submit" disabled={appointmentSaving} className="patient-btn patient-btn-primary">
              {appointmentSaving ? <><span className="patient-spinner" /> Création…</> : <><Check size={16} /> Confirmer</>}
            </button>
          </div>
        </form>
      )}

      {appointments.length === 0 ? (
        <div className="patient-empty">
          <p>Aucun rendez-vous pour le moment.</p>
          <p style={{ fontSize: 12, marginTop: 8, opacity: 0.7 }}>Cliquez sur « Prendre rendez-vous » pour commencer.</p>
        </div>
      ) : (
        <ul className="patient-appointments-list">
          {appointments.map((a) => {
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
                    <Clock size={13} /> {a.time} · {a.duration || 30} min · Cabinet {a.room || '2'}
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
  )
}
