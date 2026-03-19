import { Navigate, useLocation } from 'react-router-dom';
import Spinner from './Spinner';
import { useApp } from '../context/useApp';

export default function ProtectedRoute({ children }) {
  const { authReady, isAuthenticated } = useApp();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="page flex justify-center items-center" style={{ minHeight: '60vh' }}>
        <Spinner size="lg" label="Restoring your session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
