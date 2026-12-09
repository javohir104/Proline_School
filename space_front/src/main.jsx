import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { LanguageProvider } from './i18n'
import { registerServiceWorker } from './utils/pwa'
import ConfirmHost from './components/ConfirmDialog'

registerServiceWorker()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <LanguageProvider>
          <App />
          <ConfirmHost />
        </LanguageProvider>
        <Toaster position="top-right" toastOptions={{ style: { background: '#0d1422', color: '#fff', border: '1px solid #1f2c47' } }} />
      </AuthProvider>
    </ThemeProvider>
  </React.StrictMode>,
)
