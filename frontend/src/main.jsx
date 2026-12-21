import React from 'react'
import ReactDOM from 'react-dom/client'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './styles/index.css'
import './styles/app.css'
import './styles/responsive.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Toaster
      position="bottom-right"
      toastOptions={{
        style: {
          background: '#1f2229',
          color: '#f4f5f7',
          border: '1px solid #2a2e37',
          borderRadius: '12px',
          fontFamily: "'DM Sans', sans-serif",
        },
        success: { iconTheme: { primary: '#c8f560', secondary: '#0b0c0f' } },
        error: { iconTheme: { primary: '#ff5a5f', secondary: '#0b0c0f' } },
      }}
    />
  </React.StrictMode>,
)
