import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import './index.css'

// Polyfill an toàn chống lỗi reading 'startTime' khi PerformanceObserver của DevTools quét entry rỗng
if (typeof window !== 'undefined' && window.performance && typeof window.performance.getEntriesByType === 'function') {
  try {
    const origGetEntriesByType = window.performance.getEntriesByType.bind(window.performance)
    window.performance.getEntriesByType = function (type) {
      const list = origGetEntriesByType(type) || []
      if (type === 'navigation' && list.length === 0) {
        return [{ startTime: 0, duration: 0, entryType: 'navigation', name: window.location.href }]
      }
      return list.filter(Boolean)
    }
  } catch (e) {
    // Bỏ qua nếu môi trường không cho phép can thiệp
  }
}

if (!('startViewTransition' in document)) {
  document.documentElement.classList.add('no-view-transitions')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary scope="global" homePath="/">
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)