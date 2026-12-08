export function wouldCreateCycle(tasks, taskId, dependencyId) {
  if (taskId === dependencyId) {
    return [taskId, taskId];
  }

  const visited = new Set([dependencyId]);
  const parent = new Map();
  const stack = [dependencyId];

  while (stack.length) {
    const currentId = stack.pop();
    if (currentId === taskId) {
      const path = [];
      let cursor = currentId;
      while (cursor !== undefined) {
        path.push(cursor);
        cursor = parent.get(cursor);
      }
      return path.reverse();
    }
    const current = Object.hasOwn(tasks, currentId) ? tasks[currentId] : null;
    const dependencies = Array.isArray(current?.dependsOn) ? current.dependsOn : [];
    for (let i = dependencies.length - 1; i >= 0; i--) {
      const nextId = dependencies[i];
      if (typeof nextId !== 'string' || visited.has(nextId)) continue;
      visited.add(nextId);
      parent.set(nextId, currentId);
      stack.push(nextId);
    }
  }
  return null;
}

export function computeLockStates(tasks) {
  const lockStates = {};
  for (const taskId in tasks) {
    const task = tasks[taskId];
    let isLocked = false;
    const blockingDeps = [];
    if (task.dependsOn && task.dependsOn.length > 0) {
      for (const depId of task.dependsOn) {
        const dep = tasks[depId];
        if (!dep || dep.status !== 'done') {
          isLocked = true;
          blockingDeps.push(dep ? dep.title : `Unknown Task (${depId})`);
        }
      }
    }
    lockStates[taskId] = { locked: isLocked, blockingDeps };
  }
  return lockStates;
}

export function buildDependencyIndex(tasks) {
  const prerequisites = new Map();
  const dependents = new Map();
  const missing = new Map();

  for (const id of Object.keys(tasks)) dependents.set(id, []);
  for (const [id, task] of Object.entries(tasks)) {
    const links = [
      ...new Set(
        Array.isArray(task.dependsOn)
          ? task.dependsOn.filter((value) => typeof value === 'string' && value.length > 0)
          : []
      ),
    ];
    prerequisites.set(id, links);
    const absent = [];
    for (const prerequisite of links) {
      if (!Object.hasOwn(tasks, prerequisite)) absent.push(prerequisite);
      else dependents.get(prerequisite).push(id);
    }
    if (absent.length) missing.set(id, absent);
  }
  return { prerequisites, dependents, missing };
}

const titleCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function compareTasksForTieBreak(a, b) {
  if (a.dueDate && !b.dueDate) return -1;
  if (!a.dueDate && b.dueDate) return 1;
  if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
    return a.dueDate.localeCompare(b.dueDate);
  }
  return titleCollator.compare(a.title || '', b.title || '') || String(a.id).localeCompare(String(b.id));
}

// Longest chain of unfinished tasks following dependency edges (prerequisite -> dependent).
export function criticalPath(tasks) {
  const index = buildDependencyIndex(tasks);
  const unfinishedIds = Object.keys(tasks).filter((id) => tasks[id]?.status !== 'done');
  if (!unfinishedIds.length) return [];

  const memo = new Map();
  const visiting = new Set();

  function longestFrom(id) {
    if (memo.has(id)) return memo.get(id);
    if (visiting.has(id)) return [id];

    visiting.add(id);
    const deps = (index.dependents.get(id) || []).filter(
      (depId) => tasks[depId] && tasks[depId].status !== 'done' && !visiting.has(depId)
    );

    let bestSub = [];
    for (const depId of deps) {
      const candidate = longestFrom(depId);
      if (candidate.length > bestSub.length) {
        bestSub = candidate;
      } else if (candidate.length === bestSub.length && candidate.length > 0) {
        if (compareTasksForTieBreak(tasks[candidate[0]], tasks[bestSub[0]]) < 0) {
          bestSub = candidate;
        }
      }
    }
    visiting.delete(id);

    const chain = [id, ...bestSub];
    memo.set(id, chain);
    return chain;
  }

  let bestChain = [];
  for (const id of unfinishedIds) {
    const chain = longestFrom(id);
    if (chain.length > bestChain.length) {
      bestChain = chain;
    } else if (chain.length === bestChain.length && chain.length > 0) {
      if (compareTasksForTieBreak(tasks[chain[0]], tasks[bestChain[0]]) < 0) {
        bestChain = chain;
      }
    }
  }
  return bestChain;
}
