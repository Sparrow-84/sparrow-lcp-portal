import { supabase } from '@/lib/supabase';

// Intake forms (SignWell) + admin-controlled section visibility.
// Schema lives in the staff repo: migration 0238_lcp_intake_signwell.sql.
// Everything here degrades safely if 0238 hasn't been applied yet:
// no intake card, and every section shows exactly as it did before.

export type IntakeStatus =
  | 'sending' | 'waiting_participant' | 'waiting_countersigner'
  | 'completed' | 'signed_backup' | 'declined' | 'canceled' | 'failed';

export interface IntakeItem {
  docId: string;
  packetKey: string;
  label: string;          // participant-facing, e.g. "Sign your program agreements"
  status: IntakeStatus;
  sortOrder: number;
}

export type SectionKey = 'curriculum' | 'encouragement' | 'homework_goals' | 'perks' | 'calendar';
export type SectionVisibility = Record<SectionKey, boolean>;

const ALL_VISIBLE: SectionVisibility = {
  curriculum: true, encouragement: true, homework_goals: true, perks: true, calendar: true,
};

/** Live = it was sent and hasn't failed/been canceled. */
const LIVE: IntakeStatus[] = ['sending', 'waiting_participant', 'waiting_countersigner', 'completed', 'signed_backup'];

/**
 * The family's current intake items: one per packet, newest live real send
 * first. Test-mode sends are left out of the participant's view.
 */
export async function getIntakeItems(familyId: string): Promise<IntakeItem[]> {
  const [{ data: docs, error: dErr }, { data: packets, error: pErr }] = await Promise.all([
    supabase.from('lcp_intake_documents')
      .select('id, packet_key, status, test_mode, created_at')
      .eq('family_id', familyId).eq('test_mode', false)
      .order('created_at', { ascending: false }),
    supabase.from('lcp_intake_packets').select('key, participant_label, sort_order'),
  ]);
  if (dErr || pErr || !docs || !packets) return [];
  const items: IntakeItem[] = [];
  for (const p of packets) {
    const forPacket = docs.filter((d) => d.packet_key === p.key);
    const live = forPacket.find((d) => LIVE.includes(d.status as IntakeStatus));
    if (!live) continue;
    items.push({
      docId: live.id,
      packetKey: p.key,
      label: p.participant_label,
      status: live.status as IntakeStatus,
      sortOrder: p.sort_order,
    });
  }
  return items.sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getSectionVisibility(): Promise<SectionVisibility> {
  const { data, error } = await supabase.from('lcp_portal_sections').select('key, visible');
  if (error || !data || data.length === 0) return ALL_VISIBLE;
  const v = { ...ALL_VISIBLE };
  for (const row of data) {
    if (row.key in v) v[row.key as SectionKey] = !!row.visible;
  }
  return v;
}

/**
 * Opens the participant's SignWell signing page in a new tab. The tab opens
 * inside the tap (so phones don't block it) and is pointed at the link once
 * the edge function returns it.
 */
export async function openIntakeSigning(docId: string): Promise<void> {
  const win = window.open('', '_blank');
  try {
    const { data, error } = await supabase.functions.invoke('signwell-intake-link', { body: { intakeDocumentId: docId } });
    if (error) {
      const ctx = (error as { context?: Response }).context;
      const b = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
      throw new Error(b?.error ?? error.message);
    }
    if (data?.error) throw new Error(data.error);
    if (win) win.location.href = data.url;
    else window.location.href = data.url;
  } catch (e) {
    win?.close();
    throw e;
  }
}
