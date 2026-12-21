import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import PersonalCodePage from './pages/PersonalCodePage'
import DashboardPage from './pages/DashboardPage'
import CreateWorkoutPage from './pages/CreateWorkoutPage'
import EditWorkoutPage from './pages/EditWorkoutPage'
import MyPersonalsPage from './pages/MyPersonalsPage'
import StudentDashboardPage from './pages/StudentDashboardPage'
import StudentWorkoutPage from './pages/StudentWorkoutPage'
import ExecuteWorkoutPage from './pages/ExecuteWorkoutPage'
import WorkoutSummaryPage from './pages/WorkoutSummaryPage'
import MyRecordsPage from './pages/MyRecordsPage'
import HistoryPage from './pages/HistoryPage'
import RecordDetailsPage from './pages/RecordDetailsPage'
import ProfilePage from './pages/ProfilePage'
import NotificationsPage from './pages/NotificationsPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import EvolutionPage from './pages/EvolutionPage'
import ReportsPage from './pages/ReportsPage'
import StudentReportPage from './pages/StudentReportPage'
import StudentsPage from './pages/StudentsPage'
import StudentDetailPage from './pages/StudentDetailPage'
import CodesPage from './pages/CodesPage'
import InvitePage from './pages/InvitePage'

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/esqueci-senha" element={<ForgotPasswordPage />} />
          <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
          <Route path="/codigo-personal" element={<PersonalCodePage />} />

          {/* Personal Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredRole="personal">
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/treinos/novo"
            element={
              <ProtectedRoute requiredRole="personal">
                <CreateWorkoutPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/treinos/:id"
            element={
              <ProtectedRoute requiredRole="personal">
                <EditWorkoutPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/codigos"
            element={
              <ProtectedRoute requiredRole="personal">
                <CodesPage />
              </ProtectedRoute>
            }
          />

          <Route path="/convite/:codigo" element={<InvitePage />} />

          <Route
            path="/alunos"
            element={
              <ProtectedRoute requiredRole="personal">
                <StudentsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/alunos/:studentId"
            element={
              <ProtectedRoute requiredRole="personal">
                <StudentDetailPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/relatorios"
            element={
              <ProtectedRoute requiredRole="personal">
                <ReportsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/relatorios/alunos/:studentId"
            element={
              <ProtectedRoute requiredRole="personal">
                <StudentReportPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/evolucao"
            element={
              <ProtectedRoute requiredRole="student">
                <EvolutionPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/treinos"
            element={
              <ProtectedRoute requiredRole="student">
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/meus-treinos/:id"
            element={
              <ProtectedRoute requiredRole="student">
                <StudentWorkoutPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/meus-treinos/:id/executar"
            element={
              <ProtectedRoute requiredRole="student">
                <ExecuteWorkoutPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/execucoes/:executionId/resumo"
            element={
              <ProtectedRoute requiredRole="student">
                <WorkoutSummaryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/records/:exerciseId"
            element={
              <ProtectedRoute requiredRole="student">
                <RecordDetailsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/notificacoes"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/perfil"
            element={
              <ProtectedRoute requiredRole="student">
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/historico"
            element={
              <ProtectedRoute requiredRole="student">
                <HistoryPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/records"
            element={
              <ProtectedRoute requiredRole="student">
                <MyRecordsPage />
              </ProtectedRoute>
            }
          />

          <Route
            path="/meus-personals"
            element={
              <ProtectedRoute requiredRole="student">
                <MyPersonalsPage />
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
