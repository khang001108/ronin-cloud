self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
// Phát video/nhạc từng đoạn: trang web tải và giải mã đúng đoạn trình phát cần
async function stream(e, url) {
  const size = +url.searchParams.get('size'), type = url.searchParams.get('type');
  const m = /bytes=(\d+)-(\d*)/.exec(e.request.headers.get('range') || '');
  const start = m ? +m[1] : 0, end = Math.min(size - 1, m && m[2] ? +m[2] : Infinity, start + 1048575);
  const page = (e.clientId && await clients.get(e.clientId)) || (await clients.matchAll({ type: 'window' }))[0];
  const data = await new Promise(done => {
    const ch = new MessageChannel();
    ch.port1.onmessage = x => done(x.data);
    page.postMessage({ stream: url.pathname, start, end }, [ch.port2]);
  });
  if (!data) return Response.error();
  return new Response(data, { status: 206, headers: { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
}
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/stream/')) return e.respondWith(stream(e, url));
  e.respondWith(caches.open('v29').then(async c => {
    try { const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(e.request, r.clone()); return r; }
    catch { return (await c.match(e.request)) || Response.error(); }
  }));
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow('/')); });
