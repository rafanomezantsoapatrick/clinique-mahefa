import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'

const router = Router()

// Toutes les routes patient nécessitent un patient connecté
router.use(requireAuth)
router.use((req, res, next) => {
  if (req.user.role !== 'patient') {
    return res.status(403).json({ error: 'Accès réservé aux patients.' })
  }
  next()
})

// Ces routes sont branchées depuis index.js sur /api/patient
// et partagent les données globales via app.locals
router.get('/appointments', (req, res) => {
  const { appointments, patients } = req.app.locals
  const patient = patients.find((p) => p.email === req.user.email)
  if (!patient) return res.json([])
  const mine = appointments
    .filter((a) => a.patientId === patient.id)
    .map((a) => ({ ...a, patient }))
  res.json(mine)
})

router.post('/appointments', (req, res) => {
  const { date, time, type, practitioner, room } = req.body || {}
  const { appointments, patients } = req.app.locals
  const patient = patients.find((p) => p.email === req.user.email)
  if (!patient) return res.status(404).json({ error: 'Profil patient introuvable.' })

  if (!date || !time || !type) {
    return res.status(400).json({ error: 'date, time et type sont requis.' })
  }

  const appointment = {
    id: crypto.randomUUID(),
    patientId: patient.id,
    date,
    time,
    duration: 30,
    type,
    practitioner: practitioner || 'Dr. Claire Moreau',
    room: room || 'Cabinet 2',
    status: 'pending'
  }
  appointments.push(appointment)
  req.app.locals.saveClinicData()
  res.status(201).json({ ...appointment, patient })
})

export default router
