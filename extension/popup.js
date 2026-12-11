const DEFAULT = 'http://localhost:3000';
const server = document.getElementById('server');
const msg = document.getElementById('msg');
const go = document.getElementById('go');

chrome.storage.local.get({ server: DEFAULT }).then((s) => { server.value = s.server; });
server.addEventListener('change', () => chrome.storage.local.set({ server: server.value.trim().replace(/\/+$/, '') || DEFAULT }));

// Runs inside the video's page: its title, link, and the caption, description and hashtags the page shows.
function readPage() {
  const texts = (sel) => [...document.querySelectorAll(sel)].map((e) => e.innerText.trim()).filter(Boolean);
  const meta = (n) => document.querySelector(`meta[property="${n}"], meta[name="${n}"]`)?.content ?? '';
  const parts = [
    meta('og:description') || meta('description'),
    ...texts('#description-inline-expander, ytd-reel-video-renderer[is-active] h2, #title h1'), // YouTube and Shorts
    ...texts('article h1, div[role="dialog"] h1, article span[dir="auto"]'), // Instagram
  ];
  return { title: document.title, url: location.href, text: [...new Set(parts)].join('\n').slice(0, 6000) };
}

go.addEventListener('click', async () => {
  go.disabled = true;
  msg.textContent = '';
  const base = (await chrome.storage.local.get({ server: DEFAULT })).server;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const screenshot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 80 });
    let page = { title: tab.title, url: tab.url, text: '' };
    try {
      [{ result: page }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
    } catch { /* some pages can't be read; the screenshot is still enough */ }
    const res = await fetch(`${base}/api/capture`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...page, screenshot }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'The app could not take this capture.');
    await chrome.tabs.create({ url: `${base}/?share=${data.id}` });
    window.close();
  } catch (e) {
    msg.textContent = e instanceof TypeError ? `Can't reach the app at ${base}. Is it running?` : e.message;
    go.disabled = false;
  }
});
