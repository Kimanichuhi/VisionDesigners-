/** Formatting helpers shared by every module. */
export function fmtKES(value: number | string | null | undefined): string {
  return 'KES ' + Number(value || 0).toLocaleString('en-KE');
}

/** Escape text before putting it into an HTML string (used for print sheets). */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch] as string,
  );
}

/** Remove all whitespace and lowercase, for forgiving ID / phone lookups. */
export const compact = (value: string): string => value.replace(/\s+/g, '').toLowerCase();

/** Today's date as YYYY-MM-DD in the shop's local time (matches the date columns). */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "2027-01-15" -> "Fri 15 Jan". Unknown input is returned unchanged. */
export function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(`${iso.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Whole days from today to an ISO date (negative = overdue). */
export function daysUntil(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const target = new Date(`${iso.slice(0, 10)}T00:00:00`).getTime();
  const today = new Date(`${todayIso()}T00:00:00`).getTime();
  return Number.isNaN(target) ? null : Math.round((target - today) / 86_400_000);
}
