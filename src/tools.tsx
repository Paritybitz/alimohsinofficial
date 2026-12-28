import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ToolsPage } from './components/ToolsPage'
import './styles/fonts.css'
import './styles/globals.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToolsPage />
  </StrictMode>,
)
