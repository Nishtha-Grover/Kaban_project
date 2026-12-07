import { api } from './http.js';

export async function getMe() {
  const { data } = await api.get('/api/auth/me', {
    label: 'Check session',
    skipUnauthorizedHandler: true,
    headers: { 'Cache-Control': 'no-store' },
  });
  return data.user;
}

export async function login(username, password) {
  const { data } = await api.post(
    '/api/auth/login',
    { username: username.trim(), password },
    { label: 'Sign in', skipUnauthorizedHandler: true }
  );
  return data.user;
}

export async function register(username, password) {
  const { data } = await api.post(
    '/api/auth/register',
    { username: username.trim(), password },
    { label: 'Create account', skipUnauthorizedHandler: true }
  );
  return data.user;
}

export async function logout() {
  await api.post('/api/auth/logout', {}, { label: 'Sign out', skipUnauthorizedHandler: true });
}
