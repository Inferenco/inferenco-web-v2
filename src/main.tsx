import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { initI18n } from './i18n'
import { markInternalSession } from './analytics/internalTraffic'
import './index.css'
import App from './App.tsx'

// The static build seeds a crawlable PeerPush link into the HTML of mapped
// product pages. The app renders its own copy of that link, so drop the seed
// before the first paint.
document.querySelectorAll('[data-peerpush-listing]').forEach((node) => node.remove())

// Tag internal visits (?internal=1) in the analytics session and clean the
// parameter out of the address bar before the first paint.
markInternalSession()

// Await i18next before the first render: the English catalogue is eager and
// any detected non-English catalogue is loaded here, so the first paint is
// already localized and no translation key flashes.
await initI18n()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
