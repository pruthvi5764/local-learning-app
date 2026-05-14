import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async';
import './index.css'
import App from './App.tsx'
import { registerServiceWorker } from './lib/pwa/registerServiceWorker'
import { setupNativeShell } from './lib/native/nativeBoot'
import { AppErrorBoundary } from './components/AppErrorBoundary'

registerServiceWorker();
void setupNativeShell();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
    </HelmetProvider>
  </StrictMode>,
)
