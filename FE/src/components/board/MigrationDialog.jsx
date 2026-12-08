import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBoard } from '../../context/BoardContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useUI } from '../../context/UIContext.jsx';
import { detectLegacyBrowserKeys, parseBrowserBackup } from '../../utils/browserMigration.js';
import { Button } from '../ui/Button.jsx';
import { Select } from '../ui/FormControls.jsx';
import { Modal } from '../ui/Modal.jsx';

export function MigrationDialog() {
  const { migrationOpen, setMigrationOpen } = useUI();
  const { user } = useAuth();
  const { owner, importBrowserTasks } = useBoard();
  const { toast } = useToast();

  const [keys, setKeys] = useState([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [previewTasks, setPreviewTasks] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (!migrationOpen) return;
    const found = detectLegacyBrowserKeys(user?.username, owner);
    setKeys(found);
    setSelectedKey('');
    setPreviewTasks(null);
    setStatusMsg(
      found.length
        ? 'Choose a source to preview.'
        : 'No old data found at this address. You can select an exported browser-backup JSON file.'
    );
  }, [migrationOpen, user?.username, owner]);

  const validateAndShow = (rawText) => {
    setPreviewTasks(null);
    try {
      const parsed = parseBrowserBackup(rawText);
      const byteSize = new TextEncoder().encode(JSON.stringify({ tasks: parsed })).length;
      if (byteSize > 95000) {
        throw new Error('Backup is too large for the 100 KB import limit.');
      }
      setPreviewTasks(parsed);
      setStatusMsg(`${parsed.length} tasks ready for review. Existing database tasks will stay unchanged.`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleSourceChange = (key) => {
    setSelectedKey(key);
    if (!key) {
      setPreviewTasks(null);
      return;
    }
    try {
      validateAndShow(window.localStorage.getItem(key) || '{}');
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleFileChange = async (event) => {
    setSelectedKey('');
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    if (chosen.size > 1024 * 1024) {
      setStatusMsg('Choose a backup smaller than 1 MiB.');
      return;
    }
    try {
      const text = await chosen.text();
      validateAndShow(text);
    } catch {
      setStatusMsg('Could not read this file.');
    }
  };

  const handleDownloadBackup = () => {
    if (!previewTasks) return;
    const tasks = Object.fromEntries(previewTasks.map(({ legacyId, ...task }) => [legacyId, task]));
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ tasks }, null, 2)], { type: 'application/json' })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'flowforge-browser-backup.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleImport = async () => {
    if (!previewTasks || importing) return;
    setImporting(true);
    setStatusMsg('Importing your reviewed tasks…');
    try {
      const result = await importBrowserTasks(previewTasks);
      const msg = result.alreadyImported
        ? 'This exact backup was already imported. No duplicate tasks were added.'
        : `${result.imported} tasks imported. Your original browser data is still preserved.`;
      setStatusMsg(msg);
      toast({ type: 'success', title: msg });
    } catch (err) {
      setStatusMsg(`${err.message} Retrying this same backup is safe: duplicate imports are prevented.`);
    } finally {
      setImporting(false);
    }
  };

  return (
    <Modal
      open={migrationOpen}
      onClose={() => !importing && setMigrationOpen(false)}
      eyebrow="OLDER DATA MIGRATION"
      title="Bring your earlier work along"
      preventBackdropClose={importing}
      footer={
        <>
          <Button
            variant="secondary"
            disabled={!previewTasks || importing}
            onClick={handleDownloadBackup}
          >
            Download backup
          </Button>
          <Button
            variant="primary"
            disabled={!previewTasks}
            loading={importing}
            onClick={handleImport}
          >
            Import reviewed tasks
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-[14px] font-medium text-ink-2">
          Review your old tasks before importing them into this account. Their statuses, due dates
          and prerequisite links are preserved. Existing tasks stay unchanged; old activity and
          attachments are not imported.
        </p>

        <Select
          label="Saved data at this browser address"
          value={selectedKey}
          onChange={(e) => handleSourceChange(e.target.value)}
        >
          <option value="">Choose saved browser data</option>
          {keys.map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </Select>

        <div>
          <label
            htmlFor="migration-file-input"
            className="mb-2 block text-[14px] font-bold text-ink"
          >
            Or choose a browser-backup JSON file
          </label>
          <input
            id="migration-file-input"
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="block w-full rounded-[14px] border-2 border-ink bg-paper p-2.5 text-[14px] font-semibold"
          />
        </div>

        <p role="status" className="text-[14px] font-bold text-ink">
          {statusMsg}
        </p>

        {previewTasks && (
          <ul className="max-h-[200px] space-y-1.5 overflow-y-auto rounded-[16px] border-2 border-ink bg-cream p-3 text-[13px] font-semibold">
            {previewTasks.map((t) => (
              <li key={t.legacyId} className="truncate">
                {t.title} · {t.status} · {(t.dependsOn || []).length} prerequisite(s)
              </li>
            ))}
          </ul>
        )}

        <p className="text-[12px] font-medium text-ink-3">
          Up to 100 tasks and 100 KB per import. New database creation dates are assigned. Your
          original browser data is kept.
        </p>
      </div>
    </Modal>
  );
}
