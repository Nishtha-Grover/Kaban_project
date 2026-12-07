import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as authApi from '../api/authApi.js';
import { markSessionBooted, setUnauthorizedHandler } from '../api/http.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [status, setStatus] = useState('loading');
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [checkingSession, setCheckingSession] = useState(false);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();

  // ℹ core React (not a new library): useRef avoids stale location/status inside window event handlers.
  const locationRef = useRef(location);
  locationRef.current = location;
  // ℹ core React (not a new library): useRef avoids duplicate concurrent /me checks on visibilitychange.
  const checkingRef = useRef(false);
  // ℹ core React (not a new library): useRef tracks the authenticated user ID for session-switch detection.
  const userIdRef = useRef(null);
  userIdRef.current = user?.id || null;

  // ℹ core React (not a new library): useCallback keeps session bootstrap reusable from error retry buttons.
  const refresh = useCallback(async ({ withMinSplash = false } = {}) => {
    setStatus('loading');
    setError('');
    const started = Date.now();
    try {
      const me = await authApi.getMe();
      if (withMinSplash) {
        const wait = Math.max(0, 400 - (Date.now() - started));
        if (wait) await new Promise((r) => setTimeout(r, wait));
      }
      setUser(me);
      setStatus('authed');
      markSessionBooted();
      return me;
    } catch (err) {
      if (withMinSplash) {
        const wait = Math.max(0, 400 - (Date.now() - started));
        if (wait) await new Promise((r) => setTimeout(r, wait));
      }
      if (err.status === 401) {
        setUser(null);
        setStatus('guest');
        markSessionBooted();
        return null;
      }
      setUser(null);
      setError(err.message || 'Could not verify your session.');
      setStatus('error');
      markSessionBooted();
      return null;
    }
  }, []);

  useEffect(() => {
    refresh({ withMinSplash: true });
  }, [refresh]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!userIdRef.current) return;
      setUser(null);
      setStatus('guest');
      toast({
        type: 'warn',
        title: 'Session expired',
        message: 'Please log in again to keep going.',
      });
      navigate('/login', {
        replace: true,
        state: { from: locationRef.current.pathname + locationRef.current.search },
      });
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate, toast]);

  // Port of legacy watchSession: re-check /me on pageshow & visibilitychange while authed.
  useEffect(() => {
    if (status !== 'authed' || !user?.id) return;
    const expectedId = user.id;

    const verify = async () => {
      if (checkingRef.current || document.visibilityState === 'hidden') return;
      checkingRef.current = true;
      setCheckingSession(true);
      try {
        const nextUser = await authApi.getMe();
        if (!nextUser || nextUser.id !== expectedId) {
          setUser(nextUser);
          setStatus(nextUser ? 'authed' : 'guest');
          if (!nextUser) {
            navigate('/login', {
              replace: true,
              state: { from: locationRef.current.pathname + locationRef.current.search },
            });
          } else {
            navigate('/workspace/dashboard', { replace: true });
          }
        }
      } catch (err) {
        if (err.status === 401) {
          setUser(null);
          setStatus('guest');
          toast({
            type: 'warn',
            title: 'Session expired',
            message: 'Please log in again to keep going.',
          });
          navigate('/login', {
            replace: true,
            state: { from: locationRef.current.pathname + locationRef.current.search },
          });
        }
      } finally {
        checkingRef.current = false;
        setCheckingSession(false);
      }
    };

    window.addEventListener('pageshow', verify);
    document.addEventListener('visibilitychange', verify);
    return () => {
      window.removeEventListener('pageshow', verify);
      document.removeEventListener('visibilitychange', verify);
    };
  }, [status, user?.id, navigate, toast]);

  // ℹ core React (not a new library): useCallback keeps login action identity stable across auth forms.
  const login = useCallback(async (username, password) => {
    try {
      const loggedInUser = await authApi.login(username, password);
      setUser(loggedInUser);
      setStatus('authed');
      setError('');
      return { success: true, user: loggedInUser };
    } catch (err) {
      return { success: false, error: err.message, code: err.code };
    }
  }, []);

  // ℹ core React (not a new library): useCallback keeps onboarding flag clearing stable across consumers.
  const clearNeedsOnboarding = useCallback(() => {
    setNeedsOnboarding(false);
  }, []);

  // ℹ core React (not a new library): useCallback keeps register action identity stable for Signup.
  const register = useCallback(async (username, password) => {
    try {
      await authApi.register(username, password);
    } catch (err) {
      return { success: false, error: err.message, code: err.code };
    }
    setNeedsOnboarding(true);
    const loginResult = await login(username, password);
    if (!loginResult.success) {
      setNeedsOnboarding(false);
      return {
        success: false,
        error: `Account created. Please sign in: ${loginResult.error}`,
        code: 'POST_REGISTER_LOGIN_FAILED',
      };
    }
    return loginResult;
  }, [login]);

  // ℹ core React (not a new library): useCallback keeps logout action identity stable across sidebar/palette.
  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setNeedsOnboarding(false);
    setStatus('guest');
    navigate('/');
  }, [navigate]);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        error,
        checkingSession,
        needsOnboarding,
        clearNeedsOnboarding,
        login,
        register,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider.');
  return ctx;
}
