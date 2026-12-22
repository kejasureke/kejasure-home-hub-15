/** Turns a picture path from the website's sample set into an address the phone can load. */
export function siteUrl(path: string): string | undefined {
  if (/^https?:\/\//.test(path)) return path;
  const base = process.env.EXPO_PUBLIC_LOVABLE_API_URL;
  return base ? `${base.replace(/\/+$/, "")}${path}` : undefined;
}
