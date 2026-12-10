import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const API = import.meta.env.VITE_API_URL || '/api'

export default function PatientRegister() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API}/auth/patient/register`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Inscription impossible.')
      navigate('/patient')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit}>
        <div className="login-header">
          <div className="login-mark">✦</div>
          <h1>Créer un compte patient</h1>
          <p>Clinique Mahefa</p>
        </div>

        <label>
          Nom complet
          <input required minLength="2" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sophie Martin" />
        </label>

        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.fr" autoComplete="username" />
        </label>

        <label>
          Mot de passe
          <input type="password" required minLength="6" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="6 caractères minimum" autoComplete="new-password" />
        </label>

        {error && <p className="login-error" role="alert">{error}</p>}

        <button type="submit" disabled={loading} className="login-btn">
          {loading ? 'Création…' : 'Créer mon compte'}
        </button>

        <Link to="/patient/login" className="login-back">
          Déjà un compte ? Se connecter
        </Link>
      </form>
    </div>
  )
}
