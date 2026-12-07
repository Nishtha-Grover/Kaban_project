import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, PasswordInput } from '../components/ui/FormControls.jsx';
import { AlertIcon, ArrowRightIcon, CheckIcon } from '../components/ui/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { validateAuthValues } from '../utils/formValidation.js';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/workspace/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [floMood, setFloMood] = useState('idle');

  // ℹ core React (not a new library): useRef tracks the navigation/mood timeout for cleanup.
  const timerRef = useRef(0);

  useEffect(() => {
    document.title = 'Log In · FlowForge';
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const clearError = (name) => {
    setServerError('');
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || succeeded) return;
    setServerError('');

    const errors = validateAuthValues({ username, password }, false);
    setFieldErrors(errors);
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      if (firstKey === 'username') document.getElementById('login-username')?.focus();
      if (firstKey === 'password') document.getElementById('login-password')?.focus();
      return;
    }

    setSubmitting(true);
    const result = await login(username, password);
    setSubmitting(false);

    if (result.success) {
      setSucceeded(true);
      setFloMood('happy');
      timerRef.current = window.setTimeout(() => {
        navigate(from, { replace: true });
      }, 400);
      return;
    }

    // Legacy parity: keep username, clear password on failure, Flo looks worried briefly.
    setPassword('');
    setServerError(result.error || 'Authentication failed. Please try again.');
    setFloMood('worried');
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setFloMood('idle'), 1200);
  };

  return (
    <AuthLayout
      headline="Welcome back. Your next step is waiting."
      eyebrow="GOOD TO HAVE YOU BACK"
      title="Good to see you again"
      subtitle="Log in and pick up right where your board left off."
      floMood={floMood}
      footerLink={
        <>
          New here?{' '}
          <Link to="/signup" className="font-extrabold text-grape hover:underline">
            Create an account →
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div style={{ animation: 'rise-in 420ms var(--ease-expo) 40ms both' }}>
          <Input
            id="login-username"
            name="username"
            label="Username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearError('username');
            }}
            error={fieldErrors.username}
            placeholder="Enter username"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <div style={{ animation: 'rise-in 420ms var(--ease-expo) 110ms both' }}>
          <PasswordInput
            id="login-password"
            name="password"
            label="Password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError('password');
            }}
            error={fieldErrors.password}
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </div>

        {serverError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-[14px] border-2 border-coral bg-coral-100 px-4 py-3 text-[14px] font-bold text-coral-700 animate-[shake_360ms_var(--ease-expo)]"
          >
            <AlertIcon size={18} />
            <span>{serverError}</span>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          variant={succeeded ? 'success' : 'primary'}
          loading={submitting}
          className="w-full"
          trailingIcon={succeeded ? <CheckIcon size={20} /> : <ArrowRightIcon size={18} />}
        >
          {submitting
            ? 'Opening your workspace…'
            : succeeded
              ? 'Signed in!'
              : 'Open my workspace'}
        </Button>
      </form>
    </AuthLayout>
  );
}
