import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import RequireAuth from './auth/RequireAuth'
import Footer from './components/Footer/Footer'
import Navbar from './components/Navbar/Navbar'
import Dashboard from './pages/Dashboard/Dashboard'
import Learning from './pages/Learning/Learning'
import Exercises from './pages/Exercises/Exercises'
import ExerciseWorkspace from './pages/ExerciseWorkspace/ExerciseWorkspace'
import LessonDetail from './pages/LessonDetail/LessonDetail'
import AuthPage from './pages/AuthPage/AuthPage'
import Profile from './pages/Profile/Profile'
import Assessments from './pages/Assessments/Assessments'

function AppContent() {
  const location = useLocation()
  // The workspace and lesson detail pages have their own integrated layout / status footers
  const isWorkspace = location.pathname.startsWith('/exercises/')
  const isLesson = location.pathname.startsWith('/lessons')
  const isAssessmentDetail = location.pathname.startsWith('/assessments/')

  return (
    <>
      {!isAssessmentDetail && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/register') && <Navbar />}
      <Routes>
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route
          path="/profile"
          element={
            <RequireAuth reason="Sign in to view your learner profile and learning preferences.">
              <Profile />
            </RequireAuth>
          }
        />
        <Route
          path="/assessments"
          element={
            <RequireAuth reason="Sign in to take personalized assessments and view your test history.">
              <Assessments key={location.pathname} />
            </RequireAuth>
          }
        />
        <Route
          path="/assessments/:id"
          element={
            <RequireAuth reason="Sign in to open your personalized assessment.">
              <Assessments key={location.pathname} />
            </RequireAuth>
          }
        />
        <Route path="/" element={<Dashboard />} />
        <Route path="/learning" element={<Learning />} />
        <Route
          path="/lessons/:id"
          element={
            <RequireAuth reason="Sign in to open this lesson and track your progress.">
              <LessonDetail />
            </RequireAuth>
          }
        />
        <Route path="/exercises" element={<Exercises />} />
        <Route
          path="/exercises/:id"
          element={
            <RequireAuth reason="Sign in to open this coding exercise and save your submissions.">
              <ExerciseWorkspace />
            </RequireAuth>
          }
        />
        {/* Fallback: redirect unknown routes to home */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!isWorkspace && !isLesson && !isAssessmentDetail && !location.pathname.startsWith('/login') && !location.pathname.startsWith('/register') && <Footer />}
    </>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
