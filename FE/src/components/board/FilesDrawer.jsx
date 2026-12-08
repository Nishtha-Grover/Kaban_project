import { useCallback, useEffect, useRef, useState } from 'react';
import {
  attachmentDownloadUrl,
  deleteAttachment,
  listAttachments,
  uploadAttachment,
} from '../../api/attachmentsApi.js';
import { useBoard } from '../../context/BoardContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatBytes } from '../../utils/format.js';
import { Button } from '../ui/Button.jsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.jsx';
import { Drawer } from '../ui/Drawer.jsx';
import { EmptyState } from '../ui/EmptyState.jsx';
import { FileIcon, PaperclipIcon, UploadIcon } from '../ui/Icons.jsx';
import { Skeleton } from '../ui/Skeleton.jsx';

const ALLOWED_EXT = /\.(pdf|png|jpe?g|txt|csv|json)$/i;

function mimeBadgeStyle(mime = '') {
  if (mime.includes('pdf')) return 'bg-coral-100';
  if (mime.startsWith('image/')) return 'bg-sky-100';
  return 'bg-mint-100';
}

export function FilesDrawer({ open, task, onClose }) {
  const { loadState } = useBoard();
  const { toast } = useToast();

  const [files, setFiles] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [maxFileBytes, setMaxFileBytes] = useState(3 * 1024 * 1024);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  // ℹ core React (not a new library): useRef opens the hidden native file picker when clicking the dropzone.
  const inputRef = useRef(null);
  // ℹ core React (not a new library): useRef prevents out-of-order responses from overwriting the file list.
  const genRef = useRef(0);

  // ℹ core React (not a new library): useCallback keeps loadFiles stable for the open/page effect.
  const loadFiles = useCallback(
    async (targetPage = page) => {
      if (!task?.id) return;
      const gen = ++genRef.current;
      setLoading(true);
      setError('');
      try {
        const res = await listAttachments(task.id, targetPage);
        if (gen !== genRef.current) return;
        setMaxFileBytes(res.maxFileBytes || 3 * 1024 * 1024);
        if (!res.attachments.length && targetPage > 1) {
          setPage(targetPage - 1);
          return;
        }
        setFiles(res.attachments);
        setTotalPages(Math.max(1, res.totalPages || 1));
        setTotal(res.total || 0);
      } catch (err) {
        if (gen === genRef.current) setError(err.message || 'Could not load attachments.');
      } finally {
        if (gen === genRef.current) setLoading(false);
      }
    },
    [task?.id, page]
  );

  useEffect(() => {
    if (open && task?.id) {
      setPage(1);
      setError('');
    }
  }, [open, task?.id]);

  useEffect(() => {
    if (open && task?.id) {
      loadFiles(page);
    }
  }, [open, task?.id, page, loadFiles]);

  const maxMiB = Math.round((maxFileBytes / 1024 / 1024) * 10) / 10;

  const processUpload = async (fileList) => {
    if (!task?.id || uploading) return;
    if (!fileList || fileList.length !== 1) {
      setError('Choose one file at a time to upload.');
      return;
    }
    const chosen = fileList[0];
    if (!ALLOWED_EXT.test(chosen.name)) {
      setError('Unsupported file type. Use PDF, PNG, JPEG, TXT, CSV or JSON.');
      return;
    }
    if (!chosen.size || chosen.size > maxFileBytes) {
      setError(`Choose a nonempty file up to ${maxMiB} MiB.`);
      return;
    }

    setError('');
    setUploading(true);
    setUploadPct(0);
    try {
      await uploadAttachment(task.id, chosen, setUploadPct);
      toast({ type: 'success', title: `Uploaded “${chosen.name}”.` });
      await loadFiles(1);
      setPage(1);
      loadState().catch(() => {});
    } catch (err) {
      setError(`${err.message} Refresh the file list before retrying; the server may have saved it.`);
    } finally {
      setUploading(false);
      setUploadPct(0);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const confirmRemove = async () => {
    if (!removeTarget || !task?.id || removing) return;
    setRemoving(true);
    try {
      await deleteAttachment(task.id, removeTarget.id);
      toast({ type: 'info', title: `Removed “${removeTarget.originalName}”.` });
      setRemoveTarget(null);
      await loadFiles(page);
      loadState().catch(() => {});
    } catch (err) {
      setError(`${err.message} Refresh the list before trying again.`);
      setRemoveTarget(null);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        eyebrow="ATTACHMENTS"
        title={task?.title || 'Task files'}
        icon={<PaperclipIcon size={18} />}
        preventClose={uploading || removing}
      >
        <div className="space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              processUpload(e.dataTransfer.files);
            }}
            onClick={() => !uploading && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!uploading) inputRef.current?.click();
              }
            }}
            aria-label="Drop a file here or click to browse"
            className={`flex h-40 cursor-pointer flex-col items-center justify-center rounded-[20px] border-[3px] border-dashed border-ink px-4 text-center transition-transform duration-200 ${
              dragOver ? 'scale-[1.02] bg-mint-100' : 'bg-cream-2 hover:bg-sun-100/60'
            }`}
          >
            <UploadIcon
              size={36}
              className={`text-ink ${dragOver ? 'animate-[bounce_600ms_ease_infinite]' : ''}`}
            />
            <p className="mt-2 text-[15px] font-bold text-ink">
              Drop a file here or <span className="text-grape underline">browse</span>
            </p>
            <p className="mt-1 text-[12px] font-semibold text-ink-3">
              PDF, PNG, JPEG, TXT, CSV or JSON · up to {maxMiB} MiB each
            </p>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt,.csv,.json"
              className="sr-only"
              onChange={(e) => processUpload(e.target.files)}
            />
          </div>

          {uploading && (
            <div className="space-y-1.5" role="status">
              <div className="flex justify-between text-[12px] font-extrabold text-ink">
                <span>Uploading file…</span>
                <span className="tabular">{uploadPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-[5px] border border-ink bg-cream-2">
                <div
                  className="h-full bg-mint transition-[width] duration-150"
                  style={{ width: `${uploadPct}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-[12px] border-2 border-coral bg-coral-100 px-3.5 py-2.5 text-[13px] font-bold text-coral-700"
            >
              {error}
            </p>
          )}

          {/* File list */}
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-[72px] rounded-[16px]" />
              ))}
            </div>
          ) : files.length === 0 ? (
            <EmptyState
              floSize={76}
              mood="curious"
              title="No files yet."
              description="Add notes, references or your assignment."
            />
          ) : (
            <ul className="space-y-2.5">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex min-h-[72px] items-center justify-between gap-3 rounded-[16px] border-2 border-ink bg-paper p-3 shadow-pop-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border-2 border-ink ${mimeBadgeStyle(
                        file.mimeType
                      )}`}
                    >
                      <FileIcon size={18} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-extrabold text-ink">
                        {file.originalName}
                      </p>
                      <p className="truncate text-[12px] font-medium text-ink-3">
                        {formatBytes(file.size)} · {file.mimeType}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <a
                      href={attachmentDownloadUrl(task.id, file.id)}
                      download={file.originalName}
                      className="pop pop-interactive inline-flex h-9 items-center rounded-[10px] bg-paper px-3 text-[13px] font-bold text-ink hover:bg-cream-2"
                    >
                      Download
                    </a>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={removing}
                      onClick={() => setRemoveTarget(file)}
                      className="text-coral-700"
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {/* Pagination */}
          {total > 0 && (
            <div className="flex items-center justify-between border-t-2 border-ink/15 pt-3 text-[13px] font-bold text-ink-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={page <= 1 || loading || uploading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ← Prev
              </Button>
              <span role="status">
                {total} file{total === 1 ? '' : 's'} · Page {page} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                disabled={page >= totalPages || loading || uploading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </Button>
            </div>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={`Remove “${removeTarget?.originalName}”?`}
        message="This permanently removes the file from your workspace storage."
        confirmLabel="Remove file"
        loading={removing}
        onConfirm={confirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </>
  );
}
