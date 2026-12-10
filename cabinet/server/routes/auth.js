import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { randomUUID } from 'node:crypto'
import { initUsers, findUserByEmail, findUserById, createUser, publicUser } from '../data/users.js'

const router = Router()

export async function initAdmin() {
  await initUsers()
}

function setCookie(res, token) {
  res.cookie('jwt', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/'
  })
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  )
}

// ---------- Admin login ----------
router.post('/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' })
  }
  const user = findUserByEmail(email)
  if (!user || !(await bcrypt.compare(password, user.hash))) {
    return res.status(401).json({ error: 'Identifiants invalides.' })
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs. Utilisez /api/auth/patient/login.' })
  }
  setCookie(res, signToken(user))
  res.json({ ok: true, user: publicUser(user) })
})

// ---------- Patient login ----------
router.post('/patient/login', async (req, res) => {
  const { email, password } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' })
  }
  const user = findUserByEmail(email)
  if (!user || !(await bcrypt.compare(password, user.hash))) {
    return res.status(401).json({ error: 'Identifiants invalides.' })
  }
  if (user.role !== 'patient') {
    return res.status(403).json({ error: 'Compte patient requis.' })
  }
  setCookie(res, signToken(user))
  res.json({ ok: true, user: publicUser(user) })
})

// ---------- Patient register ----------
router.post('/patient/register', async (req, res) => {
  const { email, password, name } = req.body || {}
  if (!email || !password) {
    return res.status(400).json({ error: 'Email et mot de passe requis.' })
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Le mot de passe doit contenir au moins 6 caractères.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Adresse e-mail invalide.' })
  }
  try {
    const user = await createUser({ email, password, name, role: 'patient' })

    // ✅ Créer aussi le dossier patient dans patients[] (clinic-data)
    const { patients, saveClinicData } = req.app.locals
    if (patients && !patients.find((p) => p.email === user.email)) {
      const cleanName = (name || email.split('@')[0]).trim()
      const initials = cleanName
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0].toLocaleUpperCase('fr-FR'))
        .join('')
      patients.push({
        id: randomUUID(),
        name: cleanName,
        initials,
        age: 0,
        phone: '',
        email: user.email,
        concern: 'Consultation dentaire',
        color: '#c7d8d2'
      })
      await saveClinicData()
      req.app.locals.patients = patients
    }

    setCookie(res, signToken(user))
    res.status(201).json({ ok: true, user: publicUser(user) })
  } catch (err) {
    res.status(409).json({ error: err.message })
  }
})

// ---------- Logout ----------
router.post('/logout', (req, res) => {
  res.clearCookie('jwt', { path: '/' })
  res.json({ ok: true })
})

// ---------- Me ----------
router.get('/me', (req, res) => {
  const token = req.cookies?.jwt
  if (!token) return res.status(401).json({ error: 'Non authentifié.' })
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user = findUserById(payload.sub)
    if (!user) return res.status(401).json({ error: 'Utilisateur introuvable.' })
    res.json({ user: publicUser(user) })
  } catch {
    res.status(401).json({ error: 'Session invalide.' })
  }
})

export default router
