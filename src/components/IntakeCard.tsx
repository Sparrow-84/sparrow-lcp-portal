import { useState } from 'react';
import { openIntakeSigning, type IntakeItem } from '@/lib/intake';

// "Finish getting set up" card at the top of Home while intake forms are open.
// Start opens the real SignWell form in a new tab. Nothing is marked done here:
// the item flips to Done when SignWell tells the portal she finished.

const DONE = new Set(['waiting_countersigner', 'completed', 'signed_backup']);

export function IntakeCard({ items }: { items: IntakeItem[] }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (items.length === 0 || items.every((i) => i.status === 'completed' || i.status === 'signed_backup')) return null;
  const todo = items.filter((i) => !DONE.has(i.status)).length;

  async function start(item: IntakeItem) {
    setBusy(item.docId);
    setError(null);
    try {
      await openIntakeSigning(item.docId);
    } catch (e) {
      setError(
        `${e instanceof Error ? e.message : 'Something went wrong.'} You can also open it from your email from Sparrow Systems via SignWell, or message Sparrow staff.`,
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border-2 border-sparrow-gold bg-sparrow-cream p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-sparrow-ink">Finish getting set up</p>
        {todo > 0 && (
          <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-sparrow-ink">{todo} to do</span>
        )}
      </div>
      {items.map((item) => {
        const done = DONE.has(item.status);
        return (
          <div key={item.docId} className="space-y-2 rounded-lg border border-sparrow-rule bg-white p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-medium text-sparrow-ink">{item.label}</p>
              {done && <span className="shrink-0 rounded-full bg-sparrow-sage px-2 py-0.5 text-xs font-semibold text-sparrow-green">Done ✓</span>}
            </div>
            {item.status === 'waiting_participant' && (
              <button
                onClick={() => void start(item)}
                disabled={busy === item.docId}
                className="w-full rounded-lg bg-sparrow-green py-2.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {busy === item.docId ? 'Opening…' : 'Start'}
              </button>
            )}
            {item.status === 'sending' && <p className="text-xs text-sparrow-gray">Getting this ready…</p>}
          </div>
        );
      })}
      {error && <p className="text-xs text-red-700">{error}</p>}
      <p className="text-xs text-sparrow-gray">You'll also find these in your email from Sparrow Systems via SignWell.</p>
    </div>
  );
}
