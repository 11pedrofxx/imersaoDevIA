import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PersonalCodePage from './pages/PersonalCodePage'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/codigo-personal" element={<PersonalCodePage />} />

          {/* Dashboard Routes (futuro) */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredRole="personal">
                <div>Dashboard Personal (em construção)</div>
              </ProtectedRoute>
            }
          />

          <Route
            path="/treinos"
            element={
              <ProtectedRoute requiredRole="student">
                <div>Treinos do Aluno (em construção)</div>
              </ProtectedRoute>
            }
          />

          {/* Home */}
          <Route path="/" element={<Navigate to="/login" replace />} />

          {/* 404 */}
          <Route path="*" element={<div>Página não encontrada</div>} />
        </Routes>
      </AuthProvider>
    </Router>
  )
}

export default App
