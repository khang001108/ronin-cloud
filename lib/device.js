// Lưu liên kết trên máy này, mã hóa bằng khóa không xuất được nằm trong IndexedDB
const idb = (mode, fn) => new Promise((ok, no) => {
  const o = indexedDB.open('ronin', 1);
  o.onupgradeneeded = () => o.result.createObjectStore('k');
  o.onerror = () => no(o.error);
  o.onsuccess = () => { const r = fn(o.result.transaction('k', mode).objectStore('k')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); };
});
async function key() {
  let k = await idb('readonly', s => s.get(1));
  if (!k) { k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await idb('readwrite', s => s.put(k, 1)); }
  return k;
}
export async function keep(json) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(), new TextEncoder().encode(json));
  localStorage.setItem('device', JSON.stringify([Array.from(iv), Array.from(new Uint8Array(c))]));
}
export async function recall() {
  const v = localStorage.getItem('device');
  if (!v) return JSON.parse(sessionStorage.getItem('accs') || '[]');
  const [iv, c] = JSON.parse(v).map(a => new Uint8Array(a));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(), c)));
}
