import { Storage } from 'megajs';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { Readable } from 'stream';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const key = () => createHash('sha256').update(process.env.LITE_SECRET).digest();
const seal = o => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv), d = Buffer.concat([c.update(JSON.stringify(o)), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]).toString('base64url'); };
const unseal = s => { const b = Buffer.from(s, 'base64url'), c = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); c.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([c.update(b.subarray(28)), c.final()])); };
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const size = n => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB');
const box = (bg, t) => `<span style="background:${bg};color:#fff;padding:1px 4px;font-size:11px;font-weight:bold">${t}</span>`;

const page = (body, cookie) => new Response(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ronin Share</title><style>
body{margin:0;font:14px sans-serif;background:#f2f2f5;color:#222}h1{margin:0;padding:8px;background:#d21f2b;color:#fff;font-size:17px}a{color:#1747b8;text-decoration:none}
.r{background:#fff;border-bottom:1px solid #ddd;padding:8px}input{font-size:14px;margin:3px 0;max-width:95%}small{color:#777}</style></head><body><h1>&#9729; Ronin Share</h1>${body}</body></html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', ...(cookie !== undefined && { 'Set-Cookie': `lite=${cookie}; Path=/lite; HttpOnly; Secure; SameSite=Lax; Max-Age=${cookie ? 86400 : 0}` }) } });
const form = msg => page(`<form class="r" method="post">${msg ? `<p>${box('#c00', '!')} ${esc(msg)}</p>` : ''}Email MEGA<br><input name="email"><br>Mật khẩu<br><input type="password" name="password"><br><input type="submit" value="Đăng nhập"></form>`);

async function session(req) {
  const c = req.headers.get('cookie')?.match(/lite=([\w-]+)/)?.[1];
  const s = Storage.fromJSON(unseal(c));
  await s.reload(true);
  const map = new Map(), walk = n => (n.children || []).forEach(x => { map.set(x.nodeId, x); walk(x); });
  walk(s.root);
  return { s, map };
}

export async function GET(req) {
  if (!process.env.LITE_SECRET) return page('<p class="r">Chưa bật: thêm biến môi trường LITE_SECRET trên Vercel rồi deploy lại.</p>');
  let st;
  try { st = await session(req); } catch { return form(); }
  const q = new URL(req.url).searchParams, f = st.map.get(q.get('f'));
  if (f && !f.directory) return new Response(Readable.toWeb(f.download({})), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(f.size), 'Content-Disposition': `attachment; filename="${f.name.replace(/[^\w. -]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(f.name)}` } });
  const dir = st.map.get(q.get('d')) || st.s.root;
  const rows = [...(dir.children || [])].sort((a, b) => b.directory - a.directory || a.name.localeCompare(b.name))
    .map(n => `<div class="r">${n.directory ? box('#e8a800', 'DIR') : box('#1747b8', 'FILE')} <a href="/lite?${n.directory ? 'd' : 'f'}=${encodeURIComponent(n.nodeId)}">${esc(n.name)}</a> <small>${n.directory ? '' : size(n.size)}</small></div>`).join('');
  return page(`<div class="r"><a href="/lite">&#8962; Gốc</a></div>${rows || '<div class="r">Trống</div>'}
<form class="r" method="post" enctype="multipart/form-data"><input type="hidden" name="d" value="${esc(q.get('d') || '')}"><input type="file" name="file"><br><input type="submit" value="Tải lên (tối đa 4 MB)"></form>
<form class="r" method="post"><input type="submit" name="out" value="Đăng xuất"></form>`);
}

export async function POST(req) {
  if (!process.env.LITE_SECRET) return GET(req);
  const data = await req.formData();
  const back = d => new Response(null, { status: 303, headers: { Location: '/lite' + (d ? '?d=' + encodeURIComponent(d) : '') } });
  if (data.get('out')) return page('<p class="r">Đã đăng xuất. <a href="/lite">Vào lại</a></p>', '');
  try {
    if (data.get('email')) {
      const s = await new Storage({ email: data.get('email'), password: data.get('password'), keepalive: false }).ready;
      return page('<p class="r">Đã đăng nhập. <a href="/lite">Mở kho file</a></p>', seal(s.toJSON()));
    }
    const file = data.get('file'), d = data.get('d'), { s, map } = await session(req);
    if (file?.size) await (map.get(d) || s.root).upload({ name: file.name, size: file.size }, Buffer.from(await file.arrayBuffer())).complete;
    return back(d);
  } catch (e) { return form(e.message); }
}
