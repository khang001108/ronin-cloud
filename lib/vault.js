const enc = new TextEncoder();
const key = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
  await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function seal(pw, data) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt), enc.encode(JSON.stringify(data)));
  localStorage.setItem('vault', JSON.stringify([salt, iv, new Uint8Array(c)].map(a => Array.from(a))));
}
export async function unseal(pw) {
  const v = localStorage.getItem('vault');
  if (!v) return [];
  const [salt, iv, c] = JSON.parse(v).map(a => new Uint8Array(a));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(pw, salt), c)));
}

export async function pack(pw, data) {
  const old = localStorage.getItem('vault');
  await seal(pw, data);
  const out = localStorage.getItem('vault');
  old ? localStorage.setItem('vault', old) : localStorage.removeItem('vault');
  return out;
}
export async function unpack(pw, str) {
  const old = localStorage.getItem('vault');
  localStorage.setItem('vault', str);
  try { return await unseal(pw); } finally { old ? localStorage.setItem('vault', old) : localStorage.removeItem('vault'); }
}
