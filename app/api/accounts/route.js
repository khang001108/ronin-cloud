import { createHash, timingSafeEqual } from 'crypto';
export const dynamic = 'force-dynamic';
const h = s => createHash('sha256').update(String(s)).digest();
const on = () => !!(process.env.MEGA_ACCOUNTS && process.env.ADMIN_PASSWORD);

export async function GET() { return Response.json({ on: on() }); }

export async function POST(req) {
  const { password } = await req.json().catch(() => ({}));
  if (!on() || !timingSafeEqual(h(password), h(process.env.ADMIN_PASSWORD))) {
    await new Promise(r => setTimeout(r, 2000));
    return new Response(null, { status: 401 });
  }
  try { return Response.json(JSON.parse(process.env.MEGA_ACCOUNTS), { headers: { 'Cache-Control': 'no-store' } }); }
  catch { return new Response(null, { status: 500 }); }
}
