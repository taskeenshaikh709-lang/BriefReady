import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import WorkspacePage from './pages/WorkspacePage';
import NewAnalysisPage from './pages/NewAnalysisPage';
import AnalysisResultsPage from './pages/AnalysisResultsPage';
import ProjectBriefPage from './pages/ProjectBriefPage';
import MyProjectsPage from './pages/MyProjectsPage';
import SettingsPage from './pages/SettingsPage';
import HelpAboutPage from './pages/HelpAboutPage';
import Toast from './components/Toast';
import { applyTheme, loadTheme } from './utils/constants';

export default function App() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    applyTheme(loadTheme());
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4000);
  };

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage showToast={showToast} />} />
          <Route path="/register" element={<RegisterPage showToast={showToast} />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage showToast={showToast} />} />

          <Route
            element={
              <ProtectedRoute>
                <AppLayout toast={toast} clearToast={() => setToast(null)} />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage showToast={showToast} />} />
            <Route path="/workspace" element={<WorkspacePage showToast={showToast} />} />
            <Route path="/new-analysis" element={<NewAnalysisPage showToast={showToast} />} />
            <Route
              path="/projects/:id/analysis"
              element={<AnalysisResultsPage showToast={showToast} />}
            />
            <Route path="/projects/:id/brief" element={<ProjectBriefPage showToast={showToast} />} />
            <Route path="/projects" element={<MyProjectsPage showToast={showToast} />} />
            <Route path="/settings" element={<SettingsPage showToast={showToast} />} />
            <Route path="/help" element={<HelpAboutPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toast toast={toast} onClose={() => setToast(null)} />
      </BrowserRouter>
    </AuthProvider>
  );
}
