import { api } from './http.js';

const FIELDS = ['title', 'description', 'priority', 'category', 'dueDate', 'tags', 'dependsOn'];

function buildPayload(task, update = false) {
  return Object.fromEntries(
    [...FIELDS, ...(update ? ['status'] : [])]
      .filter((key) => task[key] !== undefined)
      .map((key) => [key, task[key]])
  );
}

function assertTarget(task) {
  if (!/^[a-f0-9]{24}$/i.test(task?.id || '') || !Number.isSafeInteger(task.version) || task.version < 0) {
    throw new Error('Reload this task before changing it; its database ID or version is missing.');
  }
  return `/api/tasks/${task.id}`;
}

export async function loadHistory() {
  const { data } = await api.get('/api/tasks/history', { label: 'Load board history' });
  return data;
}

export async function loadDatabaseTasks() {
  const tasks = new Map();
  for (let page = 1; page <= 1000; page++) {
    const { data } = await api.get(`/api/tasks?page=${page}&limit=100`, { label: 'Load tasks' });
    if (!Array.isArray(data?.tasks) || data.page !== page || !Number.isSafeInteger(data.totalPages)) {
      throw new Error('The server returned an invalid task list. Reload before editing.');
    }
    for (const task of data.tasks) {
      assertTarget(task);
      tasks.set(task.id, task);
    }
    if (page >= data.totalPages) return [...tasks.values()];
  }
  throw new Error('This workspace is too large to load completely. No partial board was loaded.');
}

export async function loadActivities() {
  const { data } = await api.get('/api/studio/collections/activities?limit=50', {
    label: 'Load activity',
  });
  return Array.isArray(data?.documents) ? data.documents : [];
}

export async function createDatabaseTask(task) {
  const { data } = await api.post('/api/tasks', buildPayload(task), { label: 'Create task' });
  assertTarget(data.task);
  return data.task;
}

export async function updateDatabaseTask(task, changes) {
  const { data } = await api.patch(
    assertTarget(task),
    { ...buildPayload(changes, true), version: task.version },
    { label: 'Save task' }
  );
  assertTarget(data.task);
  return data.task;
}

export async function deleteDatabaseTask(task) {
  await api.delete(assertTarget(task), {
    data: { version: task.version },
    label: 'Delete task',
  });
}

export async function importLibraryTasks(tasks) {
  const { data } = await api.post(
    '/api/tasks/import-library',
    { tasks },
    { label: 'Import library', timeout: 30000 }
  );
  return data.imported;
}

export async function importBrowserTasks(tasks) {
  const { data } = await api.post(
    '/api/tasks/import-browser',
    { tasks },
    { label: 'Import browser tasks', timeout: 30000 }
  );
  return data;
}

export async function undoBoardAction(revision) {
  const { data } = await api.post(
    '/api/tasks/undo',
    { revision },
    { label: 'Undo action', timeout: 30000 }
  );
  return data;
}

export async function resetDatabaseBoard(revision) {
  const { data } = await api.post(
    '/api/tasks/reset',
    { revision },
    { label: 'Reset board', timeout: 30000 }
  );
  return data;
}
