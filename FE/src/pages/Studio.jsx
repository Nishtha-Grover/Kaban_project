import { useCallback, useEffect, useState } from 'react';
import {
  checkHealth,
  exportWorkspaceJson,
  fetchCollectionDocuments,
  fetchStudioInsights,
  seedDemoTasks,
} from '../api/studioApi.js';
import { Button } from '../components/ui/Button.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Chip } from '../components/ui/Chips.jsx';
import { Skeleton } from '../components/ui/Skeleton.jsx';
import { useBoard } from '../context/BoardContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const SCHEMAS = {
  users: {
    key: 'users',
    shortLabel: 'U',
    subtitle: 'Identity & ownership',
    title: 'Users',
    description: 'Account identity and workspace ownership.',
    connection: 'One person. One workspace.',
    relationship: 'Tasks, files and activity records reference their owner’s user ID.',
    from: 'User',
    to: 'Tasks',
    privacy: 'Password hashes and the internal workspace revision are excluded from public user serialization.',
    fields: [
      ['_id', 'ObjectId', 'Unique account identifier'],
      ['username', 'String', 'Unique, normalized account name'],
      ['displayName', 'String', 'Name shown in the workspace'],
      ['passwordHash', 'String', 'Private bcrypt hash · excluded by default'],
      ['workspaceRevision', 'Number', 'Internal transaction coordination'],
      ['createdAt', 'Date', 'Account creation timestamp'],
      ['updatedAt', 'Date', 'Last account update'],
    ],
  },
  tasks: {
    key: 'tasks',
    shortLabel: 'T',
    subtitle: 'Work in motion',
    title: 'Tasks',
    description: 'The work, deadlines and prerequisites behind your board.',
    connection: 'Progress is connected.',
    relationship: 'Each task belongs to a user. Prerequisites reference other tasks in that same workspace.',
    from: 'Task',
    to: 'Task[]',
    privacy: 'Task API queries include the authenticated owner. Dependency checks reject references outside that workspace.',
    fields: [
      ['_id', 'ObjectId', 'Unique task identifier'],
      ['owner', 'ObjectId', 'Reference → User'],
      ['title', 'String', 'Task name · up to 160 characters'],
      ['description', 'String', 'Supporting details'],
      ['status', 'String', 'todo / inprogress / done'],
      ['priority', 'String', 'low / medium / high / urgent'],
      ['category', 'String', 'Task grouping'],
      ['dueDate', 'String', 'Calendar date · YYYY-MM-DD or empty'],
      ['tags', 'String[]', 'Up to six unique tags'],
      ['dependsOn', 'ObjectId[]', 'References → prerequisite tasks'],
      ['createdAt', 'Date', 'Creation timestamp'],
      ['updatedAt', 'Date', 'Latest change'],
      ['__v', 'Number', 'Version used to detect conflicting edits'],
    ],
  },
  activities: {
    key: 'activities',
    shortLabel: 'A',
    subtitle: 'A history of progress',
    title: 'Activities',
    description: 'A record of changes, saved alongside the work itself.',
    connection: 'A lasting trace.',
    relationship: 'Activity records link to a user and optionally a task. Their messages remain after a task is deleted.',
    from: 'Activity',
    to: 'Task',
    privacy: 'The server creates audit messages and assigns the authenticated owner. Clients cannot submit their own audit records.',
    fields: [
      ['_id', 'ObjectId', 'Unique event identifier'],
      ['owner', 'ObjectId', 'Reference → User'],
      ['task', 'ObjectId', 'Optional reference → Task'],
      ['action', 'String', 'For example: create, edit, move, delete, upload'],
      ['message', 'String', 'Readable snapshot of the change'],
      ['createdAt', 'Date', 'When the event was recorded'],
    ],
  },
  attachments: {
    key: 'attachments',
    shortLabel: '↥',
    subtitle: 'File metadata',
    title: 'Attachments',
    description: 'Small metadata documents that describe your uploaded files.',
    connection: 'Files with context.',
    relationship: 'Each attachment references its task and owner. A generated storage key connects it to private file bytes.',
    from: 'Attachment',
    to: 'Task',
    privacy: 'Downloads check ownership of the task, metadata and blob. The private storage key is excluded from public responses.',
    fields: [
      ['_id', 'ObjectId', 'Unique attachment identifier'],
      ['owner', 'ObjectId', 'Reference → User'],
      ['task', 'ObjectId', 'Reference → Task'],
      ['originalName', 'String', 'Validated display filename'],
      ['storageKey', 'String', 'Private generated key · unique index'],
      ['mimeType', 'String', 'Validated file MIME type'],
      ['size', 'Number', 'File size in bytes · maximum 10 MiB'],
      ['createdAt', 'Date', 'Upload timestamp'],
      ['updatedAt', 'Date', 'Metadata timestamp'],
    ],
  },
  blobs: {
    key: 'blobs',
    shortLabel: '▤',
    subtitle: 'Private file bytes',
    title: 'File storage',
    description: 'Private file content, kept separate from readable metadata.',
    connection: 'Separate, together.',
    relationship: 'The storage key links attachment metadata to its bytes. Both are saved in one transaction.',
    from: 'Attachment',
    to: 'Blob',
    privacy: 'Binary data is excluded from default queries. The schema guide never requests or displays stored file bytes.',
    fields: [
      ['_id', 'ObjectId', 'Unique storage document identifier'],
      ['storageKey', 'String', 'Unique key matching attachment metadata'],
      ['owner', 'ObjectId', 'Reference → User'],
      ['data', 'Buffer', 'Private binary content · excluded by default'],
      ['createdAt', 'Date', 'Storage timestamp'],
    ],
  },
};

const COLLECTION_KEYS = ['users', 'tasks', 'activities', 'attachments', 'blobs'];

function RelationshipSummary({ record, collectionKey }) {
  const formatRef = (val) =>
    val
      ? `${val.title || val.displayName || val.username || val._id}${val.status ? ` · ${val.status}` : ''}`
      : 'Not available in this workspace';

  return (
    <div className="mb-3 space-y-1 rounded-[12px] border-2 border-ink/20 bg-cream p-3 text-[13px] font-semibold">
      {collectionKey === 'users' ? (
        <p>Your account has no outgoing references to populate.</p>
      ) : (
        <p>
          <strong className="mr-1.5 text-ink">Owner →</strong>
          <span className="text-ink-2">{formatRef(record.owner)}</span>
        </p>
      )}
      {Object.hasOwn(record, 'task') && (
        <p>
          <strong className="mr-1.5 text-ink">Task →</strong>
          <span className="text-ink-2">{formatRef(record.task)}</span>
        </p>
      )}
      {record.dependsOn && (
        record.dependsOn.length > 0 ? (
          record.dependsOn.map((dep, idx) => (
            <p key={idx}>
              <strong className="mr-1.5 text-ink">Prerequisite →</strong>
              <span className="text-ink-2">{formatRef(dep)}</span>
            </p>
          ))
        ) : (
          <p className="text-ink-3">No available prerequisite references.</p>
        )
      )}
    </div>
  );
}

function InsightChart({ title, rows = [], total, barColor }) {
  return (
    <article className="rounded-[20px] border-2 border-ink bg-cream/60 p-4">
      <h3 className="t-h4 mb-3 text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-[13px] font-semibold text-ink-3">No task data yet.</p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((row) => {
            const ratio = total ? Math.min(1, row.count / total) : 0;
            return (
              <div key={row._id}>
                <div className="mb-1 flex items-center justify-between text-[13px] font-bold">
                  <span className="capitalize text-ink">{row._id}</span>
                  <span className="tabular text-ink-2">{row.count}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full border border-ink bg-paper">
                  <div
                    className={`h-full origin-left ${barColor(row._id)}`}
                    style={{
                      transform: `scaleX(${ratio})`,
                      transition: 'transform 700ms var(--ease-expo)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </article>
  );
}

export default function Studio() {
  const { loadState } = useBoard();
  const { toast } = useToast();

  // Connection state
  const [conn, setConn] = useState({ status: 'Checking connection…', connected: false, loading: false });

  // Schema selection
  const [selectedCol, setSelectedCol] = useState('users');
  const [schemaMode, setSchemaMode] = useState('fields'); // fields | json

  // Explorer state
  const [page, setPage] = useState(1);
  const [expand, setExpand] = useState(false);
  const [explorer, setExplorer] = useState({
    loading: false,
    documents: [],
    total: 0,
    totalPages: 1,
    expanded: false,
    statusMsg: 'Loading documents…',
  });
  const [actionStatus, setActionStatus] = useState(
    'Demo tasks are added once per account, alongside existing work. JSON exports exclude file bytes and credentials.'
  );
  const [actionBusy, setActionBusy] = useState(false);

  // Insights state
  const [insights, setInsights] = useState({ loading: false, data: null, statusMsg: 'Running your workspace aggregation…' });

  // ℹ core React (not a new library): useCallback keeps health-check handler stable across refreshes.
  const checkConn = useCallback(async () => {
    setConn({ status: 'Checking connection…', connected: false, loading: true });
    try {
      const health = await checkHealth();
      const connected = health.database === 'connected';
      setConn({
        status: connected ? 'MongoDB connected · schema guide' : 'API online · MongoDB not connected',
        connected,
        loading: false,
      });
    } catch {
      setConn({
        status: 'API unavailable · schema guide still accessible',
        connected: false,
        loading: false,
      });
    }
  }, []);

  // ℹ core React (not a new library): useCallback keeps document-explorer fetcher stable across pagination.
  const loadDocuments = useCallback(
    async (col = selectedCol, targetPage = page, shouldExpand = expand) => {
      setExplorer((prev) => ({
        ...prev,
        loading: true,
        statusMsg: 'Loading your documents…',
      }));
      try {
        const res = await fetchCollectionDocuments(col, {
          page: targetPage,
          limit: 10,
          expand: shouldExpand,
        });
        setExplorer({
          loading: false,
          documents: res.documents || [],
          total: res.total || 0,
          totalPages: Math.max(1, res.totalPages || 1),
          expanded: Boolean(res.expanded),
          statusMsg: res.documents?.length
            ? `${res.total} document${res.total === 1 ? '' : 's'} in your ${
                col === 'users' ? 'account' : 'workspace'
              }. Select a document to inspect it.`
            : 'No documents on this page. Data created through the database APIs will appear here.',
        });
      } catch (err) {
        setExplorer({
          loading: false,
          documents: [],
          total: 0,
          totalPages: 1,
          expanded: false,
          statusMsg: err.message,
        });
      }
    },
    [selectedCol, page, expand]
  );

  // ℹ core React (not a new library): useCallback keeps insights aggregation fetcher stable.
  const loadInsights = useCallback(async () => {
    setInsights((prev) => ({
      ...prev,
      loading: true,
      statusMsg: 'Running your workspace aggregation…',
    }));
    try {
      const data = await fetchStudioInsights();
      setInsights({
        loading: false,
        data,
        statusMsg: 'Live aggregation for your workspace. Refresh to include subsequent changes.',
      });
    } catch (err) {
      setInsights({ loading: false, data: null, statusMsg: err.message });
    }
  }, []);

  useEffect(() => {
    checkConn();
    loadInsights();
  }, [checkConn, loadInsights]);

  useEffect(() => {
    loadDocuments(selectedCol, page, expand);
  }, [selectedCol, page, expand, loadDocuments]);

  const handleSeed = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionStatus('Adding the demo project…');
    try {
      const res = await seedDemoTasks();
      const msg = res.alreadySeeded
        ? 'This account already received the demo project. No duplicate tasks were added.'
        : 'Four linked demo tasks added. Select Tasks to inspect their dependencies.';
      setActionStatus(msg);
      toast({ type: 'info', title: msg });
      loadDocuments(selectedCol, 1, expand);
      loadInsights();
      loadState().catch(() => {});
    } catch (err) {
      setActionStatus(err.message);
      toast({ type: 'error', title: 'Demo seed failed', message: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const handleExport = async () => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionStatus('Preparing your JSON export…');
    try {
      const blob = await exportWorkspaceJson();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'flowforge-workspace.json';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setActionStatus('JSON export prepared. Check your browser downloads. Uploaded file bytes are excluded.');
      toast({ type: 'success', title: 'Workspace JSON downloaded.' });
    } catch (err) {
      setActionStatus(err.message);
      toast({ type: 'error', title: 'Export failed', message: err.message });
    } finally {
      setActionBusy(false);
    }
  };

  const schema = SCHEMAS[selectedCol];
  const activeColIdx = COLLECTION_KEYS.indexOf(selectedCol);

  return (
    <div className="space-y-6">
      {/* Connection Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border-2 border-ink bg-paper px-5 py-3.5 shadow-pop-sm">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded-full border-2 border-ink ${
              conn.connected ? 'bg-mint' : 'bg-coral'
            }`}
          />
          <span className="font-extrabold text-ink">Database Studio</span>
          <span className="text-ink-3">/</span>
          <span role="status" className="text-[14px] font-semibold text-ink-2">
            {conn.status}
          </span>
        </div>
        <Button size="sm" variant="secondary" loading={conn.loading} onClick={checkConn}>
          Check connection ↻
        </Button>
      </div>

      {/* Document Explorer */}
      <Card className="space-y-4 rounded-[28px]!">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="t-micro text-ink-3">YOUR LIVE DATABASE</p>
            <h2 className="t-h2 mt-0.5">Document explorer</h2>
          </div>
          <Chip tone="sun-100">Read only · your workspace</Chip>
        </div>

        <p className="text-[15px] font-medium text-ink-2">
          Choose a collection below to browse its documents. Private hashes, storage keys and file bytes are never displayed.
        </p>

        <div className="flex flex-wrap gap-3">
          <Button size="sm" variant="primary" disabled={actionBusy} onClick={handleSeed}>
            + Add 4 demo tasks
          </Button>
          <Button size="sm" variant="secondary" disabled={actionBusy} onClick={handleExport}>
            Export workspace JSON ↓
          </Button>
        </div>

        <p role="status" className="text-[13px] font-semibold text-ink-2">
          {actionStatus}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink/10 pt-3">
          <div className="flex items-center gap-3">
            <strong className="font-[family-name:var(--font-display)] text-[18px] capitalize text-ink">
              {selectedCol === 'blobs' ? 'File storage (metadata only)' : selectedCol}
            </strong>
            <label className="inline-flex cursor-pointer items-center gap-2 text-[14px] font-bold text-ink">
              <input
                type="checkbox"
                checked={expand}
                onChange={(e) => setExpand(e.target.checked)}
                className="h-4 w-4 accent-grape"
              />
              <span>Resolve relationships with populate</span>
            </label>
          </div>
          <Button
            size="sm"
            variant="secondary"
            loading={explorer.loading}
            onClick={() => loadDocuments(selectedCol, page, expand)}
          >
            Refresh documents ↻
          </Button>
        </div>

        <p className="text-[13px] font-medium text-ink-3">
          {expand
            ? 'Populate replaces reference IDs with owner and task summaries. Unavailable references appear as null or are omitted from arrays.'
            : 'Reference IDs are shown as stored. Enable populate to see the linked owner and task summaries.'}
        </p>

        <p role="status" className="text-[14px] font-bold text-ink">
          {explorer.statusMsg}
        </p>

        {explorer.loading ? (
          <div className="space-y-2.5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full rounded-[14px]" />
            ))}
          </div>
        ) : (
          <div className="space-y-2.5">
            {explorer.documents.map((doc) => (
              <details
                key={doc._id}
                className="rounded-[16px] border-2 border-ink bg-cream/60 px-4 py-3"
              >
                <summary className="cursor-pointer font-[family-name:var(--font-display)] text-[15px] font-extrabold text-ink">
                  {doc.title || doc.originalName || doc.username || doc.action || String(doc._id)}
                </summary>
                <div className="mt-3">
                  {explorer.expanded && (
                    <RelationshipSummary record={doc} collectionKey={selectedCol} />
                  )}
                  <pre className="overflow-x-auto rounded-[16px] bg-ink p-4 font-mono text-[13px] leading-[1.6] text-cream">
                    {JSON.stringify(doc, null, 2)}
                  </pre>
                </div>
              </details>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t-2 border-ink/10 pt-3 text-[13px] font-bold text-ink-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={page <= 1 || explorer.loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            ← Previous
          </Button>
          <span>
            Page {page} · {explorer.totalPages} total pages
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={page >= explorer.totalPages || explorer.loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next →
          </Button>
        </div>
      </Card>

      {/* Schema & Collections Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* Collections sliding nav */}
        <Card className="col-span-12 space-y-4 rounded-[28px]! lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="t-micro text-ink-3">COLLECTIONS</span>
            <Chip compact tone="sun">05</Chip>
          </div>

          <nav aria-label="Database collections" className="relative flex flex-col gap-1.5">
            <div
              aria-hidden="true"
              style={{
                transform: `translateY(${activeColIdx * 62}px)`,
                transition: 'transform 320ms var(--ease-spring)',
              }}
              className="pointer-events-none absolute top-0 right-0 left-0 h-14 rounded-[14px] border-2 border-ink bg-grape shadow-pop-sm"
            />
            {COLLECTION_KEYS.map((key) => {
              const item = SCHEMAS[key];
              const active = key === selectedCol;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active ? 'true' : 'false'}
                  onClick={() => {
                    setSelectedCol(key);
                    setPage(1);
                  }}
                  className={`relative z-10 flex h-14 items-center justify-between rounded-[14px] px-3 text-left transition-colors ${
                    active ? 'text-white' : 'text-ink hover:bg-grape-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border-2 border-ink bg-paper text-[13px] font-extrabold text-ink">
                      {item.shortLabel}
                    </span>
                    <div>
                      <p className="text-[14px] font-extrabold leading-tight">{item.title}</p>
                      <p className={`text-[12px] font-medium ${active ? 'text-white/80' : 'text-ink-3'}`}>
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold">↗</span>
                </button>
              );
            })}
          </nav>

          <div className="rounded-[16px] border-2 border-ink bg-cream-2 p-3.5 text-[13px]">
            <p className="font-extrabold text-ink">Everything has a place.</p>
            <p className="mt-0.5 font-medium text-ink-2">
              Owner references keep each person’s workspace separate.
            </p>
          </div>
        </Card>

        {/* Schema preview */}
        <Card className="col-span-12 space-y-4 rounded-[28px]! lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="t-micro text-ink-3">SCHEMA GUIDE</p>
              <h2 className="t-h2 mt-0.5">{schema.title}</h2>
              <p className="mt-1 text-[14px] font-medium text-ink-2">{schema.description}</p>
            </div>
            <div className="flex gap-1.5 rounded-full border-2 border-ink bg-cream p-1">
              {[
                { id: 'fields', label: 'Fields' },
                { id: 'json', label: 'JSON outline' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={schemaMode === m.id ? 'true' : 'false'}
                  onClick={() => setSchemaMode(m.id)}
                  className={`rounded-full px-3.5 py-1 text-[13px] font-extrabold transition-colors ${
                    schemaMode === m.id ? 'bg-grape text-white' : 'text-ink'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {schemaMode === 'fields' ? (
            <div className="overflow-x-auto rounded-[16px] border-2 border-ink">
              <table className="w-full border-collapse text-left text-[14px]">
                <thead className="border-b-2 border-ink bg-cream-2">
                  <tr>
                    <th scope="col" className="px-4 py-2.5 font-extrabold">Field</th>
                    <th scope="col" className="px-4 py-2.5 font-extrabold">Type</th>
                    <th scope="col" className="px-4 py-2.5 font-extrabold">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/15 bg-paper">
                  {schema.fields.map(([name, type, purpose]) => (
                    <tr key={name}>
                      <td className="px-4 py-2.5 font-mono text-[13px] font-bold text-grape">{name}</td>
                      <td className="px-4 py-2.5 font-mono text-[13px] text-ink-2">{type}</td>
                      <td className="px-4 py-2.5 font-medium text-ink-2">{purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="overflow-x-auto rounded-[20px] bg-ink p-5 font-mono text-[13px] leading-[1.6] text-cream">
              {'// Schema outline — types only, not a stored document\n' +
                JSON.stringify(
                  Object.fromEntries(schema.fields.map(([name, type]) => [name, `<${type}>`])),
                  null,
                  2
                )}
            </pre>
          )}

          <div className="grid gap-4 pt-2 sm:grid-cols-2">
            <div className="rounded-[18px] border-2 border-ink bg-sun-100 p-4">
              <p className="t-micro text-ink-2">THE CONNECTION</p>
              <h3 className="t-h4 mt-1">{schema.connection}</h3>
              <p className="mt-1 text-[13px] font-medium text-ink-2">{schema.relationship}</p>
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink bg-paper px-3 py-1 text-[12px] font-extrabold">
                <span>{schema.from}</span>
                <span aria-hidden="true">→</span>
                <span>{schema.to}</span>
              </div>
            </div>
            <div className="rounded-[18px] border-2 border-ink bg-mint-100 p-4">
              <p className="t-micro text-mint-700">PRIVATE BY DESIGN</p>
              <h3 className="t-h4 mt-1">Owner isolation</h3>
              <p className="mt-1 text-[13px] font-medium text-ink-2">{schema.privacy}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Insights Panel */}
      <Card className="space-y-5 rounded-[28px]!">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="t-micro text-ink-3">THE BIGGER PICTURE</p>
            <h2 className="t-h2 mt-0.5">From documents to insights.</h2>
          </div>
          <Button size="sm" variant="secondary" loading={insights.loading} onClick={loadInsights}>
            Refresh insights ↻
          </Button>
        </div>

        <p role="status" className="text-[14px] font-bold text-ink-2">
          {insights.statusMsg}
        </p>

        {insights.loading && <Skeleton className="h-44 w-full rounded-[20px]" />}

        {insights.data && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: 'Tasks', value: insights.data.total },
                { label: 'Completed', value: insights.data.completed },
                { label: 'Completion', value: `${insights.data.completionPercent}%` },
                { label: 'Dependency links', value: insights.data.dependencyLinks },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-[18px] border-2 border-ink bg-cream p-4"
                >
                  <span className="t-micro text-ink-3">{m.label}</span>
                  <p className="tabular mt-1 font-[family-name:var(--font-display)] text-[32px] font-extrabold leading-none">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <InsightChart
                title="Work by status"
                rows={insights.data.statuses}
                total={insights.data.total}
                barColor={(id) =>
                  id === 'done' ? 'bg-mint' : id === 'inprogress' ? 'bg-sun' : 'bg-grape'
                }
              />
              <InsightChart
                title="Priority mix"
                rows={insights.data.priorities}
                total={insights.data.total}
                barColor={(id) =>
                  id === 'urgent'
                    ? 'bg-coral'
                    : id === 'high'
                      ? 'bg-tangerine'
                      : id === 'medium'
                        ? 'bg-sky'
                        : 'bg-lilac'
                }
              />
              <InsightChart
                title="Top categories"
                rows={insights.data.categories}
                total={insights.data.total}
                barColor={() => 'bg-grape'}
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div>
                <h3 className="t-h4 mb-2.5">How MongoDB builds this view</h3>
                <ol className="list-decimal space-y-1.5 pl-5 text-[14px] font-medium text-ink-2">
                  {(insights.data.stages || []).map((st, idx) => (
                    <li key={idx}>{st}</li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="t-h4 mb-1">Task indexes</h3>
                <p className="mb-3 text-[13px] font-medium text-ink-3">
                  Schema definitions checked against indexes installed in MongoDB. This is not a query-speed benchmark.
                </p>
                <div className="space-y-2">
                  {(insights.data.indexes || []).map((idx, i) => (
                    <article
                      key={i}
                      className="rounded-[14px] border-2 border-ink bg-cream/60 p-3 text-[13px]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <code className="rounded bg-ink px-2 py-0.5 font-mono text-[12px] text-cream">
                          {JSON.stringify(idx.key)}
                        </code>
                        <strong className={idx.installed ? 'text-mint-700' : 'text-coral-700'}>
                          {idx.installed
                            ? '✓ Installed in MongoDB'
                            : 'Not installed — check database setup'}
                        </strong>
                      </div>
                      <p className="mt-1.5 font-medium text-ink-2">{idx.purpose}</p>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
