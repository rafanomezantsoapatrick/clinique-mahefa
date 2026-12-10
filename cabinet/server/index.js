// server/index.js
import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import rateLimit from 'express-rate-limit'
import { randomUUID, createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import authRouter, { initAdmin } from './routes/auth.js'
import { requireAuth, requireAdmin } from './middleware/auth.js'
import patientRouter from './routes/patient.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const requestedPort = Number(process.env.PORT || 4000)

// ---------- Fuseau horaire cabinet ----------
const CLINIC_TIMEZONE = process.env.CLINIC_TZ || 'Europe/Paris'

function partsInTZ(date, tz) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: tz,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date)
  const get = (type) => parts.find((p) => p.type === type)?.value
  return {
    year: get('year'), month: get('month'), day: get('day'),
    hour: get('hour'), minute: get('minute')
  }
}

function parisDateString(date = new Date()) {
  const p = partsInTZ(date, CLINIC_TIMEZONE)
  return `${p.year}-${p.month}-${p.day}`
}

function parisTimeString(date = new Date()) {
  const p = partsInTZ(date, CLINIC_TIMEZONE)
  return `${p.hour}:${p.minute}`
}

function dateAtOffset(offset) {
  const today = parisDateString()
  const [year, month, day] = today.split('-').map(Number)
  const base = new Date(Date.UTC(year, month - 1, day, 12))
  base.setUTCDate(base.getUTCDate() + offset)
  const p = partsInTZ(base, CLINIC_TIMEZONE)
  return `${p.year}-${p.month}-${p.day}`
}

const appointmentTypes = new Set([
  'Consultation dentaire', 'Première visite dentaire', 'Suivi dentaire',
  'Détartrage', 'Soin de carie', 'Blanchiment', 'Extraction', 'Urgence dentaire',
  'Consultation', 'Suivi', 'Bilan', 'Première visite'
])

function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

// ---------- Rate limit (in-memory) ----------
const rateBuckets = new Map()
function rateLimitInMemory({ windowMs, max }) {
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown'
    const now = Date.now()
    const bucket = (rateBuckets.get(ip) || []).filter((t) => now - t < windowMs)
    if (bucket.length >= max) {
      return res.status(429).json({ error: 'Trop de questions. Réessayez dans une minute.' })
    }
    bucket.push(now)
    rateBuckets.set(ip, bucket)
    if (rateBuckets.size > 1000) {
      for (const [k, v] of rateBuckets) {
        const fresh = v.filter((t) => now - t < windowMs)
        if (fresh.length === 0) rateBuckets.delete(k)
        else rateBuckets.set(k, fresh)
      }
    }
    next()
  }
}

// ---------- Middlewares ----------
const ALLOWED_ORIGINS = (process.env.FRONTEND_ORIGIN || 'http://localhost:5173')
  .split(',').map((s) => s.trim()).filter(Boolean)

app.set('trust proxy', 1)
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true)
    return cb(null, false)
  },
  credentials: true
}))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes. Réessayez plus tard.' }
})
app.use(globalLimiter)

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skipSuccessfulRequests: true,
  message: { error: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' }
})

// ---------- Données ----------
const seedPatients = [
  { id: 'p1', name: 'Sophie Martin', initials: 'SM', age: 34, phone: '06 42 18 73 90', email: 'sophie.martin@email.fr', concern: 'Détartrage', color: '#f1d4c6' },
  { id: 'p2', name: 'Marc Dubois', initials: 'MD', age: 61, phone: '06 83 12 44 26', email: 'marc.dubois@email.fr', concern: 'Suivi dentaire', color: '#c7d8d2' },
  { id: 'p3', name: 'Amélie Bernard', initials: 'AB', age: 28, phone: '07 21 08 64 55', email: 'amelie.bernard@email.fr', concern: 'Consultation dentaire', color: '#d8d0e4' },
  { id: 'p4', name: 'Thomas Leroy', initials: 'TL', age: 47, phone: '06 55 97 31 02', email: 'thomas.leroy@email.fr', concern: 'Douleur dentaire', color: '#ead7aa' }
]

const seedAppointments = [
  { id: 'a1', patientId: 'p1', date: dateAtOffset(0), time: '09:00', duration: 30, type: 'Détartrage', practitioner: 'Dr. Claire Moreau', status: 'confirmed', room: 'Cabinet 2' },
  { id: 'a2', patientId: 'p2', date: dateAtOffset(0), time: '10:30', duration: 45, type: 'Suivi dentaire', practitioner: 'Dr. Julien Roche', status: 'confirmed', room: 'Cabinet 1' },
  { id: 'a3', patientId: 'p3', date: dateAtOffset(0), time: '14:00', duration: 30, type: 'Consultation dentaire', practitioner: 'Dr. Claire Moreau', status: 'pending', room: 'Cabinet 2' },
  { id: 'a4', patientId: 'p4', date: dateAtOffset(1), time: '11:00', duration: 45, type: 'Première visite dentaire', practitioner: 'Dr. Julien Roche', status: 'confirmed', room: 'Cabinet 1' },
  { id: 'a5', patientId: 'p1', date: dateAtOffset(2), time: '16:00', duration: 30, type: 'Suivi dentaire', practitioner: 'Dr. Claire Moreau', status: 'confirmed', room: 'Cabinet 2' }
]

let patients = structuredClone(seedPatients)
let appointments = structuredClone(seedAppointments)
let knowledgeDocuments = []

const faqPath = path.join(__dirname, '..', 'AI-service', 'faq.txt')
const faqText = fs.existsSync(faqPath) ? fs.readFileSync(faqPath, 'utf8') : ''
if (!faqText) console.warn('[boot] FAQ dentaire absente :', faqPath)

const faqDocuments = faqText
  .split(/(?=^Q:\s*)/m)
  .map((entry) => {
    const title = entry.match(/^Q:\s*(.+)$/m)?.[1]?.trim()
    const text = entry.match(/^R:\s*([\s\S]*)/m)?.[1]?.trim()
    return title && text ? { title, text } : null
  })
  .filter(Boolean)
  .map(({ title, text }, index) => ({
    id: `dental-faq-${index + 1}`,
    title, text, builtIn: true, ragEnabled: true
  }))

const seedKnowledgeDocuments = [
  {
    id: 'dental-safety',
    title: 'Règles de réponse de l’assistant dentaire',
    text: 'L’assistant renseigne uniquement sur les services disponibles : détartrage, soin de carie, blanchiment, extraction et urgence dentaire. Le détartrage se réalise au cabinet. Ne jamais poser de diagnostic, proposer un traitement personnalisé ou inventer un service, un tarif, un horaire ou une politique du cabinet. En cas de doute, orienter vers l’équipe dentaire.',
    builtIn: true, ragEnabled: true
  },
  ...faqDocuments
]

const dataPath = process.env.CLINIC_DATA_PATH
  ? path.resolve(process.env.CLINIC_DATA_PATH)
  : path.join(__dirname, '..', 'data', 'clinic-data.json')
const dataDirectory = path.dirname(dataPath)

let writeQueue = Promise.resolve()
function enqueueWrite(fn) {
  const next = writeQueue.then(fn, fn)
  writeQueue = next.catch(() => {})
  return next
}

function loadClinicData() {
  if (!fs.existsSync(dataPath)) {
    knowledgeDocuments = structuredClone(seedKnowledgeDocuments)
    saveClinicDataSync()
    return
  }
  const saved = JSON.parse(fs.readFileSync(dataPath, 'utf8'))
  if (!Array.isArray(saved.patients) || !Array.isArray(saved.appointments) ||
      !Array.isArray(saved.documents)) {
    throw new Error(`Données cliniques invalides dans ${dataPath}`)
  }
  patients = saved.patients
  appointments = saved.appointments
  const savedDocuments = new Map(saved.documents.map((d) => [d.id, d]))
  const seedIds = new Set(seedKnowledgeDocuments.map((d) => d.id))
  const missingSeeds = seedKnowledgeDocuments.filter((d) => !savedDocuments.has(d.id))
  knowledgeDocuments = [
    ...seedKnowledgeDocuments.map((document) => {
      const stored = savedDocuments.get(document.id)
      return stored
        ? { ...document, ...stored, builtIn: true, ragEnabled: stored.ragEnabled !== false }
        : document
    }),
    ...saved.documents.filter((document) => !seedIds.has(document.id))
  ]
  if (missingSeeds.length) saveClinicDataSync()
}

function serialize() {
  return JSON.stringify({ patients, appointments, documents: knowledgeDocuments }, null, 2)
}

function saveClinicDataSync() {
  fs.mkdirSync(dataDirectory, { recursive: true, mode: 0o700 })
  const temporaryPath = `${dataPath}.tmp`
  fs.writeFileSync(temporaryPath, serialize(), { mode: 0o600 })
  fs.renameSync(temporaryPath, dataPath)
}

async function saveClinicData() {
  return enqueueWrite(async () => {
    fs.mkdirSync(dataDirectory, { recursive: true, mode: 0o700 })
    const temporaryPath = `${dataPath}.${randomUUID()}.tmp`
    await fs.promises.writeFile(temporaryPath, serialize(), { mode: 0o600 })
    await fs.promises.rename(temporaryPath, dataPath)
  })
}

loadClinicData()

// ═══════════════════════════════════════════════════════════
// AP.LOCALS — partage des données avec les routes patient
// ═══════════════════════════════════════════════════════════
app.locals.patients = patients
app.locals.appointments = appointments
app.locals.knowledgeDocuments = knowledgeDocuments
app.locals.saveClinicData = saveClinicData

// Fonction utilitaire pour resynchroniser app.locals après modif
function syncLocals() {
  app.locals.patients = patients
  app.locals.appointments = appointments
  app.locals.knowledgeDocuments = knowledgeDocuments
}

// ---------- Base de connaissance ----------
function chunkDocument(doc, maxLength = 800) {
  if (!doc.text || doc.text.length <= maxLength) return [doc]
  const chunks = []
  let start = 0
  while (start < doc.text.length) {
    let end = start + maxLength
    if (end < doc.text.length) {
      const nextSpace = doc.text.indexOf(' ', end)
      if (nextSpace !== -1 && nextSpace < end + 100) end = nextSpace
    }
    chunks.push({
      ...doc,
      id: `${doc.id}-chunk-${chunks.length}`,
      title: `${doc.title} (partie ${chunks.length + 1})`,
      text: doc.text.slice(start, end)
    })
    start = end
  }
  return chunks
}

function getKnowledgeBase() {
  const docs = knowledgeDocuments.filter((document) => document.ragEnabled !== false)
  return docs.flatMap((doc) => chunkDocument(doc))
}

// ---------- Utilitaires texte ----------
function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function tokenize(text) {
  return text.split(/\s+/).filter((t) => t.length > 1)
}

const SYNONYMS = {
  rdv: ['rendezvous', 'rendez vous', 'creneau'],
  rendezvous: ['rdv', 'creneau', 'rendez vous'],
  annuler: ['annulation', 'supprimer', 'reporter'],
  annulation: ['annuler', 'supprimer', 'reporter'],
  doc: ['document', 'piece', 'papier', 'justificatif'],
  documents: ['document', 'piece', 'papier', 'justificatif'],
  papiers: ['document', 'piece', 'justificatif'],
  dent: ['dents', 'dentaire', 'dentiste'],
  carie: ['caries', 'soin'],
  detartrage: ['tartre', 'nettoyage']
}

function expandTerms(terms) {
  const out = new Set(terms)
  for (const t of terms) {
    if (SYNONYMS[t]) SYNONYMS[t].forEach((s) => out.add(s))
  }
  return [...out]
}

const STOP_WORDS = new Set([
  'que', 'doit', 'une', 'un', 'des', 'les', 'pour', 'dans', 'sur', 'est', 'le', 'la', 'du', 'de',
  'patient', 'avec', 'sans', 'plus', 'oui', 'non', 'comment', 'quand', 'ou', 'et', 'je', 'tu',
  'nous', 'vous', 'votre', 'notre', 'son', 'sa', 'ses', 'sont', 'peut', 'peuvent', 'quel', 'quelle',
  'quelles', 'quels', 'cela', 'cette', 'ces', 'cest', 'comme', 'alors', 'avoir'
])

function buildBM25Index(docs) {
  const tokenized = docs.map((d) =>
    tokenize(normalizeText(`${d.title} ${d.text}`)).filter((t) => !STOP_WORDS.has(t))
  )
  const avgdl = tokenized.length
    ? tokenized.reduce((s, t) => s + t.length, 0) / tokenized.length
    : 1
  const df = new Map()
  tokenized.forEach((tokens) => new Set(tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1)))
  const N = docs.length
  const idf = (term) => {
    const n = df.get(term) || 0
    return Math.log(1 + (N - n + 0.5) / (n + 0.5))
  }
  return { tokenized, avgdl, k1: 1.5, b: 0.75, idf }
}

function bm25Score(queryTerms, docIdx, index) {
  const tokens = index.tokenized[docIdx]
  const dl = tokens.length || 1
  const tf = new Map()
  tokens.forEach((t) => tf.set(t, (tf.get(t) || 0) + 1))
  let score = 0
  for (const term of queryTerms) {
    const f = tf.get(term) || 0
    if (!f) continue
    score += index.idf(term) * (f * (index.k1 + 1)) /
      (f + index.k1 * (1 - index.b + index.b * dl / index.avgdl))
  }
  return score
}

// ---------- Embeddings optionnels ----------
let docEmbeddings = null
let docEmbeddingsFingerprint = null

function docsFingerprint(docs) {
  const h = createHash('sha256')
  for (const d of docs) {
    h.update(d.id); h.update('\0')
    h.update(d.title || ''); h.update('\0')
    h.update(d.text || ''); h.update('\0')
  }
  return h.digest('hex')
}

async function ensureEmbeddings(docs) {
  const fp = docsFingerprint(docs)
  if (docEmbeddings && docEmbeddingsFingerprint === fp) return docEmbeddings
  docEmbeddings = null
  docEmbeddingsFingerprint = null
  if (!process.env.OPENAI_API_KEY) return null
  try {
    const res = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
      },
      signal: AbortSignal.timeout(10000),
      body: JSON.stringify({
        model: process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small',
        input: docs.map((d) => `${d.title}\n${d.text}`)
      })
    })
    if (!res.ok) throw new Error(`embeddings ${res.status}`)
    const data = await res.json()
    docEmbeddings = data.data.map((item, i) => ({ id: docs[i].id, vec: item.embedding }))
    docEmbeddingsFingerprint = fp
    console.log(`[embeddings] ${docEmbeddings.length} documents indexés`)
    return docEmbeddings
  } catch (err) {
    console.warn('[embeddings] indisponibles:', err.message)
    return null
  }
}

async function embedQuery(text) {
  const res = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      model: process.env.OPENAI_EMBED_MODEL || 'text-embedding-3-small',
      input: text
    })
  })
  if (!res.ok) throw new Error(`embed query ${res.status}`)
  const data = await res.json()
  return data.data[0].embedding
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-9)
}

const W_LEXICAL = 1.0
const W_SEMANTIC = 1.2
const MIN_SCORE = 0.05

async function retrieveHybrid(query) {
  const normalized = normalizeText(query)
  if (!normalized) return { docs: [], confidence: 0 }

  const knowledgeBase = getKnowledgeBase()
  if (!knowledgeBase.length) return { docs: [], confidence: 0 }

  const bm25Index = buildBM25Index(knowledgeBase)
  const rawTerms = tokenize(normalized).filter((t) => !STOP_WORDS.has(t))
  const terms = expandTerms(rawTerms)
  if (!terms.length) return { docs: [], confidence: 0 }

  const lexRaw = knowledgeBase.map((_, i) => bm25Score(terms, i, bm25Index))
  const maxLex = Math.max(...lexRaw, 1e-6)
  const lexNorm = lexRaw.map((s) => s / maxLex)

  let semScores = new Array(knowledgeBase.length).fill(0)
  const embs = await ensureEmbeddings(knowledgeBase)
  if (embs) {
    try {
      const qv = await embedQuery(query)
      semScores = embs.map((e) => Math.max(0, cosine(qv, e.vec)))
    } catch (err) {
      console.warn('[retrieval] query embedding échoué:', err.message)
    }
  }

  const fused = knowledgeBase.map((doc, i) => ({
    ...doc,
    score: W_LEXICAL * lexNorm[i] + W_SEMANTIC * semScores[i],
    lexical: lexNorm[i],
    semantic: semScores[i]
  }))
  fused.sort((a, b) => b.score - a.score)

  const top = fused.slice(0, 4).filter((d) => d.score >= MIN_SCORE)
  const maxPossible = W_LEXICAL + W_SEMANTIC
  const confidence = top.length ? Math.min(1, top[0].score / maxPossible) : 0
  return { docs: top, confidence }
}

// ---------- Détection conversationnelle ----------
const GREETING_TOKENS = new Set([
  'bonjour', 'salut', 'bonsoir', 'hello', 'hey', 'coucou',
  'merci', 'beaucoup', 'bien', 'bienvenue',
  'aurevoir', 'revoir', 'bientot', 'bonne', 'journee', 'soiree',
  'continuation', 'nuit', 'weekend',
  'ca', 'va', 'comment', 'vas', 'allez', 'tu', 'vous', 'quoi', 'neuf',
  'ok', 'super', 'parfait', 'accord', 'top', 'nickel', 'daccord', 'oui', 'non',
  'plus', 'tard', 'bon', 'cordialement'
])

function isConversational(question) {
  const words = normalizeText(question).split(/\s+/).filter((w) => w.length > 1)
  if (words.length === 0 || words.length > 6) return false
  return words.every((w) => GREETING_TOKENS.has(w))
}

function conversationalReply(question) {
  const n = normalizeText(question)
  const words = n.split(/\s+/).filter(Boolean)

  if (words.some((w) => ['merci', 'beaucoup'].includes(w))) {
    return 'Avec plaisir ! N\'hésitez pas si vous avez d\'autres questions.'
  }
  if (words.some((w) => ['revoir', 'aurevoir', 'bientot', 'bonne', 'cordialement'].includes(w))) {
    return 'Au revoir et bonne journée ! À bientôt.'
  }
  if (words.some((w) => ['ok', 'super', 'parfait', 'accord', 'top', 'nickel', 'daccord'].includes(w))) {
    return 'Parfait ! Y a-t-il autre chose que je peux faire pour vous ?'
  }
  if (words.some((w) => ['va', 'vas', 'allez'].includes(w))) {
    return 'Très bien, merci ! Je peux vous renseigner sur les soins dentaires proposés et les informations enregistrées par le cabinet. Que souhaitez-vous savoir ?'
  }
  return 'Bonjour ! Je suis Clairon, l’assistant du cabinet dentaire. Je peux vous renseigner sur les soins proposés et les informations disponibles au cabinet. Que souhaitez-vous savoir ?'
}

// ---------- LLM Groq ----------
async function callLLM({ question, sources }) {
  const apiKey = process.env.LLM_API_KEY
  if (!apiKey) {
    const err = new Error('NO_LLM_KEY')
    err.code = 'NO_LLM_KEY'
    throw err
  }

  const apiUrl = process.env.LLM_API_URL || 'https://api.groq.com/openai/v1/chat/completions'
  const model = process.env.LLM_MODEL || 'openai/gpt-oss-20b'
  const context = sources.map((s, i) => `[${i + 1}] ${s.title}\n${s.text}`).join('\n\n')

  const res = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 500,
      messages: [
        {
          role: 'system',
          content:
            'Tu es Clairon, un assistant IA intelligent. ' +
            'Tu réponds en français, uniquement à partir du contexte fourni. ' +
            'Si le contexte est insuffisant, dis-le poliment. ' +
            'Cite tes sources avec [1], [2] quand tu utilises un document. ' +
            'Réponse concise et claire.'
        },
        { role: 'user', content: `Contexte:\n${context}\n\nQuestion: ${question}` }
      ]
    })
  })

  if (!res.ok) {
    const errorText = await res.text()
    throw new Error(`Groq API ${res.status}: ${errorText}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || null
}

// ---------- Cache health/ai ----------
const healthAiCache = { at: 0, payload: null }
const HEALTH_AI_TTL = 30_000

async function computeHealthAi() {
  const hasKey = Boolean(process.env.LLM_API_KEY)
  let status = 'no-key'
  let available = false
  if (hasKey) {
    try {
      const url = process.env.LLM_API_URL
        ? process.env.LLM_API_URL.replace('/chat/completions', '/models')
        : 'https://api.groq.com/openai/v1/models'
      const r = await fetch(url, {
        headers: { Authorization: `Bearer ${process.env.LLM_API_KEY}` },
        signal: AbortSignal.timeout(3000)
      })
      if (r.ok) { status = 'ready'; available = true }
      else if (r.status === 401 || r.status === 403) status = 'unauthorized'
      else status = 'unreachable'
    } catch {
      status = 'unreachable'
    }
  }
  return {
    provider: 'groq',
    model: process.env.LLM_MODEL || 'openai/gpt-oss-20b',
    enabled: hasKey,
    available,
    status,
    knowledgeDocuments: getKnowledgeBase().length,
    embeddingsProvider: process.env.OPENAI_API_KEY ? 'openai' : 'bm25'
  }
}

// ============================================================
// ROUTES
// ============================================================

app.get('/', (_req, res) => res.json({
  name: 'Clairon API',
  status: 'ok',
  documentation: '/api/health'
}))

// ---------- Health (public) ----------
app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'cabinet-rag', port: requestedPort }))

app.get('/api/health/ai', async (_req, res) => {
  const now = Date.now()
  if (healthAiCache.payload && now - healthAiCache.at < HEALTH_AI_TTL) {
    return res.json(healthAiCache.payload)
  }
  try {
    const payload = await computeHealthAi()
    healthAiCache.payload = payload
    healthAiCache.at = now
    res.json(payload)
  } catch (err) {
    console.error('[health/ai]', err)
    res.status(502).json({ error: 'Health check indisponible.' })
  }
})

// ---------- Auth (public) ----------
app.use('/api/auth', loginLimiter, authRouter)

// ---------- Patient (protégé, rôle patient) ----------
app.use('/api/patient', requireAuth, patientRouter)

// ============================================================
// ROUTES ADMIN (protégées)
// ============================================================
app.use('/api/patients', requireAuth, requireAdmin)
app.use('/api/appointments', requireAuth, requireAdmin)
app.use('/api/documents', requireAuth, requireAdmin)

// ---------- Patients ----------
app.get('/api/patients', (_req, res) => res.json(patients))

app.post('/api/patients', async (req, res) => {
  const { name, age, phone = '', email = '', concern = 'Consultation dentaire' } = req.body || {}
  const cleanName = typeof name === 'string' ? name.trim() : ''
  if (cleanName.length < 2 || cleanName.length > 100) {
    return res.status(400).json({ error: 'Le nom doit contenir entre 2 et 100 caractères.' })
  }
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return res.status(400).json({ error: 'L’âge doit être compris entre 0 et 120 ans.' })
  }
  if (typeof phone !== 'string' || typeof email !== 'string' ||
      typeof concern !== 'string' || concern.trim().length > 200) {
    return res.status(400).json({ error: 'Les coordonnées ou le motif sont invalides.' })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Adresse e-mail invalide.' })
  }

  const nameParts = cleanName.split(/\s+/)
  const patient = {
    id: randomUUID(),
    name: cleanName,
    initials: nameParts.slice(0, 2).map((part) => part[0].toLocaleUpperCase('fr-FR')).join(''),
    age,
    phone: phone.trim(),
    email: email.trim(),
    concern: concern.trim() || 'Consultation dentaire',
    color: '#c7d8d2'
  }
  patients.push(patient)
  syncLocals()
  await saveClinicData()
  res.status(201).json(patient)
})

app.patch('/api/patients/:id', async (req, res) => {
  const patient = patients.find((item) => item.id === req.params.id)
  if (!patient) return res.status(404).json({ error: 'Patient inconnu.' })
  const updates = req.body || {}
  const name = updates.name === undefined ? patient.name : updates.name
  const age = updates.age === undefined ? patient.age : updates.age
  const phone = updates.phone === undefined ? patient.phone : updates.phone
  const email = updates.email === undefined ? patient.email : updates.email
  const concern = updates.concern === undefined ? patient.concern : updates.concern
  if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100 ||
      !Number.isInteger(age) || age < 0 || age > 120 ||
      typeof phone !== 'string' || typeof email !== 'string' ||
      typeof concern !== 'string' || concern.trim().length > 200) {
    return res.status(400).json({ error: 'Les informations du patient sont invalides.' })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res.status(400).json({ error: 'Adresse e-mail invalide.' })
  }
  const cleanName = name.trim()
  patient.name = cleanName
  patient.initials = cleanName.split(/\s+/).slice(0, 2).map((part) => part[0].toLocaleUpperCase('fr-FR')).join('')
  patient.age = age
  patient.phone = phone.trim()
  patient.email = email.trim()
  patient.concern = concern.trim() || 'Consultation dentaire'
  syncLocals()
  await saveClinicData()
  res.json(patient)
})

app.delete('/api/patients/:id', async (req, res) => {
  const index = patients.findIndex((item) => item.id === req.params.id)
  if (index < 0) return res.status(404).json({ error: 'Patient inconnu.' })
  if (appointments.some((item) => item.patientId === req.params.id)) {
    return res.status(409).json({ error: 'Ce patient a des rendez-vous associés et ne peut pas être supprimé.' })
  }
  patients.splice(index, 1)
  syncLocals()
  await saveClinicData()
  res.status(204).end()
})

// ---------- Documents ----------
app.get('/api/documents', (_req, res) => {
  res.json(knowledgeDocuments.map((document) => ({
    ...document,
    editable: document.builtIn !== true,
    indexed: document.ragEnabled !== false
  })))
})

app.post('/api/documents', async (req, res) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : ''
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : ''
  if (title.length < 2 || title.length > 120) {
    return res.status(400).json({ error: 'Le titre doit contenir entre 2 et 120 caractères.' })
  }
  if (text.length < 10 || text.length > 20000) {
    return res.status(400).json({ error: 'Le contenu doit contenir entre 10 et 20 000 caractères.' })
  }
  const document = {
    id: randomUUID(), title, text,
    createdAt: new Date().toISOString(),
    builtIn: false, ragEnabled: true
  }
  knowledgeDocuments.push(document)
  docEmbeddings = null
  docEmbeddingsFingerprint = null
  syncLocals()
  await saveClinicData()
  res.status(201).json({ ...document, editable: true, indexed: true })
})

app.patch('/api/documents/:id', async (req, res) => {
  const doc = knowledgeDocuments.find((d) => d.id === req.params.id && d.builtIn !== true)
  if (!doc) return res.status(404).json({ error: 'Document non trouvé ou non éditable.' })
  const { title, text, ragEnabled } = req.body || {}
  if (title !== undefined) {
    if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 120) {
      return res.status(400).json({ error: 'Le titre doit contenir entre 2 et 120 caractères.' })
    }
    doc.title = title.trim()
  }
  if (text !== undefined) {
    if (typeof text !== 'string' || text.trim().length < 10 || text.trim().length > 20000) {
      return res.status(400).json({ error: 'Le contenu doit contenir entre 10 et 20 000 caractères.' })
    }
    doc.text = text.trim()
  }
  if (ragEnabled !== undefined) doc.ragEnabled = Boolean(ragEnabled)
  docEmbeddings = null
  docEmbeddingsFingerprint = null
  syncLocals()
  await saveClinicData()
  res.json({ ...doc, editable: true, indexed: doc.ragEnabled !== false })
})

app.delete('/api/documents/:id', async (req, res) => {
  const index = knowledgeDocuments.findIndex((document) =>
    document.id === req.params.id && document.builtIn !== true
  )
  if (index < 0) return res.status(404).json({ error: 'Document non trouvé ou document intégré.' })
  knowledgeDocuments.splice(index, 1)
  docEmbeddings = null
  docEmbeddingsFingerprint = null
  syncLocals()
  await saveClinicData()
  res.status(204).end()
})

// ---------- Appointments ----------
app.get('/api/appointments', (req, res) => {
  const date = req.query.date
  const result = date ? appointments.filter((item) => item.date === date) : appointments
  res.json(result.map((item) => ({
    ...item,
    patient: patients.find((patient) => patient.id === item.patientId)
  })))
})

app.post('/api/appointments', async (req, res) => {
  const {
    patientId, date, time, duration = 30,
    type = 'Consultation dentaire',
    practitioner = 'Dr. Claire Moreau',
    room = 'Cabinet 2'
  } = req.body || {}

  if (!patientId || !date || !time) {
    return res.status(400).json({ error: 'patientId, date et time sont requis.' })
  }
  if (!patients.find((p) => p.id === patientId)) {
    return res.status(404).json({ error: 'Patient inconnu.' })
  }
  if (!isValidISODate(date)) {
    return res.status(400).json({ error: 'Format date invalide (YYYY-MM-DD).' })
  }
  if (date < dateAtOffset(0)) {
    return res.status(400).json({ error: 'La date du rendez-vous ne peut pas être passée.' })
  }
  if (typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    return res.status(400).json({ error: 'Format heure invalide (HH:mm).' })
  }
  if (date === dateAtOffset(0) && time < parisTimeString()) {
    return res.status(400).json({ error: 'L’heure du rendez-vous ne peut pas être passée.' })
  }
  if (!Number.isInteger(duration) || duration < 5 || duration > 240) {
    return res.status(400).json({ error: 'La durée doit être comprise entre 5 et 240 minutes.' })
  }
  if (typeof practitioner !== 'string' || !practitioner.trim() ||
      typeof room !== 'string' || !room.trim() ||
      typeof type !== 'string' || !type.trim()) {
    return res.status(400).json({ error: 'Le motif, le praticien et le cabinet sont requis.' })
  }
  if (!appointmentTypes.has(type)) {
    return res.status(400).json({ error: 'Le motif du rendez-vous est invalide.' })
  }

  const requestedStart = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
  const requestedEnd = requestedStart + duration
  const conflict = appointments.find((a) =>
    a.date === date && a.status !== 'cancelled' &&
    (a.practitioner === practitioner || a.room === room) &&
    requestedStart < Number(a.time.slice(0, 2)) * 60 + Number(a.time.slice(3, 5)) + a.duration &&
    Number(a.time.slice(0, 2)) * 60 + Number(a.time.slice(3, 5)) < requestedEnd
  )
  if (conflict) {
    return res.status(409).json({ error: 'Créneau déjà occupé.' })
  }

  const appointment = {
    id: randomUUID(),
    patientId, date, time, duration, type, practitioner, room,
    status: 'pending'
  }
  appointments.push(appointment)
  syncLocals()
  await saveClinicData()
  res.status(201).json({
    ...appointment,
    patient: patients.find((patient) => patient.id === patientId)
  })
})

app.patch('/api/appointments/:id', async (req, res) => {
  const appointment = appointments.find((item) => item.id === req.params.id)
  if (!appointment) return res.status(404).json({ error: 'Rendez-vous introuvable.' })
  const { status } = req.body || {}
  if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Statut de rendez-vous invalide.' })
  }
  if (appointment.status === 'cancelled' && status !== 'cancelled') {
    return res.status(409).json({ error: 'Un rendez-vous annulé ne peut pas être réactivé.' })
  }
  appointment.status = status
  syncLocals()
  await saveClinicData()
  res.json({ ...appointment, patient: patients.find((patient) => patient.id === appointment.patientId) })
})

// ---------- Assistant IA (PUBLIC) ----------
const askLimiter = rateLimitInMemory({ windowMs: 60_000, max: 20 })

app.post('/api/ai/ask', askLimiter, async (req, res) => {
  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : ''
  if (!question) {
    return res.status(400).json({ error: 'La question est requise.' })
  }
  if (question.length > 2000) {
    return res.status(400).json({ error: 'La question ne peut pas dépasser 2000 caractères.' })
  }

  const t0 = Date.now()

  if (isConversational(question)) {
    return res.json({
      answer: conversationalReply(question),
      sources: [], mode: 'conversational', confidence: 1,
      intent: 'salutation', latencyMs: Date.now() - t0
    })
  }

  try {
    const { docs: sources, confidence } = await retrieveHybrid(question)

    let answer
    let mode

    if (sources.length) {
      try {
        const llmAnswer = await callLLM({ question, sources })
        if (llmAnswer) { answer = llmAnswer; mode = 'groq-rag' }
        else throw new Error('réponse vide')
      } catch (err) {
        if (err.code !== 'NO_LLM_KEY') {
          console.warn('[ask] LLM échoué, fallback:', err.message)
        }
        answer = sources[0]?.text ||
          'Je ne trouve pas cette information dans les documents du cabinet. Contactez l’équipe dentaire.'
        mode = 'retrieval-only'
      }
    } else {
      answer = 'Je ne trouve pas cette information dans les documents du cabinet. Je vous conseille de contacter l’équipe dentaire.'
      mode = 'no-answer'
    }

    res.json({
      answer,
      sources: sources.map((s) => ({
        id: s.id, title: s.title,
        score: Number(s.score.toFixed(3)),
        lexical: Number(s.lexical.toFixed(3)),
        semantic: Number(s.semantic.toFixed(3))
      })),
      mode,
      confidence: Number(confidence.toFixed(3)),
      intent: null,
      latencyMs: Date.now() - t0
    })
  } catch (err) {
    console.error('[ask] Échec du traitement de la question:', err)
    res.status(502).json({ error: 'Le service de réponse est momentanément indisponible.' })
  }
})

// ============================================================
// BOOT
// ============================================================
const server = app.listen(requestedPort, async () => {
  await initAdmin()
  console.log(`API clinique disponible sur http://localhost:${requestedPort}`)
  if (!process.env.LLM_API_KEY) {
    console.warn('[boot] LLM_API_KEY absente → /api/ai/ask sera en mode retrieval-only')
  }
})

server.on('error', (error) => {
  console.error(`[boot] Impossible de démarrer l’API sur le port ${requestedPort}:`, error.message)
  process.exit(1)
})
