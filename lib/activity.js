import { db } from './supa';
// Lịch sử dùng chung giữa các máy cùng tài khoản
export const device = () => {
  let d = localStorage.getItem('device-name');
  if (!d) { d = (/Android|iPhone/i.test(navigator.userAgent) ? 'Điện thoại ' : 'Máy tính ') + Math.random().toString(36).slice(2, 5); localStorage.setItem('device-name', d); }
  return d;
};
const signed = async () => db && (await db.auth.getSession()).data.session;
export const send = async (action, detail) => { if (await signed()) await db.from('activity').insert({ device: device(), action, detail: detail.slice(0, 1000) }); };
export const fetchAll = async () => ((await signed()) ? (await db.from('activity').select('*').order('id', { ascending: false }).limit(200)).data : null);
export const wipe = async () => { if (await signed()) await db.from('activity').delete().gt('id', 0); };
export function watch(onOther) {
  if (!db) return () => {};
  const ch = db.channel('activity').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity' }, p => { if (p.new.device !== device()) onOther(p.new); }).subscribe();
  return () => { db.removeChannel(ch); };
}
