import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Analytics } from '@vercel/analytics/react'
import App from './App'
import './index.css'
import './portfolio-refinement.css'
import './activity-focus.css'
import './themes.css'
import './black.css'
import { applyTheme, readTheme, THEME_STORAGE_KEY } from './lib/themes'

applyTheme(readTheme())
window.addEventListener('storage', (event) => {
  if (event.key === THEME_STORAGE_KEY || event.key === null) applyTheme(readTheme())
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
)
