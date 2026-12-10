import { useState } from 'react'

const API = import.meta.env.VITE_API_URL || '/api'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Connexion impossible.')
      onLogin(data.user)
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
          <h1>Espace équipe</h1>
          <p>Cabinet Dentaire · Accès réservé</p>
        </div>

        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@cabinet.local"
            autoComplete="username"
          />
        </label>

        <label>
          Mot de passe
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </label>

        {error && <p className="login-error" role="alert">{error}</p>}

        <button type="submit" disabled={loading} className="login-btn">
          {loading ? 'Connexion…' : 'Se connecter'}
        </button>

                <a href="/patient/login" className="login-back" style={{ marginTop: 8 }}>
          Vous êtes un patient ? Espace patient
        </a>
        <a href="/assistant.html" className="login-back">
          ← Retour à l'assistant public
        </a>
      </form>
    </div>
  )
}
