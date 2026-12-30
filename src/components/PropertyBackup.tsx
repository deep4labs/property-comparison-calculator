import { useRef, useState } from 'react';
import { DEMO_MODE } from '@/lib/demoMode';
import { Download, Upload } from 'lucide-react';
import type { Property } from '@/types';
import { MAX_BACKUP_BYTES, parseBackup, planImport, serializeBackup, type PropertyBackup as Backup } from '@/lib/propertyBackup';

type Notice = { kind: 'info' | 'error'; text: string };

export default function PropertyBackup({ properties, onCommit }: {
  properties: Property[];
  onCommit: (next: Property[]) => boolean;
}) {
  const [pending, setPending] = useState<Backup | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const request = useRef(0);

  const exportFile = () => {
    try {
      const json = serializeBackup(properties);
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'agyan360-property-backup-v1.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice({ kind: 'info', text: 'Backup download requested. Keep the file private; it can contain addresses and notes.' });
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not create a backup. No changes made.' });
    }
  };

  const selectFile = async (file: File | undefined) => {
    if (!file) return;
    const token = ++request.current;
    setReading(true);
    setPending(null);
    setNotice(null);
    try {
      if (file.size > MAX_BACKUP_BYTES) throw new Error('Backup exceeds the 1 MB limit. No changes made.');
      const backup = parseBackup(await file.text());
      if (token !== request.current) return;
      const plan = planImport(properties, backup.properties);
      setPending(backup);
      setNotice({
        kind: 'info',
        text: plan.added + ' new ' + (plan.added === 1 ? 'property' : 'properties') +
          ', ' + plan.skipped + ' already saved. Review and confirm to import.',
      });
    } catch (error) {
      if (token !== request.current) return;
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not read the backup. No changes made.' });
    } finally {
      if (token === request.current) setReading(false);
    }
  };

  const cancelImport = () => {
    request.current++;
    setReading(false);
    setPending(null);
    setNotice({ kind: 'info', text: 'Import cancelled. No changes made.' });
  };

  const confirmImport = () => {
    if (!pending) return;
    try {
      // Recompute immediately against the current view data, not the old preview.
      const plan = planImport(properties, pending.properties);
      if (plan.added && !onCommit(plan.next)) throw new Error('Browser storage changed or could not save the import. No changes made. Reload and retry.');
      setPending(null);
      setNotice({ kind: 'info', text: plan.added
        ? 'Import complete. ' + plan.added + ' ' + (plan.added === 1 ? 'property added' : 'properties added') +
          '; ' + plan.skipped + ' already saved.'
        : 'Nothing new to import. All matching properties kept without duplicates.' });
    } catch (error) {
      setPending(null);
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Import failed. No changes made.' });
    }
  };

  return (
    <section aria-labelledby="backup-title" className="no-print mt-6 rounded-2xl border border-slate-200 bg-white p-4">
      <h2 id="backup-title" className="font-display text-base font-bold text-navy-900">{DEMO_MODE ? 'Sample property export and import' : 'Move or back up saved properties'}</h2>
      <p className="mt-1 text-sm text-slate-600">
        {DEMO_MODE ? 'Download a sample JSON file and test preview, cancel, import and duplicate protection. The demo uses a separate local store.' : 'Download a private JSON file before switching website addresses or devices. On the new site, choose that file and confirm to add missing properties. Existing records are never overwritten.'}
      </p>
      <p className="mt-2 text-xs text-slate-600">
        {DEMO_MODE ? 'Demo backups are for fictitious examples only. Do not import your real property backup here. External images are disabled.' : 'Backup files may contain private addresses, notes and financing figures. The transfer itself stays in this browser; no upload or AI call. Only import your own file. Saved external image links may load in property cards after import.'}
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <button type="button" className="btn-secondary min-h-11" onClick={exportFile} disabled={!properties.length}>
          <Download size={18} aria-hidden="true" /> Download backup JSON
        </button>
        <button type="button" className="btn-secondary min-h-11" onClick={() => fileRef.current?.click()} disabled={reading || !!pending}>
          <Upload size={18} aria-hidden="true" /> Choose backup JSON
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Select property backup JSON file"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = '';
            void selectFile(file);
          }}
        />
      </div>
      {notice && <p role={notice.kind === 'error' ? 'alert' : 'status'} className={'mt-3 rounded-lg p-3 text-sm ' +
        (notice.kind === 'error' ? 'bg-red-50 text-red-800' : 'bg-navy-50 text-navy-900')}>{notice.text}</p>}
      {(reading || pending) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {pending && <button type="button" className="btn-primary min-h-11" onClick={confirmImport}>Confirm import</button>}
          <button type="button" className="btn-secondary min-h-11" onClick={cancelImport}>Cancel import</button>
        </div>
      )}
    </section>
  );
}
