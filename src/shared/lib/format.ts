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
