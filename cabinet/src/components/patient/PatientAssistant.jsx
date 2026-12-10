import { useState } from 'react'
import { Sparkles, Send, AlertCircle, FileText } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || '/api'

export default function PatientAssistant() {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const ask = async (e, customQuestion) => {
    e?.preventDefault()
    const text = (customQuestion ?? question).trim()
    if (!text) return
    setLoading(true)
    setError('')
    setAnswer(null)
    try {
      const res = await fetch(`${API}/ai/ask`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: text })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error || 'Erreur')
      setAnswer(data)
      setQuestion('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="patient-section">
      <div className="patient-section-header">
        <h3 className="patient-section-title">
          <span className="patient-section-title-icon"><Sparkles size={20} /></span>
          Assistant IA Clairon
        </h3>
      </div>

      <p style={{ fontSize: 13, color: 'var(--patient-muted)', marginTop: 0, marginBottom: 16 }}>
        Posez vos questions sur les soins, les rendez-vous, les urgences ou les protocoles du cabinet.
      </p>

      <div className="patient-suggestions">
        <button className="patient-suggestion-btn" onClick={() => ask(null, 'Quels soins proposez-vous ?')}>
          Quels soins proposez-vous ?
        </button>
        <button className="patient-suggestion-btn" onClick={() => ask(null, 'Comment prendre rendez-vous ?')}>
          Comment prendre rendez-vous ?
        </button>
        <button className="patient-suggestion-btn" onClick={() => ask(null, 'Que faire en cas d’urgence dentaire ?')}>
          Urgence dentaire ?
        </button>
        <button className="patient-suggestion-btn" onClick={() => ask(null, 'Quelle est la politique d’annulation ?')}>
          Politique d’annulation ?
        </button>
      </div>

      <form onSubmit={ask} className="patient-ai-form">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Posez votre question à Clairon…"
          disabled={loading}
        />
        <button type="submit" disabled={loading || !question.trim()} className="patient-btn patient-btn-primary">
          {loading ? <span className="patient-spinner" /> : <><Send size={16} /> Envoyer</>}
        </button>
      </form>

      {error && (
        <p className="patient-error">
          <AlertCircle size={14} style={{ display: 'inline', marginRight: 6 }} />
          {error}
        </p>
      )}

      {answer && (
        <div className="patient-ai-answer">
          {answer.answer}
          {answer.sources && answer.sources.length > 0 && (
            <div className="patient-ai-sources">
              {answer.sources.map((s) => (
                <span key={s.id} className="patient-ai-source">
                  <FileText size={11} /> {s.title}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
