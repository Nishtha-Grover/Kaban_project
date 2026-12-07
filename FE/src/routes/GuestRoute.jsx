import { Navigate, Outlet } from 'react-router-dom';
import { SplashScreen } from '../components/ui/SplashScreen.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function GuestRoute() {
  const { status, needsOnboarding } = useAuth();

  if (status === 'loading') {
    return <SplashScreen />;
  }

  if (status === 'authed') {
    return <Navigate to={needsOnboarding ? '/welcome' : '/workspace/dashboard'} replace />;
  }

  return <Outlet />;
}
