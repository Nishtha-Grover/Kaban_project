import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchWeatherByLocation, getWeatherLocation } from '../api/weatherApi.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Chip } from '../components/ui/Chips.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { FloatingShapes } from '../components/ui/FloatingShapes.jsx';
import {
  BoardIcon,
  BoltIcon,
  CheckIcon,
  CloudIcon,
  FlameIcon,
  LockIcon,
  PlayIcon,
  RainIcon,
  SnowIcon,
  SparkleIcon,
  SunIcon,
} from '../components/ui/Icons.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { DashboardSkeleton, Skeleton } from '../components/ui/Skeleton.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useFocus } from '../context/FocusContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { UpNextCard } from '../components/features/UpNextCard.jsx';
import { useCountUp } from '../hooks/useCountUp.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { useReveal } from '../hooks/useReveal.js';
import { detectLegacyBrowserKeys } from '../utils/browserMigration.js';
import { daysUntil, deadlineLabel, formatYmd, isDueSoon, isOverdue } from '../utils/deadlines.js';
import { formatActivityTime } from '../utils/format.js';

function greetingByHour(hour) {
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

function WeatherGlyph({ code }) {
  if (code === 0) {
    return (
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] border-2 border-ink bg-sun text-ink">
        <SunIcon size={24} className="animate-[spin_20s_linear_infinite]" />
      </span>
    );
  }
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
    return (
      <span className="relative inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-[14px] border-2 border-ink bg-sky-100 text-ink">
        <RainIcon size={24} />
        <span
          aria-hidden="true"
          className="absolute bottom-1 left-3 h-2 w-0.5 rounded-full bg-grape animate-[drop_1.2s_linear_infinite]"
        />
        <span
          aria-hidden="true"
          className="absolute bottom-1 right-3 h-2 w-0.5 rounded-full bg-grape animate-[drop_1.2s_linear_0.5s_infinite]"
        />
      </span>
    );
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return (
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] border-2 border-ink bg-sky-100 text-ink">
        <SnowIcon size={24} className="animate-[spin_16s_linear_infinite]" />
      </span>
    );
  }
  return (
    <span className="inline-flex h-12 w-12 items-center justify-center rounded-[14px] border-2 border-ink bg-cream-2 text-ink">
      <CloudIcon size={24} className="animate-[drift_6s_var(--ease-inout)_infinite_alternate]" />
    </span>
  );
}

function MetricCard({ label, value, bg, icon: Icon, hatch = false, to, idx, visible }) {
  const animated = useCountUp(value, { duration: 700, enabled: visible });
  const navigate = useNavigate();

  return (
    <button
      type="button"
      onClick={() => navigate(to)}
      style={{ '--i': idx }}
      className={`reveal ${visible ? 'is-visible' : ''} pop pop-interactive group relative flex h-[120px] flex-col justify-between rounded-[20px] p-[18px] text-left ${bg} ${
        hatch ? 'hatch' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[13px] font-extrabold uppercase tracking-[0.04em] text-ink">
          {label}
        </span>
        <span
          aria-hidden="true"
          className="inline-flex h-11 w-11 -rotate-6 items-center justify-center rounded-[12px] border-2 border-ink bg-paper shadow-pop-sm transition-transform group-hover:animate-[wiggle_400ms_ease]"
        >
          <Icon size={20} />
        </span>
      </div>
      <span className="tabular font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none text-ink">
        {animated}
      </span>
    </button>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { tasks, activities, metrics, status, error, owner, loadState } = useBoard();
  const { stats: focusSummary } = useFocus();
  const { burst, openQuickCapture, setMigrationOpen } = useUI();
  const navigate = useNavigate();

  const userId = user?.id || 'anon';
  const [goal] = useLocalStorage(`flowforge:v2:${userId}:goal`, 3);
  const [celebratedDay, setCelebratedDay] = useLocalStorage(
    `flowforge:v2:${userId}:goal-celebrated`,
    ''
  );
  const [migrationDismissed, setMigrationDismissed] = useLocalStorage(
    `flowforge:v2:${userId}:migration-dismissed`,
    false
  );

  const [weatherState, setWeatherState] = useState({ status: 'idle', data: null, error: '' });
  const [gridRef, gridVisible] = useReveal({ threshold: 0.05 });
  // ℹ core React (not a new library): useRef points to the daily goal ring so daily goal confetti launches from it.
  const goalRingRef = useRef(null);

  const todayYmd = formatYmd(new Date());
  // ℹ core React (not a new library): useMemo converts the task map into a list once per tasks update.
  const allTasks = useMemo(() => Object.values(tasks), [tasks]);

  // ℹ core React (not a new library): useMemo counts tasks completed today in local calendar time.
  const doneToday = useMemo(() => {
    return allTasks.filter((task) => {
      if (task.status !== 'done' || !task.updatedAt) return false;
      const d = new Date(task.updatedAt);
      return !Number.isNaN(d.getTime()) && formatYmd(d) === todayYmd;
    }).length;
  }, [allTasks, todayYmd]);

  const goalPct = Math.min(100, Math.round((doneToday / Math.max(1, goal)) * 100));
  const goalReached = doneToday >= Math.max(1, goal);

  useEffect(() => {
    if (status === 'ready' && goalReached && celebratedDay !== todayYmd) {
      setCelebratedDay(todayYmd);
      const rect = goalRingRef.current?.getBoundingClientRect();
      burst({
        x: rect ? rect.left + rect.width / 2 : undefined,
        y: rect ? rect.top + rect.height / 2 : undefined,
        count: 36,
      });
    }
  }, [status, goalReached, celebratedDay, todayYmd, setCelebratedDay, burst]);

  const overallPercent = useCountUp(metrics.progress, { duration: 800, enabled: status === 'ready' });

  // ℹ core React (not a new library): useMemo groups unfinished tasks with deadlines into overdue and upcoming.
  const { overdueList, upcomingList } = useMemo(() => {
    const now = new Date();
    const withDue = allTasks
      .filter((t) => daysUntil(t.dueDate, now) !== null && t.status !== 'done')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title));
    return {
      overdueList: withDue.filter((t) => isOverdue(t, now)),
      upcomingList: withDue.filter((t) => !isOverdue(t, now)),
    };
  }, [allTasks]);

  // ℹ core React (not a new library): useMemo checks legacy localStorage keys unless dismissed.
  const legacyKeys = useMemo(
    () => (migrationDismissed ? [] : detectLegacyBrowserKeys(user?.username, owner)),
    [migrationDismissed, user?.username, owner]
  );

  const loadWeather = async () => {
    setWeatherState({ status: 'loading', data: null, error: '' });
    try {
      const coords = await getWeatherLocation();
      const data = await fetchWeatherByLocation(coords.latitude, coords.longitude);
      setWeatherState({ status: 'data', data, error: '' });
    } catch (err) {
      setWeatherState({ status: 'error', data: null, error: err.message });
    }
  };

  if (status === 'loading') return <DashboardSkeleton />;

  if (status === 'error') {
    return (
      <Card className="mx-auto max-w-[480px] text-center">
        <div className="flex justify-center">
          <Flo size={96} mood="worried" />
        </div>
        <h2 className="t-h2 mt-3">Could not load dashboard</h2>
        <p className="mt-2 text-ink-2">{error}</p>
        <div className="mt-5 flex justify-center">
          <Button onClick={() => loadState().catch(() => {})}>Try again</Button>
        </div>
      </Card>
    );
  }

  const metricItems = [
    { label: 'To do', value: metrics.todo, bg: 'bg-grape-100', icon: BoardIcon, to: '/workspace/board' },
    { label: 'In progress', value: metrics.inprogress, bg: 'bg-sun-100', icon: PlayIcon, to: '/workspace/board' },
    { label: 'Done', value: metrics.done, bg: 'bg-mint-100', icon: CheckIcon, to: '/workspace/board' },
    { label: 'Blocked', value: metrics.blocked, bg: 'bg-paper', hatch: true, icon: LockIcon, to: '/workspace/board?special=blocked' },
    { label: 'Total', value: metrics.total, bg: 'bg-paper', icon: SparkleIcon, to: '/workspace/board' },
  ];

  const recentActivities = activities.slice(0, 5);
  const now = new Date();

  const deadlineChipClass = (task) => {
    if (isOverdue(task, now)) return 'bg-coral-100 text-coral-700';
    if (daysUntil(task.dueDate, now) === 0) return 'bg-tangerine-100 text-ink';
    if (isDueSoon(task, now)) return 'bg-sun-100 text-ink';
    return 'bg-paper text-ink-2';
  };

  return (
    <div ref={gridRef} className="grid grid-cols-12 gap-6">
      {/* 1. Greeting Hero */}
      <section
        style={{ '--i': 0 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} relative col-span-12 flex min-h-[200px] items-center justify-between gap-8 overflow-hidden rounded-[28px] border-2 border-ink bg-sun p-8 shadow-pop-lg max-md:p-6`}
      >
        <FloatingShapes
          items={[
            { type: 'star', color: '#FFFFFF', top: '16px', right: '210px' },
            { type: 'ring', color: '#6D4AFF', bottom: '16px', right: '260px' },
          ]}
        />

        <div className="relative z-10 max-w-[640px]">
          <p className="t-micro text-ink">{greetingByHour(now.getHours())}</p>
          <h2 className="t-h1 mt-1.5 text-ink">
            Let&apos;s get after it, {user?.username || 'friend'}.
          </h2>
          <p className="mt-2 text-[16px] font-medium text-ink">
            {metrics.ready} task{metrics.ready === 1 ? ' is' : 's are'} ready to start ·{' '}
            {metrics.blocked} {metrics.blocked === 1 ? 'is' : 'are'} waiting on something.
          </p>
          {focusSummary && (
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-bold text-ink-2">
              <FlameIcon size={14} className="text-coral-700" />
              <span>
                {focusSummary.today} sprint{focusSummary.today === 1 ? '' : 's'} ·{' '}
                {focusSummary.minutesToday} min today
              </span>
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="primary"
              icon={<BoltIcon size={17} />}
              onClick={() => openQuickCapture('todo')}
            >
              Quick capture
            </Button>
            <Button variant="secondary" onClick={() => navigate('/workspace/board')}>
              Open board
            </Button>
          </div>
        </div>

        {/* Daily goal ring (lg+) */}
        <div ref={goalRingRef} className="relative z-10 hidden shrink-0 lg:block">
          {goalReached && (
            <div className="pointer-events-none absolute -top-12 -right-5 z-20">
              <Flo size={88} mood="party" />
            </div>
          )}
          <div className="rounded-full border-2 border-ink bg-paper p-2 shadow-pop-sm">
            <ProgressRing
              size={132}
              stroke={14}
              value={goalPct}
              color={goalReached ? 'var(--color-mint)' : 'var(--color-grape)'}
            >
              <span className="tabular font-[family-name:var(--font-display)] text-[28px] font-extrabold leading-none text-ink">
                {doneToday}/{goal}
              </span>
              <span className="mt-0.5 text-[12px] font-bold text-ink-3">today</span>
            </ProgressRing>
          </div>
        </div>
      </section>

      {/* 2. Up Next (span 7) */}
      <div
        style={{ '--i': 1 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} col-span-12 lg:col-span-7`}
      >
        <UpNextCard />
      </div>

      {/* 3. Overall Progress (span 5) */}
      <Card
        style={{ '--i': 2 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} col-span-12 flex flex-col items-center justify-between text-center lg:col-span-5`}
      >
        <div className="w-full text-left">
          <p className="t-micro text-ink-3">PROJECT HEALTH</p>
          <h2 className="t-h2 mt-1">Overall progress</h2>
        </div>

        <div className="my-4">
          <ProgressRing
            size={168}
            stroke={18}
            value={metrics.progress}
            color="var(--color-mint)"
          >
            <span className="tabular font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none text-ink">
              {overallPercent}%
            </span>
          </ProgressRing>
        </div>

        <div className="w-full space-y-2">
          <p className="text-[14px] font-semibold text-ink-2">
            {metrics.total
              ? `${metrics.done} of ${metrics.total} completed · ${metrics.ready} ready · ${metrics.blocked} waiting`
              : 'Create your first task to start tracking progress.'}
          </p>
          <Link
            to="/workspace/graph"
            className="inline-block text-[14px] font-extrabold text-grape hover:underline"
          >
            See how your tasks connect →
          </Link>
        </div>
      </Card>

      {/* 4. Metric cards (span 12) */}
      <div className="col-span-12 grid grid-cols-2 gap-4 md:grid-cols-5">
        {metricItems.map((m, i) => (
          <MetricCard key={m.label} {...m} idx={i + 3} visible={gridVisible} />
        ))}
      </div>

      {/* 5. Upcoming deadlines (span 5) */}
      <Card
        style={{ '--i': 8 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} col-span-12 lg:col-span-5`}
      >
        <p className="t-micro text-ink-3">DEADLINES</p>
        <h2 className="t-h2 mt-1">Upcoming deadlines</h2>

        {overdueList.length === 0 && upcomingList.length === 0 ? (
          <EmptyState
            floSize={72}
            mood="idle"
            title="No upcoming deadlines."
            description="Add a due date to a task to keep track of crunch times."
          />
        ) : (
          <div className="mt-4 space-y-5">
            {[
              { title: 'Needs attention', items: overdueList, tone: 'coral-100' },
              { title: 'Today & coming up', items: upcomingList, tone: 'sun-100' },
            ].map(
              (group) =>
                group.items.length > 0 && (
                  <div key={group.title} className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Chip compact tone={group.tone}>
                        {group.title} · {group.items.length}
                      </Chip>
                    </div>
                    <div className="space-y-2">
                      {group.items.slice(0, 5).map((task) => (
                        <div
                          key={task.id}
                          className="flex min-h-[64px] items-center justify-between gap-3 rounded-[14px] border-2 border-ink bg-cream/70 px-3.5 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[15px] font-extrabold text-ink">
                              {task.title}
                            </p>
                            <p className="truncate text-[12px] font-medium text-ink-3">
                              {task.category || 'General'}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <time
                              dateTime={task.dueDate}
                              className={`rounded-full border border-ink px-2.5 py-1 text-[11px] font-bold ${deadlineChipClass(
                                task
                              )}`}
                            >
                              {deadlineLabel(task, now)}
                            </time>
                            <button
                              type="button"
                              onClick={() => navigate(`/workspace/board/tasks/${task.id}`)}
                              className="text-[13px] font-extrabold text-grape hover:underline"
                            >
                              Edit ↗
                            </button>
                          </div>
                        </div>
                      ))}
                      {group.items.length > 5 && (
                        <p className="text-[12px] font-semibold text-ink-3">
                          {group.items.length - 5} more in this group. Open your board to see all tasks.
                        </p>
                      )}
                    </div>
                  </div>
                )
            )}
          </div>
        )}
      </Card>

      {/* 6. Recent activity (span 4) */}
      <Card
        style={{ '--i': 9 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} col-span-12 lg:col-span-4`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="t-micro text-ink-3">RECENT</p>
            <h2 className="t-h2 mt-1">Activity</h2>
          </div>
          <Link to="/workspace/activity" className="text-[14px] font-extrabold text-grape hover:underline">
            View all
          </Link>
        </div>

        {recentActivities.length === 0 ? (
          <EmptyState
            floSize={72}
            mood="sleepy"
            title="Your activity will appear here."
          />
        ) : (
          <ul className="mt-4 space-y-2.5">
            {recentActivities.map((act) => (
              <li
                key={act.id}
                className="flex items-start gap-3 rounded-[14px] border-2 border-ink/15 bg-cream/60 p-3"
              >
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink bg-sun text-[11px] font-extrabold uppercase"
                >
                  {act.type?.[0] || '•'}
                </span>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[14px] font-bold leading-snug text-ink">
                    {act.message}
                  </p>
                  <p className="mt-0.5 text-[12px] font-medium text-ink-3">
                    {formatActivityTime(act.createdAt, true)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {/* 7. Focus weather (span 3) */}
      <Card
        style={{ '--i': 10 }}
        className={`reveal ${gridVisible ? 'is-visible' : ''} col-span-12 flex flex-col justify-between lg:col-span-3`}
      >
        <div>
          <p className="t-micro text-ink-3">FOCUS WEATHER</p>
          <h2 className="t-h2 mt-1">Plan your session</h2>
        </div>

        <div className="my-4">
          {weatherState.status === 'idle' && (
            <p className="text-[14px] font-medium text-ink-2">
              Plan your session with a little context.
            </p>
          )}
          {weatherState.status === 'loading' && (
            <div className="space-y-2.5" role="status">
              <Skeleton className="h-12 w-24" />
              <Skeleton className="h-4 w-full" />
              <p className="text-[12px] font-semibold text-ink-3">Loading local weather…</p>
            </div>
          )}
          {weatherState.status === 'data' && (
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <WeatherGlyph code={weatherState.data.code} />
                <div>
                  <p className="tabular font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none text-ink">
                    {weatherState.data.temperature}°C
                  </p>
                  <p className="text-[14px] font-bold text-ink-2">
                    {weatherState.data.description}
                  </p>
                </div>
              </div>
              <p className="rounded-[12px] border border-ink/20 bg-cream-2 px-3 py-2 text-[13px] font-semibold text-ink">
                {weatherState.data.suggestion}
              </p>
            </div>
          )}
          {weatherState.status === 'error' && (
            <p
              role="alert"
              className="rounded-[12px] border-2 border-coral bg-coral-100 px-3 py-2 text-[13px] font-bold text-coral-700"
            >
              {weatherState.error}
            </p>
          )}
        </div>

        <Button
          size="sm"
          variant="secondary"
          disabled={weatherState.status === 'loading'}
          onClick={loadWeather}
          className="w-full"
        >
          {weatherState.status === 'error'
            ? 'Try again'
            : weatherState.status === 'data'
              ? 'Refresh weather'
              : 'Load weather'}
        </Button>
      </Card>

      {/* 8. Migration banner (if legacy localStorage keys found) */}
      {legacyKeys.length > 0 && (
        <div className="col-span-12 flex flex-wrap items-center justify-between gap-4 rounded-[24px] border-2 border-ink bg-sky-100 p-5 shadow-pop">
          <div>
            <p className="font-[family-name:var(--font-display)] text-[18px] font-extrabold text-ink">
              We found tasks from the old FlowForge in this browser.
            </p>
            <p className="text-[14px] font-medium text-ink-2">
              Detected local storage backup ({legacyKeys.join(', ')}). Bring your tasks along safely.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Button size="sm" variant="primary" onClick={() => setMigrationOpen(true)}>
              Review &amp; import
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setMigrationDismissed(true)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
