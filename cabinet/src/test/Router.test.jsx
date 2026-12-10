import { render, screen, waitFor } from '@testing-library/react'
import Router from '../Router'

// Mock global.fetch pour /auth/me
beforeEach(() => {
  global.fetch = vi.fn(() =>
    Promise.resolve({
      ok: false,
      json: () => Promise.resolve({ error: 'Non authentifié' }),
    })
  )
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Router', () => {
  it('redirige vers /login quand on ouvre /', async () => {
    window.history.pushState({}, '', '/')
    render(<Router />)

    await waitFor(() => {
      expect(screen.getByText('Espace équipe')).toBeInTheDocument()
    })
  })

  it('affiche la page patient login sur /patient/login', async () => {
    window.history.pushState({}, '', '/patient/login')
    render(<Router />)

    await waitFor(() => {
      expect(screen.getByText('Espace patient')).toBeInTheDocument()
    })
  })

  it('affiche la page patient register sur /patient/register', async () => {
    window.history.pushState({}, '', '/patient/register')
    render(<Router />)

    await waitFor(() => {
      expect(screen.getByText('Créer un compte patient')).toBeInTheDocument()
    })
  })
})
