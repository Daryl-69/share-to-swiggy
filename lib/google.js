// Google APIs, all behind one optional GOOGLE_API_KEY: Places (where a restaurant is),
// Cloud Vision web detection (reverse image search) and the YouTube Data API (video description and tags).

const key = () => process.env.GOOGLE_API_KEY;
export const hasGoogle = () => !!key();

async function json(url, init) {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Google API ${new URL(url).hostname} answered ${res.status}`);
  return res.json();
}

export async function findPlace(textQuery) {
  const data = await json('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json', 'X-Goog-Api-Key': key(),
      'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.googleMapsUri',
    },
    body: JSON.stringify({ textQuery, pageSize: 1 }),
  });
  const p = data.places?.[0];
  if (!p?.location) return null;
  return { name: p.displayName?.text ?? textQuery, address: p.formattedAddress ?? '', lat: p.location.latitude, lng: p.location.longitude, mapsUrl: p.googleMapsUri ?? null };
}

// Returns readable hints for Gemini, or null. Frames from new reels often match nothing online.
export async function webDetect(img) {
  const image = img.url ? { source: { imageUri: img.url } } : { content: img.data };
  const data = await json(`https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(key())}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests: [{ image, features: [{ type: 'WEB_DETECTION', maxResults: 10 }] }] }),
  });
  const w = data.responses?.[0]?.webDetection;
  const strip = (s) => String(s ?? '').replace(/<[^>]+>/g, '');
  const lines = [
    ...(w?.bestGuessLabels ?? []).map((l) => `Best guess: ${l.label}`),
    ...(w?.webEntities ?? []).filter((e) => e.description).slice(0, 8).map((e) => `Entity: ${e.description}`),
    ...(w?.pagesWithMatchingImages ?? []).slice(0, 6).map((p) => `Page: ${strip(p.pageTitle)} ${p.url}`),
  ];
  return lines.length ? lines.join('\n') : null;
}

// Title, channel, description and tags. Without a key, YouTube's oEmbed still gives the title and channel.
export async function youtubeInfo(id) {
  if (key()) {
    const data = await json(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${id}&key=${encodeURIComponent(key())}`);
    const s = data.items?.[0]?.snippet;
    if (s) return [s.title, `Channel: ${s.channelTitle}`, s.description, s.tags?.length ? `Tags: ${s.tags.join(', ')}` : ''].filter(Boolean).join('\n');
  }
  const o = await json(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
  return `${o.title}\nChannel: ${o.author_name}`;
}
