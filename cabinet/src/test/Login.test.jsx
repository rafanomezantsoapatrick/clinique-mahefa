import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import Login from '../Login'
describe('Login', () => {
  it('affiche le formulaire de connexion', () => {
    render(<BrowserRouter><Login onLogin={() => {}} /></BrowserRouter>)
    expect(screen.getByText('Espace équipe')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('admin@cabinet.local')).toBeInTheDocument()
  })
})
