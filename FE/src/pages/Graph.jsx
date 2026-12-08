import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Chip } from '../components/ui/Chips.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { CheckIcon, LockIcon } from '../components/ui/Icons.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useUI } from '../context/UIContext.jsx';

export default function Graph() {
  const {
    tasks,
    status,
    error,
    loadState,
    getLockState,
    getTaskDependencies,
    criticalChain,
  } = useBoard();
  const { showCriticalPath, setShowCriticalPath } = useUI();
  const navigate = useNavigate();

  // ℹ core React (not a new library): useRef measures the graph canvas width cleanly on resize.
  const canvasRef = useRef(null);
  const [canvasWidth, setCanvasWidth] = useState(960);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    const measure = () => {
      if (canvasRef.current) {
        setCanvasWidth(Math.max(canvasRef.current.clientWidth || 960, 780));
      }
    };
    measure();
    window.addEventListener('resize', measure, { passive: true });
    return () => window.removeEventListener('resize', measure);
  }, []);

  // ℹ core React (not a new library): useMemo derives task array, link count, and missing references.
  const taskList = useMemo(() => Object.values(tasks), [tasks]);

  // ℹ core React (not a new library): useMemo counts total dependency edges in the graph.
  const linkCount = useMemo(
    () => taskList.reduce((sum, t) => sum + (t.dependsOn?.length || 0), 0),
    [taskList]
  );

  // ℹ core React (not a new library): useMemo counts unresolved dependency references.
  const missingCount = useMemo(
    () => taskList.reduce((sum, t) => sum + getTaskDependencies(t.id).missing.length, 0),
    [taskList, getTaskDependencies]
  );

  // ℹ core React (not a new library): useMemo computes swimlane node coordinates and SVG Bézier paths.
  const layout = useMemo(() => {
    const width = Math.max(canvasWidth, 780);
    const colWidth = width / 3;
    const groups = {
      todo: taskList.filter((t) => t.status === 'todo'),
      inprogress: taskList.filter((t) => t.status === 'inprogress'),
      done: taskList.filter((t) => t.status === 'done'),
    };
    const maxRows = Math.max(groups.todo.length, groups.inprogress.length, groups.done.length, 1);
    const height = Math.max(430, maxRows * 130 + 100);
    const positions = {};

    ['todo', 'inprogress', 'done'].forEach((colStatus, colIndex) => {
      groups[colStatus].forEach((task, rowIndex) => {
        positions[task.id] = {
          x: colIndex * colWidth + 24,
          y: 65 + rowIndex * 130,
          w: colWidth - 48,
          h: 92,
        };
      });
    });

    const edges = [];
    for (const task of taskList) {
      for (const depId of task.dependsOn || []) {
        const from = positions[depId];
        const to = positions[task.id];
        if (!from || !to) continue;
        const x1 = from.x + from.w;
        const y1 = from.y + from.h / 2;
        const x2 = to.x;
        const y2 = to.y + to.h / 2;
        const mid = (x1 + x2) / 2;
        const d =
          from.x === to.x
            ? `M ${x1} ${y1} C ${x1 + 18} ${y1}, ${x1 + 18} ${y2}, ${to.x + to.w} ${y2}`
            : `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
        edges.push({ key: `${depId}->${task.id}`, source: depId, target: task.id, d });
      }
    }

    return { width, colWidth, height, groups, positions, edges };
  }, [taskList, canvasWidth]);

  // ℹ core React (not a new library): useMemo caches the set of node IDs on the critical path.
  const criticalNodeSet = useMemo(
    () => new Set(showCriticalPath ? criticalChain : []),
    [showCriticalPath, criticalChain]
  );

  // ℹ core React (not a new library): useMemo caches critical-path directed edge keys for SVG styling.
  const criticalEdgeSet = useMemo(() => {
    const set = new Set();
    if (!showCriticalPath) return set;
    for (let i = 0; i < criticalChain.length - 1; i++) {
      set.add(`${criticalChain[i]}->${criticalChain[i + 1]}`);
    }
    return set;
  }, [showCriticalPath, criticalChain]);

  // ℹ core React (not a new library): useMemo finds direct prerequisites and dependents of the hovered/focused node.
  const relatedNodes = useMemo(() => {
    if (!activeId) return null;
    const deps = getTaskDependencies(activeId);
    return new Set([activeId, ...deps.prerequisites, ...deps.dependents]);
  }, [activeId, getTaskDependencies]);

  if (status === 'loading') {
    return <Skeleton className="h-[460px] w-full rounded-[28px]" />;
  }

  if (status === 'error') {
    return (
      <Card className="mx-auto max-w-[480px] text-center">
        <div className="flex justify-center">
          <Flo size={96} mood="worried" />
        </div>
        <h2 className="t-h2 mt-3">Could not load dependency graph</h2>
        <p className="mt-2 text-ink-2">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => loadState().catch(() => {})}>Try again</Button>
        </div>
      </Card>
    );
  }

  if (!taskList.length) {
    return (
      <Card>
        <EmptyState
          mood="curious"
          title="Add tasks and dependencies to build your graph."
          description="Link prerequisites in any task form to see your execution graph."
          action={<Button onClick={() => navigate('/workspace/board')}>Go to board</Button>}
        />
      </Card>
    );
  }

  const lanes = [
    { key: 'todo', label: 'TO DO', bg: 'bg-grape-100/40' },
    { key: 'inprogress', label: 'IN PROGRESS', bg: 'bg-sun-100/40' },
    { key: 'done', label: 'DONE', bg: 'bg-mint-100/40' },
  ];

  return (
    <div className="space-y-4">
      {/* Legend & Critical Path Switch */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Chip tone="paper">prerequisite → dependent</Chip>
          <Chip tone="lilac">🔒 Blocked</Chip>
          <Chip tone="grape-100">● Ready</Chip>
          <Chip tone="sun">★ On critical path</Chip>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={showCriticalPath ? 'true' : 'false'}
          onClick={() => setShowCriticalPath((prev) => !prev)}
          className="inline-flex items-center gap-3 rounded-full border-2 border-ink bg-paper px-3 py-1.5 text-[14px] font-extrabold text-ink shadow-pop-sm"
        >
          <span>Show critical path</span>
          <span
            aria-hidden="true"
            className={`relative inline-flex h-9 w-16 items-center rounded-full border-2 border-ink p-0.5 transition-colors ${
              showCriticalPath ? 'bg-sun' : 'bg-cream-2'
            }`}
          >
            <span
              className="h-7 w-7 rounded-full border-2 border-ink bg-paper shadow-pop-sm transition-transform duration-220 [transition-timing-function:var(--ease-spring)]"
              style={{ transform: showCriticalPath ? 'translateX(26px)' : 'translateX(0)' }}
            />
          </span>
        </button>
      </div>

      {/* Critical Path Banner */}
      {showCriticalPath && criticalChain.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-[18px] border-2 border-ink bg-sun-100 px-4 py-3 text-[14px] font-bold text-ink shadow-pop-sm animate-[pop-in_240ms_var(--ease-spring)]">
          <span>Critical path: {criticalChain.length} steps —</span>
          {criticalChain.map((id, idx) => (
            <span key={id} className="inline-flex items-center gap-1.5">
              {idx > 0 && <span aria-hidden="true">→</span>}
              <Chip compact tone={idx === 0 ? 'sun' : 'paper'}>
                {tasks[id]?.title || id}
              </Chip>
            </span>
          ))}
        </div>
      )}

      {/* Graph Canvas */}
      <div
        ref={canvasRef}
        className="relative overflow-x-auto rounded-[28px] border-2 border-ink bg-paper p-4 shadow-pop"
      >
        <div
          className="relative"
          style={{ width: layout.width, minHeight: layout.height }}
        >
          {/* Swim lanes */}
          {lanes.map((lane, colIdx) => (
            <div
              key={lane.key}
              style={{
                left: colIdx * layout.colWidth,
                width: layout.colWidth,
                top: 0,
                bottom: 0,
              }}
              className={`absolute rounded-[18px] ${lane.bg} ${
                colIdx > 0 ? 'border-l-2 border-dashed border-ink/25' : ''
              }`}
            >
              <span className="t-micro absolute top-4 left-5 text-ink">
                {lane.label}
              </span>
            </div>
          ))}

          {/* SVG Edges */}
          <svg
            width={layout.width}
            height={layout.height}
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            className="pointer-events-none absolute inset-0 z-10"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="arrowhead"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="rgba(26,16,51,0.55)" />
              </marker>
              <marker
                id="arrowhead-grape"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#6D4AFF" />
              </marker>
              <marker
                id="arrowhead-sun"
                markerWidth="10"
                markerHeight="7"
                refX="9"
                refY="3.5"
                orient="auto"
              >
                <polygon points="0 0, 10 3.5, 0 7" fill="#FFC933" stroke="#1A1033" strokeWidth="0.8" />
              </marker>
            </defs>

            {layout.edges.map((edge) => {
              const traced = Boolean(
                activeId && (edge.source === activeId || edge.target === activeId)
              );
              const muted = Boolean(activeId && !traced);
              const onCritical = criticalEdgeSet.has(edge.key);

              return (
                <path
                  key={edge.key}
                  d={edge.d}
                  fill="none"
                  stroke={
                    traced
                      ? 'var(--color-grape)'
                      : onCritical
                        ? 'var(--color-sun)'
                        : 'rgba(26,16,51,0.55)'
                  }
                  strokeWidth={traced ? 4 : onCritical ? 7 : 2.5}
                  strokeDasharray={traced ? '6 8' : undefined}
                  markerEnd={
                    traced
                      ? 'url(#arrowhead-grape)'
                      : onCritical
                        ? 'url(#arrowhead-sun)'
                        : 'url(#arrowhead)'
                  }
                  style={{
                    opacity: muted ? 0.25 : 1,
                    filter: onCritical && !muted ? 'drop-shadow(0 0 6px #FFC933)' : undefined,
                    animation: traced ? 'dash-flow 1.2s linear infinite' : undefined,
                    transition: 'opacity 180ms ease, stroke-width 180ms ease',
                  }}
                />
              );
            })}
          </svg>

          {/* Task Nodes */}
          {taskList.map((task, idx) => {
            const pos = layout.positions[task.id];
            if (!pos) return null;
            const lock = getLockState(task.id);
            const isLocked = task.status !== 'done' && lock.locked;
            const isDone = task.status === 'done';
            const muted = Boolean(relatedNodes && !relatedNodes.has(task.id));
            const isCritical = criticalNodeSet.has(task.id);
            const prereqNames =
              getTaskDependencies(task.id)
                .prerequisites.map((id) => tasks[id]?.title || 'Missing task')
                .join(', ') || 'None';

            return (
              <button
                key={task.id}
                type="button"
                onClick={() => navigate(`/workspace/board/tasks/${task.id}`)}
                onMouseEnter={() => setActiveId(task.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(task.id)}
                onBlur={() => setActiveId(null)}
                aria-label={`${task.title}. Prerequisites: ${prereqNames}. Edit task.`}
                title={`Prerequisites: ${prereqNames}`}
                style={{
                  position: 'absolute',
                  left: pos.x,
                  top: pos.y,
                  width: pos.w,
                  height: pos.h,
                  opacity: muted ? 0.25 : 1,
                  animation: `pop-in 320ms var(--ease-spring) ${Math.min(idx, 11) * 40}ms both`,
                  borderColor: isCritical ? 'var(--color-sun)' : 'var(--color-ink)',
                }}
                className={`z-20 flex flex-col justify-between rounded-[16px] border-2 p-3 text-left shadow-pop-sm transition-[opacity,transform,box-shadow] duration-180 hover:-translate-y-0.5 hover:shadow-pop ${
                  isLocked ? 'bg-paper hatch' : 'bg-paper'
                } ${isCritical ? 'ring-3 ring-sun' : ''}`}
              >
                <span className="t-micro truncate text-ink-3">
                  {task.category || 'General'}
                </span>
                <strong className="line-clamp-2 font-[family-name:var(--font-display)] text-[15px] font-extrabold leading-tight text-ink">
                  {task.title}
                </strong>
                <span
                  className={`inline-flex items-center gap-1 text-[12px] font-bold ${
                    isDone ? 'text-mint-700' : isLocked ? 'text-ink' : 'text-grape'
                  }`}
                >
                  {isDone ? (
                    <>
                      <CheckIcon size={13} /> Completed
                    </>
                  ) : isLocked ? (
                    <>
                      <LockIcon size={13} /> Blocked
                    </>
                  ) : (
                    'Ready'
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p role="status" className="text-[14px] font-bold text-ink-2">
        {taskList.length} tasks · {linkCount} links
        {missingCount ? ` · ${missingCount} missing references` : ''}. Select a task to edit it; focus or hover to trace its links.
      </p>
    </div>
  );
}
