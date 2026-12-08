import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCollegeLibrary } from '../api/libraryApi.js';
import { UnlockDemo } from '../components/landing/UnlockDemo.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Flo } from '../components/ui/Flo.jsx';
import { FloatingShapes } from '../components/ui/FloatingShapes.jsx';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from '../components/ui/Icons.jsx';
import { Kbd } from '../components/ui/Kbd.jsx';
import { Logo } from '../components/ui/Logo.jsx';
import { ProgressRing } from '../components/ui/ProgressRing.jsx';
import { Tooltip } from '../components/ui/Tooltip.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useUI } from '../context/UIContext.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';

const INTERESTS = [
  'Assignments',
  'Exams',
  'Labs',
  'Projects',
  'Coding practice',
  'Side hustle',
];

const INTEREST_TO_CATEGORIES = {
  Assignments: ['Assignment'],
  Exams: ['Exam', 'Revision'],
  Labs: ['Lab'],
  Projects: ['Project', 'Presentation', 'Viva'],
  'Coding practice': ['Coding Practice'],
  'Side hustle': [],
};

const STEP_BG = ['bg-cream', 'bg-sun-100', 'bg-sky-100', 'bg-mint-100', 'bg-grape-100'];

const STEP_SHAPES = [
  [
    { type: 'star', color: '#FFC933', top: '96px', left: '48px' },
    { type: 'ring', color: '#6D4AFF', bottom: '120px', right: '64px' },
  ],
  [
    { type: 'plus', color: '#FF5D73', top: '110px', right: '72px' },
    { type: 'triangle', color: '#3EC8FF', bottom: '120px', left: '54px' },
  ],
  [
    { type: 'star', color: '#FFC933', top: '96px', right: '64px' },
    { type: 'squiggle', color: '#6D4AFF', bottom: '130px', left: '48px' },
  ],
  [
    { type: 'ring', color: '#6D4AFF', top: '100px', left: '56px' },
    { type: 'plus', color: '#FFC933', bottom: '130px', right: '64px' },
  ],
  [
    { type: 'star', color: '#FFC933', top: '96px', left: '64px' },
    { type: 'ring', color: '#2FD9A0', bottom: '120px', right: '56px' },
  ],
];

export default function Onboarding() {
  const { user, clearNeedsOnboarding } = useAuth();
  const { addTask, importTasks } = useBoard();
  const { burst } = useUI();
  const { toast } = useToast();
  const navigate = useNavigate();

  const userId = user?.id || 'anon';
  const [, setOnboarded] = useLocalStorage(`flowforge:v2:${userId}:onboarded`, '0');
  const [goal, setGoal] = useLocalStorage(`flowforge:v2:${userId}:goal`, 3);

  const [step, setStep] = useState(1);
  const [interests, setInterests] = useState([]);
  const [demoUnlocked, setDemoUnlocked] = useState(false);
  const [floTempParty, setFloTempParty] = useState(false);

  // Step 4 head start state
  const [useStarterChain, setUseStarterChain] = useState(true);
  const [useCollegePicks, setUseCollegePicks] = useState(false);
  const [libraryItems, setLibraryItems] = useState([]);
  const [selectedTemplateIds, setSelectedTemplateIds] = useState([]);
  const [libraryError, setLibraryError] = useState('');
  const [settingUp, setSettingUp] = useState(false);
  const [setupProgress, setSetupProgress] = useState('');
  const [setupError, setSetupError] = useState('');

  // ℹ core React (not a new library): useRef manages temporary party mood timer and final confetti guard.
  const timerRef = useRef(0);

  useEffect(() => {
    document.title = `Welcome (${step}/5) · FlowForge`;
  }, [step]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // Load library when reaching Step 4
  useEffect(() => {
    if (step !== 4 || libraryItems.length > 0) return;
    let active = true;
    fetchCollegeLibrary()
      .then((items) => {
        if (!active) return;
        setLibraryItems(items);
        const matchedCats = new Set(interests.flatMap((i) => INTEREST_TO_CATEGORIES[i] || []));
        const defaults = items
          .filter((item) => matchedCats.has(item.category))
          .map((item) => item.externalId);
        setSelectedTemplateIds(defaults);
        if (defaults.length > 0) setUseCollegePicks(true);
      })
      .catch((err) => {
        if (active) setLibraryError(err.message || 'Could not load college picks.');
      });
    return () => {
      active = false;
    };
  }, [step, libraryItems.length, interests]);

  // Burst 60 confetti on entering Step 5
  useEffect(() => {
    if (step === 5) {
      burst({ count: 60 });
    }
  }, [step, burst]);

  const markFinishedAndGo = (to = '/workspace/board') => {
    setOnboarded('1');
    clearNeedsOnboarding();
    navigate(to, { replace: true });
  };

  const toggleInterest = (item) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleStep4Setup = async () => {
    if (settingUp) return;
    setSetupError('');
    setSettingUp(true);
    try {
      if (useStarterChain) {
        setSetupProgress('Adding task 1 of 3…');
        const id1 = await addTask({
          title: '👋 Drag me to Done',
          description: 'Drag this card to Done (or press →) to unlock the next task!',
          priority: 'high',
          category: 'Starter',
        });
        setSetupProgress('Adding task 2 of 3…');
        const id2 = await addTask({
          title: '🔓 I was locked — now open me',
          description: 'Dependencies keep work in sequence automatically.',
          priority: 'medium',
          category: 'Starter',
          dependsOn: [id1],
        });
        setSetupProgress('Adding task 3 of 3…');
        await addTask({
          title: '🚀 Add your first real task',
          description: 'Press N anywhere to try Quick Capture.',
          priority: 'medium',
          category: 'Starter',
          dependsOn: [id2],
        });
      }

      if (useCollegePicks && selectedTemplateIds.length > 0) {
        setSetupProgress('Importing college picks…');
        const chosen = libraryItems.filter((item) =>
          selectedTemplateIds.includes(item.externalId)
        );
        await importTasks(chosen);
      }

      toast({ type: 'success', title: 'Your starter board is ready!' });
      setStep(5);
    } catch (err) {
      setSetupError(err.message || 'Could not add starter tasks right now.');
    } finally {
      setSettingUp(false);
      setSetupProgress('');
    }
  };

  // ℹ core React (not a new library): useMemo maps the current onboarding step to Flo's mood.
  const floMood = useMemo(() => {
    if (step === 1) return 'happy';
    if (step === 2) return floTempParty ? 'party' : 'curious';
    if (step === 3) return 'idle';
    if (step === 4) return 'curious';
    return 'party';
  }, [step, floTempParty]);

  const canAdvance = step === 2 ? demoUnlocked : true;

  const goNext = () => {
    if (!canAdvance) return;
    if (step === 4) {
      if (useStarterChain || (useCollegePicks && selectedTemplateIds.length > 0)) {
        handleStep4Setup();
      } else {
        setStep(5);
      }
      return;
    }
    if (step === 5) {
      markFinishedAndGo('/workspace/board');
      return;
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.target.closest('button, input[type="range"]')) {
      event.preventDefault();
      goNext();
    }
  };

  return (
    <div
      onKeyDown={handleKeyDown}
      className={`relative flex min-h-[100svh] flex-col justify-between overflow-hidden transition-colors duration-600 ${
        STEP_BG[step - 1]
      }`}
    >
      <FloatingShapes items={STEP_SHAPES[step - 1]} />

      {/* Topbar */}
      <header className="relative z-10 flex h-[72px] items-center justify-between px-8 max-md:px-5">
        <Logo size={36} />
        <Button
          variant="ghost"
          size="sm"
          onClick={() => markFinishedAndGo('/workspace/dashboard')}
        >
          Skip intro
        </Button>
      </header>

      {/* 5-pill progress indicator */}
      <div className="relative z-10 flex items-center justify-center gap-2 pt-2" aria-label={`Step ${step} of 5`}>
        {[1, 2, 3, 4, 5].map((num) => {
          const isActive = num === step;
          const isDone = num < step;
          return (
            <span
              key={num}
              style={{
                width: isActive ? 48 : 28,
                transition: 'width 320ms var(--ease-spring), background-color 240ms ease',
              }}
              className={`h-2 rounded-[4px] border border-ink/20 ${
                isActive ? 'bg-grape border-ink' : isDone ? 'bg-ink' : 'bg-ink/15'
              }`}
            />
          );
        })}
      </div>

      {/* Main step body */}
      <main className="relative z-10 mx-auto flex w-full max-w-[720px] flex-1 flex-col items-center justify-center px-6 py-6 text-center">
        <div className={step === 1 ? 'animate-[wiggle_900ms_ease_2]' : ''}>
          <Flo size={160} mood={floMood} follow={step === 3} />
        </div>

        <div
          key={step}
          className="mt-5 w-full animate-[rise-in_360ms_var(--ease-expo)]"
        >
          {step === 1 && (
            <div>
              <h1 className="t-display-lg text-ink">
                Hey {user?.username || 'friend'}! I&apos;m Flo.
              </h1>
              <p className="t-lead mx-auto mt-3 max-w-[520px]">
                I&apos;ll help you set up in about a minute. What will you use FlowForge for?
              </p>

              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {INTERESTS.map((item) => {
                  const selected = interests.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={selected ? 'true' : 'false'}
                      onClick={() => toggleInterest(item)}
                      className={`pop pop-interactive inline-flex h-14 items-center gap-2 rounded-[18px] px-6 text-[16px] font-extrabold ${
                        selected ? 'bg-grape text-white' : 'bg-paper text-ink'
                      }`}
                    >
                      {selected && (
                        <CheckIcon
                          size={18}
                          className="animate-[pop-in_220ms_var(--ease-spring)]"
                        />
                      )}
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="t-display-lg text-ink">Tasks can wait for other tasks.</h1>
              <p className="t-lead mx-auto mt-3 mb-6 max-w-[520px]">
                Tap Done on the first task to unlock what comes next.
              </p>

              <UnlockDemo
                compact
                rows={[
                  { id: 'onb-1', title: '1. Read chapter 4' },
                  { id: 'onb-2', title: '2. Write summary' },
                ]}
                onComplete={() => {
                  setDemoUnlocked(true);
                  setFloTempParty(true);
                  window.clearTimeout(timerRef.current);
                  timerRef.current = window.setTimeout(() => setFloTempParty(false), 1500);
                }}
              />
            </div>
          )}

          {step === 3 && (
            <div className="mx-auto max-w-[440px]">
              <h1 className="t-display-lg text-ink">Set a daily goal.</h1>
              <p className="t-lead mt-2">Small and steady beats big and scary.</p>

              <div className="mt-6 flex justify-center">
                <div className="rounded-full border-2 border-ink bg-paper p-3 shadow-pop">
                  <ProgressRing
                    size={200}
                    stroke={18}
                    value={(goal / 8) * 100}
                    color="var(--color-grape)"
                  >
                    <span className="tabular font-[family-name:var(--font-display)] text-[54px] font-extrabold leading-none text-ink">
                      {goal}
                    </span>
                    <span className="mt-1 text-[14px] font-bold text-ink-2">
                      task{goal === 1 ? '' : 's'} a day
                    </span>
                  </ProgressRing>
                </div>
              </div>

              <div className="mt-6 space-y-4">
                <input
                  type="range"
                  min={1}
                  max={8}
                  value={goal}
                  aria-label="Daily task goal"
                  onChange={(e) => setGoal(Number(e.target.value))}
                  className="pop-range"
                />
                <div className="flex justify-center gap-3">
                  {[1, 3, 5].map((preset) => (
                    <Button
                      key={preset}
                      size="sm"
                      variant={goal === preset ? 'primary' : 'secondary'}
                      onClick={() => setGoal(preset)}
                    >
                      {preset} / day
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="t-display-lg text-ink">Want a head start?</h1>
              <p className="t-lead mt-2">Pick a starter set or begin with a clean slate.</p>

              <div className="mt-6 grid gap-4 text-left md:grid-cols-2">
                {/* Starter chain card */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={useStarterChain ? 'true' : 'false'}
                  onClick={() => setUseStarterChain((v) => !v)}
                  className={`pop pop-interactive flex flex-col justify-between rounded-[24px] p-6 text-left ${
                    useStarterChain ? 'bg-paper ring-3 ring-grape' : 'bg-paper/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="t-micro text-grape">3 LINKED TASKS</p>
                      <h2 className="t-h3 mt-1">Starter chain</h2>
                    </div>
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink ${
                        useStarterChain ? 'bg-grape text-white' : 'bg-paper text-transparent'
                      }`}
                    >
                      <CheckIcon size={14} />
                    </span>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-[14px] font-semibold text-ink-2">
                    <li>👋 Drag me to Done</li>
                    <li>🔓 I was locked — now open me</li>
                    <li>🚀 Add your first real task</li>
                  </ul>
                </button>

                {/* College picks card */}
                <div
                  className={`pop flex flex-col justify-between rounded-[24px] p-6 ${
                    useCollegePicks ? 'bg-paper ring-3 ring-grape' : 'bg-paper/75'
                  }`}
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={useCollegePicks ? 'true' : 'false'}
                    onClick={() => setUseCollegePicks((v) => !v)}
                    className="flex w-full items-start justify-between gap-2 text-left"
                  >
                    <div>
                      <p className="t-micro text-mint-700">STUDENT LIBRARY</p>
                      <h2 className="t-h3 mt-1">College picks</h2>
                    </div>
                    <span
                      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink ${
                        useCollegePicks ? 'bg-grape text-white' : 'bg-paper text-transparent'
                      }`}
                    >
                      <CheckIcon size={14} />
                    </span>
                  </button>

                  {libraryError ? (
                    <p className="mt-3 text-[13px] font-bold text-coral-700">{libraryError}</p>
                  ) : (
                    <div className="mt-3 max-h-[200px] space-y-1.5 overflow-y-auto pr-1">
                      {libraryItems.map((item) => {
                        const checked = selectedTemplateIds.includes(item.externalId);
                        return (
                          <label
                            key={item.externalId}
                            className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border border-ink/15 bg-cream/60 px-2.5 py-2 text-[13px] font-bold"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {
                                setUseCollegePicks(true);
                                setSelectedTemplateIds((prev) =>
                                  prev.includes(item.externalId)
                                    ? prev.filter((id) => id !== item.externalId)
                                    : [...prev, item.externalId]
                                );
                              }}
                              className="h-4 w-4 accent-grape"
                            />
                            <span className="truncate">{item.title}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {setupError && (
                <p
                  role="alert"
                  className="mt-4 rounded-[14px] border-2 border-coral bg-coral-100 px-4 py-2.5 text-[14px] font-bold text-coral-700"
                >
                  {setupError}
                </p>
              )}
            </div>
          )}

          {step === 5 && (
            <div>
              <h1 className="t-display-lg text-ink">You&apos;re all set.</h1>
              <p className="t-lead mt-2">Keep these three shortcuts in your back pocket:</p>

              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                {[
                  { keys: ['N'], label: 'Quick capture' },
                  { keys: ['⌘K', 'Ctrl K'], label: 'Command palette' },
                  { keys: ['F'], label: 'Focus sprint' },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="pop flex h-24 flex-col items-center justify-center gap-2 rounded-[20px] bg-paper px-3"
                  >
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {card.keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </div>
                    <span className="text-[14px] font-extrabold text-ink">{card.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer navigation */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[720px] items-center justify-between gap-4 px-6 pb-8">
        <div>
          {step > 1 && !settingUp && (
            <Button
              variant="ghost"
              size="md"
              icon={<ArrowLeftIcon size={18} />}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Back
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {step === 4 && (
            <Button
              variant="ghost"
              size="md"
              disabled={settingUp}
              onClick={() => setStep(5)}
            >
              Skip, start empty
            </Button>
          )}

          <Tooltip text={!canAdvance ? 'Try unlocking the second task!' : ''}>
            <Button
              size="lg"
              disabled={!canAdvance}
              loading={settingUp}
              onClick={goNext}
              trailingIcon={<ArrowRightIcon size={18} />}
              className="min-w-[180px]"
            >
              {settingUp
                ? setupProgress || 'Setting up…'
                : step === 4
                  ? 'Set up my board'
                  : step === 5
                    ? 'Open my board'
                    : 'Next'}
            </Button>
          </Tooltip>
        </div>
      </footer>
    </div>
  );
}
