import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrandsPage } from './components/BrandsPage'
import './styles/fonts.css'
import './styles/globals.css'
import './styles/brands.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrandsPage />
  </StrictMode>,
)
