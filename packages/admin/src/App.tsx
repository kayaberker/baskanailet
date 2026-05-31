import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/shared/ProtectedRoute';
import { AdminRoute } from '@/components/shared/AdminRoute';
import { AppShell } from '@/components/layout/AppShell';
import LoginPage from '@/pages/LoginPage';
import UnauthorizedPage from '@/pages/UnauthorizedPage';
import ModerationPage from '@/pages/ModerationPage';
import DashboardPage from '@/pages/DashboardPage';
import UsersPage from '@/pages/UsersPage';
import FilterLogsPage from '@/pages/FilterLogsPage';
import CitySettingsPage from '@/pages/CitySettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppShell>
              <Routes>
                <Route path="/" element={<Navigate to="/moderation" replace />} />
                <Route path="/moderation" element={<ModerationPage />} />
                <Route path="/dashboard" element={<AdminRoute><DashboardPage /></AdminRoute>} />
                <Route path="/users" element={<AdminRoute><UsersPage /></AdminRoute>} />
                <Route path="/filter-logs" element={<AdminRoute><FilterLogsPage /></AdminRoute>} />
                <Route path="/city-settings" element={<AdminRoute><CitySettingsPage /></AdminRoute>} />
              </Routes>
            </AppShell>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
