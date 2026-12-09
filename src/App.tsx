import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import WorkspaceLayout from './components/layout/WorkspaceLayout.tsx';
import { ProtectedRoute } from './components/ui/Primitives.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages.tsx';
import LandingPage from './pages/LandingPage.tsx';
import AcademicsPage from './pages/app/AcademicsPage.tsx';
import AttendancePage from './pages/app/AttendancePage.tsx';
import CommunicationPage from './pages/app/CommunicationPage.tsx';
import DashboardPage from './pages/app/DashboardPage.tsx';
import DepartmentsPage from './pages/app/DepartmentsPage.tsx';
import InterventionsPage from './pages/app/InterventionsPage.tsx';
import PlacementPage from './pages/app/PlacementPage.tsx';
import PortfolioPage from './pages/app/PortfolioPage.tsx';
import StudentsPage from './pages/app/StudentsPage.tsx';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <DashboardPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/students"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <StudentsPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/attendance"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <AttendancePage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/academics"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <AcademicsPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/portfolio"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <PortfolioPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/communications"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <CommunicationPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/departments"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <DepartmentsPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/interventions"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <InterventionsPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/app/placement"
              element={
                <ProtectedRoute>
                  <WorkspaceLayout>
                    <PlacementPage />
                  </WorkspaceLayout>
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
