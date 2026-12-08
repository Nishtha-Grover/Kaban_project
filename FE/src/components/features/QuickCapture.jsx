import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useBoard } from '../../context/BoardContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { useFocusTrap } from '../../hooks/useFocusTrap.js';
import { fuzzyMatch } from '../../utils/fuzzy.js';
import { parseQuickTask } from '../../utils/parseQuickTask.js';
import { AlertIcon, BoltIcon, CalendarIcon, LockIcon } from '../ui/Icons.jsx';
import { Kbd } from '../ui/Kbd.jsx';
import { PriorityPill, TagChip } from '../ui/Chips.jsx';

const EXAMPLES = [
  'Finish DSA lab tomorrow !high #arrays',
  'Read ch. 4 on friday @Reading',
  'Write report after:"Collect data" in 3 days',
  'Pay hostel fees 15 dec !urgent',
];

export function QuickCapture() {
  const { quickCaptureOpen, closeQuickCapture } = useUI();
  const { tasks, addTask, undoLastAction } = useBoard();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [text, setText] = useState('');
  const [caret, setCaret] = useState(0);
  const [exampleIdx, setExampleIdx] = useState(0);
  const [capturedCount, setCapturedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [acIndex, setAcIndex] = useState(0);

  // ℹ core React (not a new library): useRef points to the capture panel for focus trapping and input focus.
  const panelRef = useRef(null);
  // ℹ core React (not a new library): useRef keeps input ref to update selection after chip/autocomplete edits.
  const inputRef = useRef(null);

  useFocusTrap(panelRef, quickCaptureOpen);

  useEffect(() => {
    if (!quickCaptureOpen) return;
    setErrorMsg('');
    const id = window.setInterval(() => setExampleIdx((i) => (i + 1) % EXAMPLES.length), 3500);
    return () => window.clearInterval(id);
  }, [quickCaptureOpen]);

  useEffect(() => {
    if (!quickCaptureOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeQuickCapture();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [quickCaptureOpen, closeQuickCapture]);

  // ℹ core React (not a new library): useMemo parses natural-language tokens cleanly on every keystroke.
  const parsed = useMemo(() => parseQuickTask(text, { tasks }), [text, tasks]);

  // Detect active after: fragment around caret for autocomplete
  // ℹ core React (not a new library): useMemo extracts the active after: token around the caret.
  const afterFragment = useMemo(() => {
    const before = text.slice(0, caret);
    const m = before.match(/(?:^|\s)after:(?:"([^"]*)|([^\s"]*))$/i);
    if (!m) return null;
    const q = m[1] ?? m[2] ?? '';
    const tokenStart = before.length - m[0].length + (m[0].startsWith(' ') ? 1 : 0);
    return { query: q, start: tokenStart, end: caret };
  }, [text, caret]);

  // ℹ core React (not a new library): useMemo filters autocomplete task suggestions using fuzzy scoring.
  const suggestions = useMemo(() => {
    if (!afterFragment) return [];
    return Object.values(tasks)
      .map((t) => ({ task: t, m: fuzzyMatch(afterFragment.query, t.title) }))
      .filter((x) => x.m)
      .sort((a, b) => b.m.score - a.m.score)
      .slice(0, 5)
      .map((x) => x.task);
  }, [afterFragment, tasks]);

  useEffect(() => {
    setAcIndex(0);
  }, [afterFragment?.query]);

  const insertAutocomplete = (task) => {
    if (!afterFragment) return;
    const inserted = `after:"${task.title}" `;
    const next = text.slice(0, afterFragment.start) + inserted + text.slice(afterFragment.end);
    setText(next);
    const nextPos = afterFragment.start + inserted.length;
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(nextPos, nextPos);
      setCaret(nextPos);
    });
  };

  const removeToken = (token) => {
    const next = (text.slice(0, token.start) + text.slice(token.end)).replace(/\s+/g, ' ').trimStart();
    setText(next);
    inputRef.current?.focus();
  };

  const titleTooLong = parsed.title.length > 160;
  const blockedSubmit =
    submitting || !parsed.title || parsed.unresolved.length > 0 || titleTooLong;

  const submitCapture = async (keepOpen = false) => {
    if (blockedSubmit) return;
    setSubmitting(true);
    setErrorMsg('');
    try {
      await addTask({
        title: parsed.title,
        priority: parsed.priority,
        dueDate: parsed.dueDate,
        tags: parsed.tags,
        category: parsed.category || 'General',
        dependsOn: parsed.dependsOn,
      });
      setCapturedCount((c) => c + 1);
      toast({
        type: 'success',
        title: `Captured: ${parsed.title}`,
        action: {
          label: 'Undo',
          onClick: () =>
            undoLastAction().catch((err) =>
              toast({ type: 'error', title: 'Undo failed', message: err.message })
            ),
        },
      });
      setText('');
      if (!keepOpen) closeQuickCapture();
      else window.requestAnimationFrame(() => inputRef.current?.focus());
    } catch (err) {
      setErrorMsg(err.message || 'Could not capture task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (event) => {
    if (suggestions.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setAcIndex((i) => (i + 1) % suggestions.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setAcIndex((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault();
        insertAutocomplete(suggestions[acIndex] || suggestions[0]);
        return;
      }
    }

    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      closeQuickCapture();
      navigate('/workspace/board/tasks/new', { state: { draft: parsed } });
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      submitCapture(event.shiftKey);
    }
  };

  if (!quickCaptureOpen) return null;

  // ℹ core React (not a new library): createPortal mounts Quick Capture cleanly over the workspace.
  return createPortal(
    <div
      className="fixed inset-0 z-80 flex items-start justify-center px-4 pt-[18vh]"
      style={{ backgroundColor: 'rgba(26, 16, 51, 0.55)', backdropFilter: 'blur(6px)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) closeQuickCapture();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Quick capture task"
        className="w-[min(680px,92vw)] rounded-[28px] border-2 border-ink bg-paper p-5 shadow-pop-xl animate-[rise-in_240ms_var(--ease-spring)]"
      >
        <div className="relative flex items-center gap-3">
          <BoltIcon size={28} className="shrink-0 text-grape" />
          <input
            ref={inputRef}
            autoFocus
            type="text"
            aria-label="Describe a task naturally"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setCaret(e.target.selectionStart || 0);
            }}
            onClick={(e) => setCaret(e.currentTarget.selectionStart || 0)}
            onKeyUp={(e) => setCaret(e.currentTarget.selectionStart || 0)}
            onKeyDown={handleKeyDown}
            placeholder="What needs doing?"
            className="h-16 w-full border-none bg-transparent font-[family-name:var(--font-display)] text-[22px] font-extrabold text-ink placeholder:text-ink-3 focus:outline-none"
          />
        </div>

        <p className="pl-10 text-[13px] font-semibold text-ink-3">
          Try: <span className="text-ink-2">{EXAMPLES[exampleIdx]}</span>
        </p>

        {/* Autocomplete dropdown for after: */}
        {suggestions.length > 0 && (
          <div className="mt-2 rounded-[16px] border-2 border-ink bg-cream p-1.5 shadow-pop-sm">
            {suggestions.map((task, idx) => (
              <button
                key={task.id}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertAutocomplete(task);
                }}
                className={`flex h-11 w-full items-center justify-between rounded-[10px] px-3 text-left text-[14px] font-bold ${
                  idx === acIndex ? 'bg-grape text-white' : 'text-ink hover:bg-paper'
                }`}
              >
                <span className="truncate">{task.title}</span>
                <span className="text-[11px] uppercase opacity-75">{task.status}</span>
              </button>
            ))}
          </div>
        )}

        {/* Live token chips */}
        <div className="mt-3 flex min-h-[44px] flex-wrap items-center gap-2 border-t-2 border-ink/10 pt-3">
          {parsed.tokens.map((tok, idx) => {
            if (tok.type === 'priority') {
              return (
                <span
                  key={`${tok.type}-${idx}`}
                  className="inline-flex items-center gap-1 animate-[pop-in_220ms_var(--ease-spring)]"
                >
                  <PriorityPill priority={tok.value} compact={false} />
                  <button
                    type="button"
                    aria-label={`Remove ${tok.label}`}
                    onClick={() => removeToken(tok)}
                    className="text-xs font-extrabold text-ink-2 hover:text-coral-700"
                  >
                    ×
                  </button>
                </span>
              );
            }
            if (tok.type === 'tag') {
              return (
                <TagChip
                  key={`${tok.type}-${idx}`}
                  tag={tok.value}
                  onRemove={() => removeToken(tok)}
                  className="animate-[pop-in_220ms_var(--ease-spring)]"
                />
              );
            }
            if (tok.type === 'unresolved') {
              return (
                <span
                  key={`${tok.type}-${idx}`}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border-2 border-coral bg-coral-100 px-3 text-[12px] font-bold text-coral-700 animate-[pop-in_220ms_var(--ease-spring)]"
                >
                  <span>{tok.label}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${tok.raw}`}
                    onClick={() => removeToken(tok)}
                    className="font-extrabold"
                  >
                    ×
                  </button>
                </span>
              );
            }
            return (
              <span
                key={`${tok.type}-${idx}`}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full border-[1.5px] border-ink px-3 text-[12px] font-bold animate-[pop-in_220ms_var(--ease-spring)] ${
                  tok.type === 'category'
                    ? 'bg-sky-100 text-ink'
                    : tok.type === 'dep'
                      ? 'bg-ink text-cream'
                      : 'bg-sun-100 text-ink'
                }`}
              >
                {tok.type === 'date' && <CalendarIcon size={13} />}
                {tok.type === 'dep' && <LockIcon size={12} />}
                <span>{tok.label}</span>
                <button
                  type="button"
                  aria-label={`Remove ${tok.label}`}
                  onClick={() => removeToken(tok)}
                  className="ml-0.5 font-extrabold opacity-80 hover:opacity-100"
                >
                  ×
                </button>
              </span>
            );
          })}

          {titleTooLong && (
            <span className="inline-flex h-7 items-center rounded-full border-2 border-coral bg-coral-100 px-3 text-[12px] font-bold text-coral-700">
              Title is {parsed.title.length}/160
            </span>
          )}
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mt-2 flex items-center gap-2 rounded-[12px] border-2 border-coral bg-coral-100 px-3 py-2 text-[13px] font-bold text-coral-700"
          >
            <AlertIcon size={16} />
            <span>{errorMsg}</span>
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/10 pt-3 text-[12px] font-bold text-ink-2">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <Kbd>↵</Kbd> Create
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>⇧↵</Kbd> Create &amp; add another
            </span>
            <span className="inline-flex items-center gap-1">
              <Kbd>⌘↵</Kbd> More options
            </span>
          </div>
          <span className="tabular text-ink-3">{capturedCount} captured this session</span>
        </div>
      </div>
    </div>,
    document.body
  );
}
