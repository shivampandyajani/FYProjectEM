import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import DashboardLayout from './components/DashboardLayout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/manager/OverviewPage';
import DirectoryPage from './pages/manager/DirectoryPage';
import PerformancePage from './pages/manager/PerformancePage';
import AttritionPage from './pages/manager/AttritionPage';
import MLInsightsPage from './pages/manager/MLInsightsPage';
import WorkforcePage from './pages/manager/WorkforcePage';
import CompensationPage from './pages/manager/CompensationPage';
import LeaderboardPage from './pages/LeaderboardPage';
import MyPerformancePage from './pages/employee/MyPerformancePage';
import EmployeeProfilePage from './pages/EmployeeProfilePage';

function ProtectedRoute({ children, requireManager = false }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/" replace />;
  if (requireManager && user.role !== 'manager') return <Navigate to="/my-performance" replace />;
  return children;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return null;

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'manager' ? '/dashboard' : '/my-performance'} replace /> : <LoginPage />} />
      <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<ProtectedRoute requireManager><OverviewPage /></ProtectedRoute>} />
        <Route path="/directory" element={<ProtectedRoute requireManager><DirectoryPage /></ProtectedRoute>} />
        <Route path="/performance" element={<ProtectedRoute requireManager><PerformancePage /></ProtectedRoute>} />
        <Route path="/attrition" element={<ProtectedRoute requireManager><AttritionPage /></ProtectedRoute>} />
        <Route path="/workforce" element={<ProtectedRoute requireManager><WorkforcePage /></ProtectedRoute>} />
        <Route path="/compensation" element={<ProtectedRoute requireManager><CompensationPage /></ProtectedRoute>} />
        <Route path="/ml-insights" element={<ProtectedRoute><MLInsightsPage /></ProtectedRoute>} />
        <Route path="/leaderboard" element={<ProtectedRoute><LeaderboardPage /></ProtectedRoute>} />
        <Route path="/my-performance" element={<ProtectedRoute><MyPerformancePage /></ProtectedRoute>} />
        <Route path="/employee/:id" element={<ProtectedRoute><EmployeeProfilePage /></ProtectedRoute>} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
