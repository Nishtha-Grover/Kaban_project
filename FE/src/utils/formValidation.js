export function validateAuthValues(values, signup = false) {
  const errors = {};
  const username = (values.username || '').trim();
  const password = values.password || '';
  const confirmPassword = values.confirmPassword || '';

  if (!username) {
    errors.username = 'Enter your username.';
  } else if (signup && !/^[a-z0-9_-]{3,32}$/i.test(username)) {
    errors.username = 'Use 3–32 letters, numbers, underscores or hyphens.';
  }

  if (!password) {
    errors.password = 'Enter your password.';
  } else if (signup && password.length < 8) {
    errors.password = 'Use at least 8 characters for your password.';
  } else if (signup && new TextEncoder().encode(password).length > 72) {
    errors.password = 'Use no more than 72 UTF-8 bytes for your password.';
  } else if (signup && !password.trim()) {
    errors.password = 'Your password cannot contain only spaces.';
  }

  if (signup && !confirmPassword) {
    errors.confirmPassword = 'Enter your password again.';
  } else if (signup && confirmPassword !== password) {
    errors.confirmPassword = 'The passwords do not match.';
  }

  return errors;
}

export function evaluatePasswordStrength(password = '') {
  if (!password) return { score: 0, label: '', colorClass: 'bg-ink/15' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;

  const meta = [
    { label: 'Weak', colorClass: 'bg-coral' },
    { label: 'Weak', colorClass: 'bg-coral' },
    { label: 'Okay', colorClass: 'bg-tangerine' },
    { label: 'Good', colorClass: 'bg-sun' },
    { label: 'Strong', colorClass: 'bg-mint' },
  ][score];

  return { score, ...meta };
}
