import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import PatientRegister from '../PatientRegister'

describe('PatientRegister', () => {
  it('affiche le titre "Créer un compte patient"', () => {
    render(
      <BrowserRouter>
        <PatientRegister />
      </BrowserRouter>
    )
    expect(screen.getByText('Créer un compte patient')).toBeInTheDocument()
  })

  it('affiche les 3 champs (nom, email, mot de passe)', () => {
    render(
      <BrowserRouter>
        <PatientRegister />
      </BrowserRouter>
    )
    expect(screen.getByPlaceholderText('Sophie Martin')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('vous@email.fr')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('6 caractères minimum')).toBeInTheDocument()
  })

  it('affiche le lien vers le login', () => {
    render(
      <BrowserRouter>
        <PatientRegister />
      </BrowserRouter>
    )
    expect(screen.getByText('Déjà un compte ? Se connecter')).toBeInTheDocument()
  })
})
