// Validation for everything that arrives from a phone share, the Chrome extension or the page.

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // kept small for upload speed
const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

const asUrl = (s) => {
  try { const u = new URL(String(s ?? '').trim()); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; }
};

// Android puts the link either in `url` or inside `text` ("Check out this reel! https://...").
export function sharedLink(text, url) {
  if (asUrl(url)) return String(url).trim();
  const m = String(text ?? '').match(/https?:\/\/[^\s<>"']+/);
  const link = m?.[0].replace(/[).,!?]+$/, '');
  return link && asUrl(link) ? link : null;
}

export function youtubeId(link) {
  const u = asUrl(link);
  if (!u) return null;
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let id = null;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com') id = u.searchParams.get('v') ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/)?.[1];
  return /^[\w-]{11}$/.test(id ?? '') ? id : null;
}

export function isInstagram(link) {
  const u = asUrl(link);
  return !!u && /(^|\.)instagram\.com$/.test(u.hostname);
}

export function parseImage(dataUrl) {
  const m = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ''));
  if (!m || !IMAGE_TYPES.has(m[1]) || Math.floor((m[2].length * 3) / 4) > MAX_IMAGE_BYTES) return null;
  return { media_type: m[1], data: m[2] };
}

export function parseLocation(lat, lng) {
  if (lat == null || lng == null || lat === '' || lng === '') return null;
  const [a, b] = [Number(lat), Number(lng)];
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null;
}
