import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import SessionDetailsPage from './pages/SessionDetailsPage';
import StudentExamPage from './pages/StudentExamPage';

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/exam" element={<StudentExamPage />} />
      <Route path="/dashboard" element={<AdminDashboardPage />} />
      <Route path="/session/:sessionId" element={<SessionDetailsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
