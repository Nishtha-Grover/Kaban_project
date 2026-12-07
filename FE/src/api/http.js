import axios from 'axios';

export class ApiError extends Error {
  constructor(message, { code = 'HTTP', status = 0, fields = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

let unauthorizedHandler = null;
let hasBooted = false;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === 'function' ? fn : null;
}

export function markSessionBooted() {
  hasBooted = true;
}

export const api = axios.create({
  baseURL: '/',
  withCredentials: true,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
  },
});

export const publicHttp = axios.create({
  timeout: 10000,
  headers: {
    Accept: 'application/json',
  },
});

function formatError(error) {
  if (error instanceof ApiError) return error;

  const config = error?.config || {};
  const label = config.label || 'Request';

  if (error?.code === 'ECONNABORTED' || error?.message?.toLowerCase().includes('timeout')) {
    return new ApiError(`${label} timed out. Please retry.`, { code: 'TIMEOUT', status: 0 });
  }

  if (error?.code === 'ERR_CANCELED') {
    return new ApiError(`${label} was cancelled.`, { code: 'CANCELED', status: 0 });
  }

  const response = error?.response;
  if (!response) {
    return new ApiError(`${label} could not connect. Check your connection and retry.`, {
      code: 'NETWORK',
      status: 0,
    });
  }

  const status = response.status;
  const detail = response.data && typeof response.data === 'object' ? response.data : null;
  const url = typeof config.url === 'string' ? config.url : '';

  let message =
    status === 401
      ? 'Please log in to continue.'
      : status === 403
        ? 'You do not have access to this resource.'
        : status === 429
          ? 'Too many requests. Wait a moment and retry.'
          : status === 503
            ? detail?.error?.message || 'Service is temporarily unavailable. Check MongoDB and server configuration.'
            : `${label} failed (HTTP ${status}). Please retry.`;

  let fields = null;
  const code = detail?.error?.code || 'HTTP';

  if (url.startsWith('/api/tasks') && [400, 409].includes(status)) {
    if (typeof detail?.error?.message === 'string') {
      message = detail.error.message;
    }
    if (detail?.error?.fields && typeof detail.error.fields === 'object') {
      fields = detail.error.fields;
      const joined = Object.entries(fields)
        .filter(([, value]) => typeof value === 'string')
        .map(([key, value]) => `${key}: ${value}`)
        .join(' ');
      if (joined) message += ' ' + joined;
    }
  } else if (typeof detail?.error?.message === 'string' && [400, 401, 404, 409, 413, 415, 503].includes(status)) {
    message = detail.error.message;
  }

  if (status === 401 && hasBooted && !config.skipUnauthorizedHandler && unauthorizedHandler) {
    unauthorizedHandler();
  }

  return new ApiError(message, { code, status, fields });
}

api.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(formatError(error))
);

publicHttp.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(formatError(error))
);
