import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchCollegeLibrary } from '../../api/libraryApi.js';
import { useBoard } from '../../context/BoardContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { Button } from '../ui/Button.jsx';
import { CategoryPill, PriorityPill } from '../ui/Chips.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { CheckIcon, SearchIcon } from '../ui/Icons.jsx';
import { Modal } from '../ui/Modal.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

export function LibraryModal() {
  const { libraryOpen, setLibraryOpen, burst } = useUI();
  const { importTasks } = useBoard();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [templates, setTemplates] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | loading | ready | error
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [importing, setImporting] = useState(false);

  // ℹ core React (not a new library): useCallback keeps loadLibrary stable when opening the modal.
  const loadLibrary = useCallback(async () => {
    setStatus('loading');
    setError('');
    try {
      const items = await fetchCollegeLibrary();
      setTemplates(items);
      setStatus('ready');
    } catch (err) {
      setError(err.message || 'Could not load the college task library.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    if (libraryOpen) {
      setQuery('');
      setSelectedIds([]);
      loadLibrary();
    }
  }, [libraryOpen, loadLibrary]);

  // ℹ core React (not a new library): useMemo filters library templates by title, course, or category.
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return templates;
    return templates.filter((item) =>
      `${item.title} ${item.description} ${item.course} ${item.category}`.toLowerCase().includes(q)
    );
  }, [templates, query]);

  const toggle = (externalId) => {
    setSelectedIds((prev) =>
      prev.includes(externalId) ? prev.filter((id) => id !== externalId) : [...prev, externalId]
    );
  };

  const selectVisible = () => {
    const visibleIds = visible.map((t) => t.externalId);
    setSelectedIds((prev) => [...new Set([...prev, ...visibleIds])]);
  };

  const handleImport = async () => {
    if (!selectedIds.length || importing) return;
    const chosen = templates.filter((t) => selectedIds.includes(t.externalId));
    setImporting(true);
    try {
      const count = await importTasks(chosen);
      burst({ count: 28 });
      toast({
        type: 'success',
        title: `Imported ${count} task${count === 1 ? '' : 's'} 🎓`,
      });
      setLibraryOpen(false);
      navigate('/workspace/board');
    } catch (err) {
      toast({ type: 'error', title: 'Import failed', message: err.message });
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={libraryOpen}
      onClose={() => !importing && setLibraryOpen(false)}
      eyebrow="COLLEGE TASK LIBRARY"
      title="Import college tasks"
      maxWidth="880px"
      preventBackdropClose={importing}
      footer={
        <>
          <Button variant="secondary" disabled={importing} onClick={() => setLibraryOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!selectedIds.length}
            loading={importing}
            onClick={handleImport}
          >
            {importing
              ? 'Importing…'
              : selectedIds.length
                ? `Import ${selectedIds.length} selected`
                : 'Import selected'}
          </Button>
        </>
      }
    >
      <p className="mb-4 text-[15px] font-medium text-ink-2">
        Choose useful student tasks such as assignments, exams, labs, coding practice and project work.
      </p>

      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon
            size={17}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-3"
          />
          <input
            type="search"
            aria-label="Find a template"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, course or category"
            className="h-11 w-full rounded-[12px] border-2 border-ink bg-paper pl-10 pr-4 text-[14px] font-semibold focus:shadow-[3px_3px_0_0_var(--color-grape)] focus:outline-none"
          />
        </div>
        <Button size="sm" variant="secondary" onClick={selectVisible} disabled={status !== 'ready'}>
          Select visible
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => setSelectedIds([])}
          disabled={!selectedIds.length}
        >
          Clear selection
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mb-3 text-[13px] font-extrabold text-ink-2"
      >
        {selectedIds.length} task{selectedIds.length === 1 ? '' : 's'} selected
      </p>

      {status === 'loading' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-[120px] rounded-[18px]" />
          ))}
        </div>
      )}

      {status === 'error' && (
        <EmptyState
          mood="worried"
          floSize={80}
          title="Could not load library"
          description={error}
          action={
            <Button size="sm" onClick={loadLibrary}>
              Try again
            </Button>
          }
        />
      )}

      {status === 'ready' && (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item) => {
            const selected = selectedIds.includes(item.externalId);
            return (
              <button
                key={item.externalId}
                type="button"
                role="checkbox"
                aria-checked={selected ? 'true' : 'false'}
                onClick={() => toggle(item.externalId)}
                className={`relative flex min-h-[120px] flex-col justify-between rounded-[18px] border-2 border-ink p-4 text-left transition-[transform,box-shadow,background-color] ${
                  selected ? 'bg-grape-100 shadow-pop' : 'bg-paper hover:bg-cream-2/60'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-3.5 right-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-ink ${
                    selected
                      ? 'bg-grape text-white animate-[pop-in_200ms_var(--ease-spring)]'
                      : 'bg-paper text-transparent'
                  }`}
                >
                  <CheckIcon size={14} />
                </span>

                <div className="pr-8">
                  <p className="t-micro text-ink-3">{item.course}</p>
                  <h2 className="mt-0.5 font-[family-name:var(--font-display)] text-[16px] font-extrabold leading-snug text-ink">
                    {item.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[13px] font-medium text-ink-2">
                    {item.description}
                  </p>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <CategoryPill category={item.category} />
                  <PriorityPill priority={item.priority} />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
