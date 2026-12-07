import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { SplashScreen } from '../components/ui/SplashScreen.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute() {
  const { status, error, refresh } = useAuth();
  const location = useLocation();

  if (status === 'loading') {
    return <SplashScreen />;
  }

  if (status === 'error') {
    return (
      <main className="flex min-h-[100svh] items-center justify-center px-6 py-12">
        <Card className="max-w-[440px] text-center">
          <div className="flex justify-center">
            <Flo size={96} mood="worried" />
          </div>
          <h1 className="t-h2 mt-4">Could not reach your workspace</h1>
          <p className="t-body mt-2 text-ink-2">{error}</p>
          <div className="mt-6 flex justify-center">
            <Button onClick={() => refresh({ withMinSplash: false })}>Try again</Button>
          </div>
        </Card>
      </main>
    );
  }

  if (status === 'guest') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  return <Outlet />;
}
