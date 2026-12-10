import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

const API = import.meta.env.VITE_API_URL || '/api'

export default function PatientLogin() {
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
      const res = await fetch(`${API}/auth/patient/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Connexion impossible.')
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
          <h1>Espace patient</h1>
          <p>Cabinet Dentaire</p>
        </div>

        <label>
          Email
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@email.fr" autoComplete="username" />
        </label>

        <label>
          Mot de passe
          <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
        </label>

        {error && <p className="login-error" role="alert">{error}</p>}

        <button type="submit" disabled={loading} className="login-btn">
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>

        <Link to="/patient/register" className="login-back">
          Pas encore de compte ? Créer un compte patient
        </Link>
        <Link to="/login" className="login-back">
          Vous êtes un membre de l'équipe ? Espace équipe
        </Link>
      </form>
    </div>
  )
}
