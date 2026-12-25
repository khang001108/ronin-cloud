import { Storage } from 'megajs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
const key = () => createHash('sha256').update(process.env.LITE_SECRET).digest();
export const seal = o => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv), d = Buffer.concat([c.update(JSON.stringify(o)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const unseal = s => { const b = Buffer.from(s, 'base64url'), c = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([c.update(b.subarray(28)), c.final()])); };
export async function session(c) {
  const s = Storage.fromJSON(unseal(c));
  await s.reload(true);
  const map = new Map(), walk = n => (n.children || []).forEach(x => { map.set(x.nodeId, x); walk(x); });
  walk(s.root);
  return { s, map };
}

