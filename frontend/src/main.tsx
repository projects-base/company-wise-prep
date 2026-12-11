import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './styles.css'
import { applyTheme, savedTheme } from './theme'
import { getTextSize } from './textSize'

applyTheme(savedTheme()) // before the first paint, so there is no flash of the wrong theme

document.documentElement.dataset.textSize = getTextSize() // likewise for the reading text size

// HashRouter: Spring only has to serve index.html at "/", no SPA fallback rules needed.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service worker registration failed', e))
  })
}
