export function parseBrowserBackup(text) {
  const raw = JSON.parse(text);
  if (!raw?.tasks || typeof raw.tasks !== 'object' || Array.isArray(raw.tasks)) {
    throw new Error('Choose a FlowForge browser backup with a tasks object.');
  }
  const entries = Object.entries(raw.tasks);
  if (!entries.length || entries.length > 100) {
    throw new Error('The backup must contain 1–100 tasks.');
  }
  return entries.map(([legacyId, task]) => {
    if (!task || typeof task !== 'object' || Array.isArray(task)) {
      throw new Error('Invalid task in backup.');
    }
    return {
      legacyId,
      title: task.title,
      description: task.description ?? '',
      status: task.status ?? 'todo',
      priority: task.priority ?? 'medium',
      category: task.category ?? 'General',
      dueDate: task.dueDate ?? '',
      tags: task.tags ?? [],
      dependsOn: task.dependsOn ?? [],
    };
  });
}

export function detectLegacyBrowserKeys(username, ownerIdentity) {
  const candidates = [
    username ? `flowforge-board-${username}` : null,
    username ? `kanban-board-${username}` : null,
    ownerIdentity ? `flowforge-board-${ownerIdentity}` : null,
  ].filter(Boolean);

  const found = [];
  try {
    for (const key of [...new Set(candidates)]) {
      if (window.localStorage.getItem(key)) found.push(key);
    }
  } catch {
    return [];
  }
  return found;
}
