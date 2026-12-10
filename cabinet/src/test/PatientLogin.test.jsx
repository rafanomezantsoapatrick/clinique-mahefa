import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import PatientLogin from '../PatientLogin'

describe('PatientLogin', () => {
  it('affiche le titre "Espace patient"', () => {
    render(
      <BrowserRouter>
        <PatientLogin />
      </BrowserRouter>
    )
    expect(screen.getByText('Espace patient')).toBeInTheDocument()
  })

  it('affiche les champs email et mot de passe', () => {
    render(
      <BrowserRouter>
        <PatientLogin />
      </BrowserRouter>
    )
    expect(screen.getByPlaceholderText('vous@email.fr')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument()
  })

  it('affiche un lien vers l\'inscription', () => {
    render(
      <BrowserRouter>
        <PatientLogin />
      </BrowserRouter>
    )
    expect(screen.getByText('Pas encore de compte ? Créer un compte patient')).toBeInTheDocument()
  })
})
