import { daysUntil } from './deadlines.js';
import { buildDependencyIndex, computeLockStates } from './graph.js';

const PRIORITY_WEIGHT = { low: 10, medium: 20, high: 35, urgent: 50 };
const titleCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

function countUnfinishedDownstream(startId, dependentsMap, tasks) {
  const visited = new Set([startId]);
  const stack = [...(dependentsMap.get(startId) || [])];
  let count = 0;

  while (stack.length) {
    const id = stack.pop();
    if (visited.has(id)) continue;
    visited.add(id);
    const task = tasks[id];
    if (!task || task.status === 'done') continue;
    count += 1;
    for (const nextId of dependentsMap.get(id) || []) {
      if (!visited.has(nextId)) stack.push(nextId);
    }
  }
  return count;
}

export function computeNextUp(tasks, { now = new Date(), limit = 3 } = {}) {
  const locks = computeLockStates(tasks);
  const index = buildDependencyIndex(tasks);
  const all = Object.values(tasks);

  const candidates = [];
  let maxLockedBottleneck = null;

  for (const task of all) {
    if (task.status === 'done') continue;
    const downstream = countUnfinishedDownstream(task.id, index.dependents, tasks);
    const isLocked = Boolean(locks[task.id]?.locked);

    if (isLocked) {
      if (
        downstream > 0 &&
        (!maxLockedBottleneck || downstream > maxLockedBottleneck.downstream)
      ) {
        maxLockedBottleneck = { task, downstream };
      }
      continue;
    }

    const priorityW = PRIORITY_WEIGHT[task.priority] ?? 20;
    const days = daysUntil(task.dueDate, now);
    let deadlineW = 0;
    if (days !== null) {
      if (days < 0) deadlineW = 60 + Math.min(Math.abs(days), 10) * 2;
      else if (days === 0) deadlineW = 45;
      else if (days === 1) deadlineW = 38;
      else if (days <= 3) deadlineW = 28;
      else if (days <= 7) deadlineW = 15;
      else if (days <= 14) deadlineW = 6;
    }

    const unblockW = Math.min(downstream, 8) * 6;
    const progressW = task.status === 'inprogress' ? 12 : 0;

    let ageW = 0;
    if (task.createdAt) {
      const createdMs = Date.parse(task.createdAt);
      if (!Number.isNaN(createdMs)) {
        const ageDays = Math.max(0, (now.getTime() - createdMs) / 86400000);
        ageW = Math.min(ageDays, 14) * 0.5;
      }
    }

    const score = priorityW + deadlineW + unblockW + progressW + ageW;

    const reasons = [];
    if (days !== null && days < 0) {
      reasons.push({ text: `Overdue ${Math.abs(days)}d`, tone: 'coral-100' });
    } else if (days !== null && days <= 7) {
      reasons.push({
        text: days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due in ${days}d`,
        tone: days === 0 ? 'tangerine' : 'sun-100',
      });
    }
    if (downstream > 0) {
      reasons.push({
        text: `Unlocks ${downstream} task${downstream === 1 ? '' : 's'}`,
        tone: 'grape-100',
      });
    }
    if (task.priority === 'urgent' || task.priority === 'high') {
      reasons.push({
        text: task.priority === 'urgent' ? 'Urgent priority' : 'High priority',
        tone: task.priority === 'urgent' ? 'coral-100' : 'tangerine',
      });
    }
    if (task.status === 'inprogress') {
      reasons.push({ text: 'Already in progress', tone: 'sun-100' });
    }

    candidates.push({
      task,
      score,
      reasons: reasons.slice(0, 3),
    });
  }

  candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.task.dueDate && !b.task.dueDate) return -1;
    if (!a.task.dueDate && b.task.dueDate) return 1;
    if (a.task.dueDate && b.task.dueDate && a.task.dueDate !== b.task.dueDate) {
      return a.task.dueDate.localeCompare(b.task.dueDate);
    }
    return titleCollator.compare(a.task.title, b.task.title);
  });

  const hint = maxLockedBottleneck
    ? `${maxLockedBottleneck.downstream} task${
        maxLockedBottleneck.downstream === 1 ? ' is' : 's are'
      } waiting on “${maxLockedBottleneck.task.title}”`
    : '';

  return {
    items: candidates.slice(0, limit),
    hint,
  };
}
