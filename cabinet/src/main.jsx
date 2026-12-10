import React from 'react'
import { createRoot } from 'react-dom/client'
import Router from './Router.jsx'
import './styles.css'
import './polish.css'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Élément racine de l’application introuvable.')
const root = import.meta.hot?.data.root || createRoot(rootElement)
if (import.meta.hot) import.meta.hot.data.root = root
root.render(<Router />)
