import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import LandingPage from './pages/LandingPage';
import UploadPage from './pages/UploadPage';
import SessionPage from './pages/SessionPage';
import ResultsPage from './pages/ResultsPage';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import AIInterviewPage from './pages/AIInterviewPage';
import GroupDiscussionPage from './pages/GroupDiscussionPage';
import LegalPage from './pages/LegalPage';
import ProtectedRoute from './components/ProtectedRoute';
import './index.css';

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route
            path="/upload"
            element={(
              <ProtectedRoute>
                <UploadPage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/session/:sessionId"
            element={(
              <ProtectedRoute>
                <SessionPage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/results/:sessionId"
            element={(
              <ProtectedRoute>
                <ResultsPage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/dashboard"
            element={(
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            )}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/ai-interview"
            element={(
              <ProtectedRoute>
                <AIInterviewPage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/group-discussion"
            element={(
              <ProtectedRoute>
                <GroupDiscussionPage />
              </ProtectedRoute>
            )}
          />
          <Route path="/terms" element={<LegalPage />} />
          <Route path="/privacy" element={<LegalPage />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
