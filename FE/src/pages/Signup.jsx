import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Input, PasswordInput } from '../components/ui/FormControls.jsx';
import { AlertIcon, ArrowRightIcon, CheckIcon } from '../components/ui/Icons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { evaluatePasswordStrength, validateAuthValues } from '../utils/formValidation.js';

export default function Signup() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [succeeded, setSucceeded] = useState(false);
  const [floMood, setFloMood] = useState('idle');

  // ℹ core React (not a new library): useRef manages post-signup navigation timeout cleanup.
  const timerRef = useRef(0);

  useEffect(() => {
    document.title = 'Create Account · FlowForge';
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const clearError = (name) => {
    setServerError('');
    setFieldErrors((prev) => (prev[name] ? { ...prev, [name]: '' } : prev));
  };

  const strength = evaluatePasswordStrength(password);
  const rules = [
    {
      label: '3–32 letters, numbers, _ or -',
      ok: /^[a-z0-9_-]{3,32}$/i.test(username.trim()),
    },
    {
      label: '8+ characters',
      ok: password.length >= 8 && Boolean(password.trim()),
    },
    {
      label: 'Passwords match',
      ok: Boolean(password) && confirmPassword === password,
    },
  ];

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || succeeded) return;
    setServerError('');

    const errors = validateAuthValues({ username, password, confirmPassword }, true);
    setFieldErrors(errors);
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      const idMap = {
        username: 'signup-username',
        password: 'signup-password',
        confirmPassword: 'signup-confirm',
      };
      document.getElementById(idMap[firstKey])?.focus();
      return;
    }

    setSubmitting(true);
    const result = await register(username, password);
    setSubmitting(false);

    if (result.success) {
      setSucceeded(true);
      setFloMood('happy');
      timerRef.current = window.setTimeout(() => {
        navigate('/welcome', { replace: true });
      }, 400);
      return;
    }

    setPassword('');
    setConfirmPassword('');
    setFloMood('worried');
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setFloMood('idle'), 1200);

    if (result.code === 'USERNAME_TAKEN') {
      setFieldErrors((prev) => ({ ...prev, username: result.error }));
      document.getElementById('signup-username')?.focus();
    } else {
      setServerError(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <AuthLayout
      headline="Your tasks, finally in the right order."
      eyebrow="LET'S GET YOU SETTLED IN"
      title="Make your account"
      subtitle="Free to start. Your board, dependency graph, and files stay synced."
      floMood={floMood}
      footerLink={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-extrabold text-grape hover:underline">
            Log in →
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <div style={{ animation: 'rise-in 420ms var(--ease-expo) 40ms both' }}>
          <Input
            id="signup-username"
            name="username"
            label="Choose a username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              clearError('username');
            }}
            error={fieldErrors.username}
            help="3–32 letters, numbers, underscores or hyphens."
            placeholder="e.g. vaishnavi"
            autoComplete="username"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <div style={{ animation: 'rise-in 420ms var(--ease-expo) 110ms both' }}>
          <PasswordInput
            id="signup-password"
            name="password"
            label="Create a password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearError('password');
            }}
            error={fieldErrors.password}
            help="At least 8 characters; up to 72 UTF-8 bytes."
            placeholder="Enter your password"
            autoComplete="new-password"
          />

          {/* 4-segment strength meter */}
          <div className="mt-2.5 flex items-center gap-2">
            <div className="flex flex-1 gap-1.5" aria-hidden="true">
              {[0, 1, 2, 3].map((idx) => (
                <div key={idx} className="h-1.5 flex-1 overflow-hidden rounded-[3px] bg-ink/12">
                  <div
                    className={`h-full origin-left transition-transform duration-240 ${
                      idx < strength.score ? strength.colorClass : 'bg-transparent'
                    }`}
                    style={{ transform: idx < strength.score ? 'scaleX(1)' : 'scaleX(0)' }}
                  />
                </div>
              ))}
            </div>
            {strength.label && (
              <span className="text-[12px] font-extrabold text-ink-2">{strength.label}</span>
            )}
          </div>
        </div>

        <div style={{ animation: 'rise-in 420ms var(--ease-expo) 180ms both' }}>
          <PasswordInput
            id="signup-confirm"
            name="confirmPassword"
            label="Confirm your password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              clearError('confirmPassword');
            }}
            error={fieldErrors.confirmPassword}
            placeholder="Enter your password again"
            autoComplete="new-password"
          />
        </div>

        {/* Live 3-row checklist */}
        <ul className="space-y-1.5 rounded-[14px] border-2 border-ink/15 bg-cream-2/60 p-3">
          {rules.map((rule) => (
            <li key={rule.label} className="flex items-center gap-2 text-[13px] font-semibold text-ink-2">
              <span
                aria-hidden="true"
                className={`inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink transition-colors duration-200 ${
                  rule.ok ? 'bg-mint text-ink animate-[pop-in_240ms_var(--ease-spring)]' : 'bg-paper text-transparent'
                }`}
              >
                <CheckIcon size={11} />
              </span>
              <span className={rule.ok ? 'text-ink font-bold' : ''}>{rule.label}</span>
            </li>
          ))}
        </ul>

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
              ? 'Account created!'
              : 'Create my account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
