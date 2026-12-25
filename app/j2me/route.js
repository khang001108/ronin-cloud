import { Storage } from 'megajs';
import { Readable } from 'stream';
import { seal, session } from '../../lib/session';
export const maxDuration = 60;
export const dynamic = 'force-dynamic';
const text = (s, status = 200) => new Response(s, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

export async function POST(req) {
  if (!process.env.LITE_SECRET) return text('Thiếu LITE_SECRET', 503);
  const [email, password] = (await req.text()).split('\n');
  try { return text(seal((await new Storage({ email, password, keepalive: false }).ready).toJSON())); }
  catch (e) { return text(e.message, 401); }
}
export async function GET(req) {
  let st;
  try { st = await session(req.headers.get('x-t')); } catch { return text('Hết phiên, đăng nhập lại', 401); }
  const q = new URL(req.url).searchParams, f = st.map.get(q.get('f'));
  if (f && !f.directory) return new Response(Readable.toWeb(f.download({})), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Length': String(f.size) } });
  const dir = st.map.get(q.get('d')) || st.s.root;
  return text([...(dir.children || [])].sort((a, b) => b.directory - a.directory || a.name.localeCompare(b.name))
    .map(n => [n.directory ? 'D' : 'F', n.nodeId, n.name.replace(/[\t\n]/g, ' '), n.size || 0].join('\t')).join('\n'));
}
