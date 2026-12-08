import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../components/ui/Button.jsx';
import { Chip, PriorityPill, TagChip } from '../components/ui/Chips.jsx';
import { Input, Textarea } from '../components/ui/FormControls.jsx';
import { AlertIcon, CheckIcon, LockIcon, SearchIcon, UnlockIcon } from '../components/ui/Icons.jsx';
import { Modal } from '../components/ui/Modal.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { addDaysYmd, formatYmd, nextMondayYmd } from '../utils/deadlines.js';
import { fuzzyMatch } from '../utils/fuzzy.js';
import { wouldCreateCycle } from '../utils/graph.js';
import { parseTags, priorityGuidance } from '../utils/taskLabels.js';

const PRIORITIES = [
  { id: 'low', label: 'Low', bg: 'bg-lilac-100' },
  { id: 'medium', label: 'Medium', bg: 'bg-sky-100' },
  { id: 'high', label: 'High', bg: 'bg-tangerine-100' },
  { id: 'urgent', label: 'Urgent', bg: 'bg-coral-100' },
];

export default function TaskModal() {
  const { taskId } = useParams();
  const isNew = taskId === 'new';
  const navigate = useNavigate();
  const location = useLocation();
  const draft = location.state?.draft || null;

  const { tasks, status: boardStatus, addTask, updateTask, loadState } = useBoard();
  const { toast } = useToast();

  const existing = !isNew ? tasks[taskId] : null;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [category, setCategory] = useState('General');
  const [dueDate, setDueDate] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [dependsOn, setDependsOn] = useState([]);
  const [depSearch, setDepSearch] = useState('');
  const [cycleErrorIds, setCycleErrorIds] = useState(null);
  const [shakingDepId, setShakingDepId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isConflict, setIsConflict] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirtyConfirm, setDirtyConfirm] = useState(false);

  // ℹ core React (not a new library): useRef snapshots initial form values to detect unsaved changes accurately.
  const initialSnapshotRef = useRef('');
  // ℹ core React (not a new library): useRef guards against re-seeding form fields while user edits.
  const seededKeyRef = useRef('');

  useEffect(() => {
    if (!isNew && boardStatus === 'ready' && !existing) {
      toast({ type: 'warn', title: 'This task no longer exists.' });
      navigate('/workspace/board', { replace: true });
    }
  }, [isNew, boardStatus, existing, toast, navigate]);

  useEffect(() => {
    const key = isNew ? `new:${JSON.stringify(draft || {})}` : `edit:${existing?.id}:${existing?.version}`;
    if (seededKeyRef.current === key) return;
    if (!isNew && !existing) return;

    seededKeyRef.current = key;
    const init = existing
      ? {
          title: existing.title || '',
          description: existing.description || '',
          priority: existing.priority || 'medium',
          category: existing.category || 'General',
          dueDate: existing.dueDate || '',
          tagsText: (existing.tags || []).join(', '),
          dependsOn: existing.dependsOn || [],
        }
      : {
          title: draft?.title || '',
          description: draft?.description || '',
          priority: draft?.priority || 'medium',
          category: draft?.category || 'General',
          dueDate: draft?.dueDate || '',
          tagsText: (draft?.tags || []).join(', '),
          dependsOn: draft?.dependsOn || [],
        };

    setTitle(init.title);
    setDescription(init.description);
    setPriority(init.priority);
    setCategory(init.category);
    setDueDate(init.dueDate);
    setTagsText(init.tagsText);
    setDependsOn(init.dependsOn);
    setErrorMsg('');
    setIsConflict(false);
    setCycleErrorIds(null);
    initialSnapshotRef.current = JSON.stringify(init);
  }, [isNew, existing, draft]);

  const currentSnapshot = JSON.stringify({
    title,
    description,
    priority,
    category,
    dueDate,
    tagsText,
    dependsOn,
  });
  const isDirty = Boolean(initialSnapshotRef.current && currentSnapshot !== initialSnapshotRef.current);

  const requestClose = () => {
    if (saving) return;
    if (isDirty && !dirtyConfirm) {
      setDirtyConfirm(true);
      return;
    }
    navigate('/workspace/board');
  };

  // ℹ core React (not a new library): useMemo builds sorted datalist category suggestions.
  const categorySuggestions = useMemo(() => {
    return [
      ...new Set([
        'General',
        'College',
        'Personal',
        'Project',
        ...Object.values(tasks).map((t) => t.category || 'General'),
      ]),
    ].sort();
  }, [tasks]);

  // ℹ core React (not a new library): useMemo filters other tasks for the searchable dependency picker.
  const otherTasks = useMemo(() => {
    const list = Object.values(tasks).filter((t) => t.id !== taskId);
    const q = depSearch.trim();
    if (!q) return list;
    return list
      .map((t) => ({ task: t, match: fuzzyMatch(q, `${t.title} ${t.category || ''}`) }))
      .filter((entry) => entry.match)
      .sort((a, b) => b.match.score - a.match.score)
      .map((entry) => entry.task);
  }, [tasks, taskId, depSearch]);

  const toggleDependency = (depId) => {
    setCycleErrorIds(null);
    setErrorMsg('');
    if (dependsOn.includes(depId)) {
      setDependsOn((prev) => prev.filter((id) => id !== depId));
      return;
    }
    if (!isNew) {
      const cycle = wouldCreateCycle(tasks, taskId, depId);
      if (cycle) {
        setCycleErrorIds(cycle);
        setShakingDepId(depId);
        window.setTimeout(() => setShakingDepId(null), 450);
        return;
      }
    }
    setDependsOn((prev) => [...prev, depId]);
  };

  const parsedTags = parseTags(tagsText);

  const pendingPrereqs = dependsOn
    .map((id) => tasks[id])
    .filter((t) => !t || t.status !== 'done');

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (saving) return;
    setErrorMsg('');
    setIsConflict(false);

    if (!isNew && !existing) {
      setErrorMsg('This task was removed while the editor was open. Close the form and create a new task if needed.');
      return;
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMsg('Title is required.');
      document.getElementById('modal-task-title')?.focus();
      return;
    }

    if (!isNew) {
      for (const depId of dependsOn) {
        const cycle = wouldCreateCycle(tasks, taskId, depId);
        if (cycle) {
          setCycleErrorIds(cycle);
          setErrorMsg(`Cannot depend on “${tasks[depId]?.title || depId}”. It creates a cycle.`);
          return;
        }
      }
    }

    if (parsedTags.length > 6 || parsedTags.some((tag) => tag.length > 30)) {
      setErrorMsg('Use no more than 6 unique tags, with at most 30 characters each.');
      document.getElementById('modal-task-tags')?.focus();
      return;
    }

    const payload = {
      title: trimmedTitle,
      description: description.trim(),
      priority,
      category: category.trim() || 'General',
      dueDate,
      tags: parsedTags,
      dependsOn,
    };

    setSaving(true);
    try {
      if (isNew) {
        await addTask(payload);
        toast({ type: 'success', title: 'Task created.' });
      } else {
        await updateTask(taskId, payload);
        toast({ type: 'success', title: 'Saved.' });
      }
      navigate('/workspace/board');
    } catch (err) {
      setErrorMsg(err.message);
      if (err.status === 409) setIsConflict(true);
    } finally {
      setSaving(false);
    }
  };

  const now = new Date();
  const quickDates = [
    { label: 'Today', value: formatYmd(now) },
    { label: 'Tomorrow', value: addDaysYmd(now, 1) },
    { label: 'Next Mon', value: nextMondayYmd(now) },
    { label: '+1 week', value: addDaysYmd(now, 7) },
    { label: 'Clear', value: '' },
  ];

  const handleFormKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Modal
      open
      onClose={requestClose}
      eyebrow="TASK DETAILS"
      title={isNew ? 'Create task' : 'Edit task'}
      floMood={errorMsg ? 'worried' : 'idle'}
      preventBackdropClose={saving}
      footer={
        dirtyConfirm ? (
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <span className="text-[14px] font-bold text-coral-700">Discard changes?</span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setDirtyConfirm(false)}>
                Keep editing
              </Button>
              <Button size="sm" variant="danger" onClick={() => navigate('/workspace/board')}>
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <>
            <Button variant="secondary" size="md" disabled={saving} onClick={requestClose}>
              Cancel
            </Button>
            <Button variant="primary" size="md" loading={saving} onClick={handleSubmit}>
              Save task
            </Button>
          </>
        )
      }
    >
      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="space-y-5">
        {errorMsg && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border-2 border-coral bg-coral-100 px-4 py-3 text-[14px] font-bold text-coral-700 animate-[shake_360ms_var(--ease-expo)]"
          >
            <span className="flex items-center gap-2">
              <AlertIcon size={18} />
              <span>{errorMsg}</span>
            </span>
            {isConflict && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  seededKeyRef.current = '';
                  loadState().catch(() => {});
                }}
              >
                Reload task
              </Button>
            )}
          </div>
        )}

        <div>
          <Input
            id="modal-task-title"
            label="Title *"
            autoFocus
            maxLength={160}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirtyConfirm(false);
            }}
            placeholder="e.g. Complete JavaScript assignment"
          />
          {title.length >= 140 && (
            <p className="mt-1 text-right text-[12px] font-bold text-ink-3 tabular">
              {title.length}/160
            </p>
          )}
        </div>

        <Textarea
          id="modal-task-desc"
          label="Description"
          maxLength={3000}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
            setDirtyConfirm(false);
          }}
          placeholder="What needs to be done?"
        />

        {/* Priority segmented control */}
        <div>
          <span className="mb-2 block text-[14px] font-bold text-ink">Priority</span>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PRIORITIES.map((opt) => {
              const selected = priority === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected ? 'true' : 'false'}
                  onClick={() => {
                    setPriority(opt.id);
                    setDirtyConfirm(false);
                  }}
                  className={`flex h-14 items-center justify-between rounded-[16px] border-2 border-ink px-3.5 text-[14px] font-extrabold transition-[transform,box-shadow,background-color] ${
                    selected ? `${opt.bg} shadow-pop-sm -translate-y-0.5` : 'bg-paper hover:bg-cream-2'
                  }`}
                >
                  <PriorityPill priority={opt.id} />
                  {selected && <CheckIcon size={16} />}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[13px] font-medium text-ink-3">
            {priorityGuidance[priority]}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Input
              id="modal-task-category"
              label="Category"
              list="task-category-suggestions"
              maxLength={60}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setDirtyConfirm(false);
              }}
              placeholder="College, Personal…"
            />
            <datalist id="task-category-suggestions">
              {categorySuggestions.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <Input
              id="modal-task-due"
              type="date"
              label="Due date"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                setDirtyConfirm(false);
              }}
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickDates.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setDueDate(item.value);
                    setDirtyConfirm(false);
                  }}
                  className="rounded-full border-[1.5px] border-ink bg-cream-2 px-2.5 py-0.5 text-[11px] font-bold text-ink hover:bg-sun-100"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <Input
            id="modal-task-tags"
            label="Tags"
            value={tagsText}
            onChange={(e) => {
              setTagsText(e.target.value);
              setDirtyConfirm(false);
            }}
            help="Separate with commas. Up to 6 tags, 30 characters each."
            placeholder="JavaScript, Assignment"
          />
          {parsedTags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {parsedTags.slice(0, 6).map((tag) => (
                <TagChip
                  key={tag}
                  tag={tag}
                  onRemove={() =>
                    setTagsText(
                      parsedTags.filter((t) => t !== tag).join(', ')
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Dependency picker */}
        <div>
          <span className="mb-1 block text-[14px] font-bold text-ink">Dependencies</span>
          <p className="mb-2.5 text-[13px] font-medium text-ink-3">
            Selected tasks must be completed before this one can move forward.
          </p>

          <div className="relative mb-2.5">
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
            />
            <input
              type="search"
              aria-label="Filter prerequisites"
              value={depSearch}
              onChange={(e) => setDepSearch(e.target.value)}
              placeholder="Search tasks to link as prerequisites…"
              className="h-11 w-full rounded-[12px] border-2 border-ink bg-paper pl-10 pr-4 text-[14px] font-medium focus:shadow-[3px_3px_0_0_var(--color-grape)] focus:outline-none"
            />
          </div>

          {cycleErrorIds && (
            <div
              role="alert"
              className="mb-2.5 rounded-[14px] border-2 border-coral bg-coral-100 p-3 text-[13px] font-bold text-coral-700"
            >
              <p className="mb-1.5">That would create a loop:</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {cycleErrorIds.map((cid, i) => (
                  <span key={`${cid}-${i}`} className="inline-flex items-center gap-1.5">
                    {i > 0 && <span aria-hidden="true">→</span>}
                    <Chip compact tone="paper">
                      {tasks[cid]?.title || title || 'This task'}
                    </Chip>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="max-h-[240px] space-y-1.5 overflow-y-auto rounded-[16px] border-2 border-ink bg-cream/60 p-2">
            {otherTasks.length === 0 ? (
              <p className="p-4 text-center text-[13px] font-semibold text-ink-3">
                No other tasks available yet.
              </p>
            ) : (
              otherTasks.map((other) => {
                const checked = dependsOn.includes(other.id);
                return (
                  <button
                    key={other.id}
                    type="button"
                    role="checkbox"
                    aria-checked={checked ? 'true' : 'false'}
                    onClick={() => toggleDependency(other.id)}
                    className={`flex h-[52px] w-full items-center justify-between gap-3 rounded-[12px] border-2 px-3 text-left transition-colors ${
                      checked
                        ? 'border-ink bg-grape-100'
                        : 'border-transparent bg-paper hover:border-ink/30'
                    } ${shakingDepId === other.id ? 'animate-[shake_360ms_var(--ease-expo)]' : ''}`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] border-2 border-ink ${
                          checked ? 'bg-grape text-white' : 'bg-paper text-transparent'
                        }`}
                      >
                        <CheckIcon size={14} />
                      </span>
                      <span className="truncate text-[14px] font-bold text-ink">
                        {other.title}
                      </span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        aria-hidden="true"
                        className={`h-2.5 w-2.5 rounded-full border border-ink ${
                          other.status === 'done'
                            ? 'bg-mint'
                            : other.status === 'inprogress'
                              ? 'bg-sun'
                              : 'bg-grape'
                        }`}
                      />
                      <span className="text-[12px] font-semibold text-ink-3">
                        {other.category || 'General'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Live lock preview */}
          <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-bold text-ink-2">
            {pendingPrereqs.length > 0 ? (
              <>
                <LockIcon size={15} className="text-ink" />
                <span>
                  This task will wait until{' '}
                  <strong>
                    {pendingPrereqs.map((p) => p?.title || 'Missing task').join(', ')}
                  </strong>{' '}
                  {pendingPrereqs.length === 1 ? 'is' : 'are'} done.
                </span>
              </>
            ) : (
              <>
                <UnlockIcon size={15} className="text-mint-700" />
                <span>No pending prerequisites — ready to start.</span>
              </>
            )}
          </p>
        </div>
      </form>
    </Modal>
  );
}
