// The code a computer shows to be linked: a prefix, the link's id and a one-time scan secret.
export const LINK_PREFIX = "kejasure-link:";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads a scanned code; null for any other QR code. */
export function parseLinkQr(text: string): { id: string; scan: string } | null {
  if (!text.startsWith(LINK_PREFIX)) return null;
  const [id, scan, ...rest] = text.slice(LINK_PREFIX.length).split(".");
  if (!id || !scan || rest.length > 0 || !UUID.test(id) || scan.length < 16 || scan.length > 128) return null;
  return { id, scan };
}

export function lastActiveLine(iso: string | null): string {
  if (!iso) return "Linked";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Linked";
  return `Last active ${date.toLocaleDateString(undefined, { day: "numeric", month: "short" })}, ${date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}
