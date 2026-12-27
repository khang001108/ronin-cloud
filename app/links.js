'use client';
import { T } from '../lib/tx';
import { useEffect, useState } from 'react';
import { Loader2, Copy, Download, Send, X, Trash2, Pencil, Lock, Eye } from 'lucide-react';
import QR from 'qrcode';
import { db } from '../lib/supa';
import { pack } from '../lib/vault';

export default function Links({ view, item, onClose, ask, say }) {
  const [rows, setRows] = useState([]), [made, setMade] = useState(), [f, setF] = useState({});
  const load = async () => db && setRows((await db.from('shares').select('*')).data || []);
  useEffect(() => { if (view === 'links') load(); }, [view]);
  useEffect(() => { setMade(); setF({}); if (item) db?.auth.getSession().then(r => setF({ user: !!r.data.session })); }, [item]);
  const limits = o => ({ expires_at: +o.days ? new Date(Date.now() + o.days * 864e5).toISOString() : null, max_views: +o.max || null });
  const show = async link => setMade({ link, qr: await QR.toDataURL(link, { width: 320, margin: 2 }) });
  const create = async e => {
    e.preventDefault();
    if (!f.user) return show(`${location.origin}/s#u=${encodeURIComponent(item.url)}`);
    const { data, error } = await db.from('shares').insert({ name: item.name, data: f.pw ? await pack(f.pw, item.url) : item.url, locked: !!f.pw, ...limits(f) }).select().single();
    if (error) return say(error.message);
    show(`${location.origin}/s#${data.id}`);
  };
  const edit = async r => {
    const o = await ask({ title: r.name, fields: [['days', T('Hết hạn sau (ngày, 0 = không)'), 'number'], ['max', T('Số lượt mở tối đa (0 = không)'), 'number']] });
    if (o) { await db.from('shares').update({ ...limits(o), views: 0 }).eq('id', r.id); load(); }
  };
  return <>
    {view === 'links' && <ul>{rows.map(r => <li key={r.id}>{r.locked && <Lock size={15} />}<span className="grow">{r.name}<small className="meta"><Eye size={12} />{r.views}/{r.max_views || '∞'} · {r.expires_at ? new Date(r.expires_at).toLocaleDateString() : '∞'}</small></span>
      <button title={T('Sao chép')} onClick={() => { navigator.clipboard.writeText(`${location.origin}/s#${r.id}`); say(T('Đã sao chép')); }}><Copy size={16} /></button>
      <button title={T('Sửa giới hạn')} onClick={() => edit(r)}><Pencil size={16} /></button>
      <button title={T('Xóa')} onClick={async () => { if (await ask({ title: `Xóa link ${r.name}?`, danger: true })) { await db.from('shares').delete().eq('id', r.id); load(); } }}><Trash2 size={16} /></button></li>)}
      {!rows.length && <p className="empty">{T('Chưa có link nào (cần đăng nhập)')}</p>}</ul>}
    {item && <div className="modal"><form onSubmit={create}><b>{item.name}</b>
      {made ? <><img src={made.qr} alt="QR" /><input readOnly value={made.link} onFocus={e => e.target.select()} />
        <div className="row"><button type="button" title={T('Sao chép link')} onClick={() => { navigator.clipboard.writeText(made.link); say(T('Đã sao chép')); }}><Copy size={17} /></button>
          <a className="btn" title={T('Lưu ảnh QR')} href={made.qr} download="ronin-qr.png"><Download size={17} /></a>
          {navigator.share && <button type="button" title={T('Gửi')} onClick={() => navigator.share({ title: item.name, url: made.link }).catch(() => {})}><Send size={17} /></button>}</div></>
        : <>{f.user ? <><input type="password" placeholder={T('Mật khẩu (tùy chọn)')} onChange={e => setF(x => ({ ...x, pw: e.target.value }))} />
          {[['days', T('Hết hạn'), [[0, '∞'], [1, T('1 ngày')], [7, T('7 ngày')], [30, T('30 ngày')]]], ['max', T('Lượt mở'), [[0, '∞'], [1, '1'], [5, '5'], [20, '20']]]].map(([k, l, opts]) => <div key={k} className="chips"><small>{l}</small>{opts.map(([v, n]) => <button type="button" key={v} className={(f[k] || 0) === v ? 'primary' : ''} onClick={() => setF(x => ({ ...x, [k]: v }))}>{n}</button>)}</div>)}</> : <small>{T('Đăng nhập để đặt mật khẩu, hạn dùng và quản lý link.')}</small>}
          {!item.url && !item.error && <small>{T('MEGA đang xác minh, có thể mất vài phút. Đừng đóng khung này.')}</small>}
          {item.error ? <small role="alert">{item.error}</small> : <button className="primary" disabled={!item.url}>{item.url ? T('Tạo link') : <><Loader2 size={16} className="spin" />{T('Đang lấy link…')}</>}</button>}</>}
      <button type="button" onClick={onClose}><X size={16} />{T('Đóng')}</button></form></div>}
  </>;
}
