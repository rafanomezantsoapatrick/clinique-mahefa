import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const usersPath = process.env.CLINIC_USERS_PATH
  ? path.resolve(process.env.CLINIC_USERS_PATH)
  : path.join(__dirname, '..', '..', 'data', 'users.json')

let users = []

export async function initUsers() {
  if (fs.existsSync(usersPath)) {
    try { users = JSON.parse(fs.readFileSync(usersPath, 'utf8')) } catch { users = [] }
  }
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@cabinet.local'
  const adminPassword = process.env.ADMIN_PASSWORD || 'change-me-now'
  if (!users.find((u) => u.email === adminEmail)) {
    const hash = await bcrypt.hash(adminPassword, 10)
    users.push({
      id: randomUUID(),
      email: adminEmail,
      hash,
      role: 'admin',
      name: 'Administrateur',
      createdAt: new Date().toISOString()
    })
    saveUsers()
  }
  console.log(`[users] ${users.length} utilisateur(s) chargé(s)`)
}

export function saveUsers() {
  fs.mkdirSync(path.dirname(usersPath), { recursive: true, mode: 0o700 })
  fs.writeFileSync(usersPath, JSON.stringify(users, null, 2), { mode: 0o600 })
}

export function findUserByEmail(email) {
  return users.find((u) => u.email === email.toLowerCase().trim())
}

export function findUserById(id) {
  return users.find((u) => u.id === id)
}

export async function createUser({ email, password, name, role = 'patient' }) {
  const cleanEmail = email.toLowerCase().trim()
  if (findUserByEmail(cleanEmail)) {
    throw new Error('Cet email est déjà utilisé.')
  }
  if (!['admin', 'staff', 'patient'].includes(role)) {
    throw new Error('Rôle invalide.')
  }
  const hash = await bcrypt.hash(password, 10)
  const user = {
    id: randomUUID(),
    email: cleanEmail,
    hash,
    role,
    name: name || cleanEmail.split('@')[0],
    createdAt: new Date().toISOString()
  }
  users.push(user)
  saveUsers()
  return user
}

export function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name, role: user.role }
}
