const enc = new TextEncoder();
const key = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' },
  await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
export async function pack(pw, data) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(pw, salt), enc.encode(JSON.stringify(data)));
  return JSON.stringify([salt, iv, new Uint8Array(c)].map(a => Array.from(a)));
}
export async function unpack(pw, str) {
  const [salt, iv, c] = JSON.parse(str).map(a => new Uint8Array(a));
  return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(pw, salt), c)));
}
export const seal = async (pw, data) => localStorage.setItem('vault', await pack(pw, data));
export const unseal = async pw => { const v = localStorage.getItem('vault'); return v ? unpack(pw, v) : []; };
// Khóa đồng bộ suy ra từ mật khẩu đăng nhập
export const syncKey = async (pw, uid) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(`ronin-sync:${uid}:${pw}`)))].map(b => b.toString(16).padStart(2, '0')).join('');
