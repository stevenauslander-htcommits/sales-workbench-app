import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import SalesWorkbench from './SalesWorkbench.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SalesWorkbench />
  </StrictMode>,
)
