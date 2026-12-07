import { api } from './http.js';

export async function checkHealth() {
  const { data } = await api.get('/api/health', {
    label: 'Health check',
    skipUnauthorizedHandler: true,
    timeout: 5000,
  });
  return data;
}

export async function fetchCollectionDocuments(collection, { page = 1, limit = 10, expand = false } = {}) {
  const query = `page=${page}&limit=${limit}${expand ? '&expand=relationships' : ''}`;
  const { data } = await api.get(`/api/studio/collections/${encodeURIComponent(collection)}?${query}`, {
    label: 'Load documents',
    timeout: 8000,
  });
  return data;
}

export async function seedDemoTasks() {
  const { data } = await api.post(
    '/api/studio/seed',
    {},
    { label: 'Add demo tasks', timeout: 20000 }
  );
  return data;
}

export async function exportWorkspaceJson() {
  const response = await api.get('/api/studio/export', {
    label: 'Export workspace',
    responseType: 'blob',
    timeout: 20000,
  });
  return response.data;
}

export async function fetchStudioInsights() {
  const { data } = await api.get('/api/studio/insights', {
    label: 'Load insights',
    timeout: 8000,
  });
  return data;
}
