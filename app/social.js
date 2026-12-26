'use client';
import { T } from '../lib/tx';
import { useEffect, useRef, useState } from 'react';
import { db } from '../lib/supa';
import * as I from 'lucide-react';
import { syncKey } from '../lib/vault';

const toEmail = async name => name.includes('@') ? name : 'u' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(name.toLowerCase())))].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('') + '@ronin-share.app';
const Ava = ({ p }) => (p?.avatar ? <img className="ava" src={p.avatar} alt="" /> : <span className="ava">{p?.name?.[0]?.toUpperCase()}</span>);

export default function Social({ view, send, onSent, creds, onPull, ask, say, onProfile, notify }) {
  const last = useRef();
  const [guest, setGuest] = useState(true);
  useEffect(() => setGuest(!!localStorage.getItem('guest')), []);
  const [me, setMe] = useState(), [people, setPeople] = useState({}), [friends, setFriends] = useState([]), [msgs, setMsgs] = useState([]);
  const [sub, setSub] = useState('chat');
  const [chat, setChat] = useState(), [text, setText] = useState(''), [to, setTo] = useState([]), [form, setForm] = useState({});
  const ok = r => { if (r.error) { say(r.error.message); throw r.error; } return r.data; };
  useEffect(() => { if (me) db.from('profiles').select('*').eq('id', me).maybeSingle().then(r => r.data && setPeople(p => ({ ...p, [me]: r.data }))); }, [me]);

  async function load() {
    const [f, m] = await Promise.all([db.from('friends').select('*'), db.from('messages').select('*').order('id', { ascending: false }).limit(200)]);
    const ids = [...new Set([me, ...ok(f).flatMap(x => [x.from_id, x.to_id])])];
    setPeople(Object.fromEntries(ok(await db.from('profiles').select('*').in('id', ids)).map(p => [p.id, p])));
    setFriends(f.data); setMsgs(ok(m).reverse());
    const top = m.data.at(-1);
    if (top && last.current !== undefined && top.id > last.current && top.to_id === me) { say(T('Tin nhắn mới')); notify(T('Tin nhắn mới'), 'message'); }
    last.current = top?.id || 0;
  }
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, s) => setMe(s?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!me) return;
    load();
    const ch = db.channel('live').on('postgres_changes', { event: '*', schema: 'public' }, load).subscribe();
    return () => { db.removeChannel(ch); };
  }, [me]);

  useEffect(() => onProfile(people[me]), [people, me]);
  const shown = ['friends', 'shared', 'me'].includes(view);
  if (!db) return shown ? <p className="empty"><I.PlugZap size={40} /><br />{T('Chưa cấu hình Supabase.')}</p> : null;
  const gate = me === null && !guest;
  if (!me) return gate || shown || send ? <form className={gate ? 'gate' : 'card login'} onSubmit={async e => {
    e.preventDefault();
    const signup = e.nativeEvent.submitter?.value === 'new', name = (form.name || '').trim(), raw = form.password || '';
    if (!name || !raw) return say(T('Nhập tên và mật khẩu'));
    try {
      const email = await toEmail(name), password = 'ronin#' + raw;
      let r = await (signup ? db.auth.signUp({ email, password, options: { data: { name } } }) : db.auth.signInWithPassword({ email, password }));
      if (r.error && !signup) { const old = await db.auth.signInWithPassword({ email, password: raw }); if (!old.error) r = old; }
      if (r.data?.session) { localStorage.setItem('sync', await syncKey(raw, r.data.user.id)); localStorage.setItem('syncUser', r.data.user.id); }
      say(r.error ? r.error.message : signup && !r.data.session ? 'Hãy tắt Confirm email trong Supabase' : T('Thành công'));
    } catch (err) { say(err.message); }
  }}>
    <I.Cloud size={56} className="brand" /><h2>Ronin Share</h2>
    <input required placeholder={T('Tên đăng nhập')} autoComplete="username" onChange={e => setForm({ ...form, name: e.target.value })} />
    <input type="password" required placeholder={T('Mật khẩu')} onChange={e => setForm({ ...form, password: e.target.value })} />
    <button className="primary"><I.LogIn size={17} />{T('Đăng nhập')}</button><button value="new"><I.UserPlus size={17} />{T('Tạo tài khoản')}</button>
    {gate && <button type="button" onClick={() => { localStorage.setItem('guest', '1'); setGuest(true); }}>{T('Dùng không cần tài khoản')}</button>}
    {send && <button type="button" onClick={onSent}><I.X size={17} />{T('Đóng')}</button>}
  </form> : null;

  const mine = people[me];
  const pals = friends.filter(f => f.ok).map(f => people[f.from_id === me ? f.to_id : f.from_id]).filter(Boolean);
  const asks = friends.filter(f => !f.ok && f.to_id === me);
  const post = async rows => { ok(await db.from('messages').insert(rows)); load(); };
  const addFriend = async () => {
    const name = await ask({ title: T('Tên tài khoản của bạn bè'), value: '' });
    if (!name) return;
    const p = ok(await db.from('profiles').select('id').eq('name', name).maybeSingle());
    if (!p || p.id === me) return say(T('Không tìm thấy'));
    if (friends.some(f => [f.from_id, f.to_id].includes(p.id))) return say(T('Đã có lời mời'));
    ok(await db.from('friends').insert({ from_id: me, to_id: p.id })); say(T('Đã gửi lời mời')); load();
  };
  const rename = async () => { const name = await ask({ title: T('Tên mới'), value: mine.name }); if (name) { ok(await db.from('profiles').update({ name }).eq('id', me)); load(); } };
  const avatar = async file => {
    const img = await createImageBitmap(file), c = document.createElement('canvas'), s = Math.min(img.width, img.height);
    c.width = c.height = 96;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96);
    ok(await db.from('profiles').update({ avatar: c.toDataURL('image/jpeg', 0.8) }).eq('id', me)); load();
  };
  const secret = async title => (await ask({ title, fields: [['p', T('Mật khẩu'), 'password']] }))?.p;
  const password = async () => { const p = await secret(T('Mật khẩu đăng nhập mới')); if (p) { ok(await db.auth.updateUser({ password: 'ronin#' + p })); localStorage.setItem('sync', await syncKey(p, me)); dispatchEvent(new Event('ronin-sync')); say(T('Đã đổi')); } };
  const File_ = ({ f }) => <a className="btn" href={/^https:\/\/(mega\.nz|www\.dropbox\.com)\//.test(f.url) ? `/s#u=${encodeURIComponent(f.url)}` : undefined} target="_blank" rel="noreferrer">{f.dir ? <I.Folder size={17} className="folder" /> : <I.File size={17} />}{f.name}</a>;

  return <>
    {view === 'me' && mine && <div className="card login"><Ava p={mine} /><b>{mine.name}</b>
      <label className="btn"><I.Camera size={17} />{T('Đổi ảnh')}<input type="file" accept="image/*" hidden onChange={e => e.target.files[0] && avatar(e.target.files[0])} /></label>
      <button onClick={rename}><I.Pencil size={17} />{T('Đổi tên')}</button><button onClick={password}><I.KeyRound size={17} />{T('Đổi mật khẩu')}</button>
      <button onClick={async () => { if (await ask({ title: T('Xóa tài khoản vĩnh viễn?'), danger: true })) { ok(await db.rpc('delete_me')); await db.auth.signOut(); location.reload(); } }}><I.UserX size={17} />{T('Xóa tài khoản')}</button>
      
</div>}
    {view === 'friends' && <div className="tabs">{[['chat', I.MessageCircle, T('Trò chuyện')], ['got', I.Users, T('Được chia sẻ')]].map(([k, C, l]) => <button key={k} className={sub === k ? 'primary' : ''} onClick={() => setSub(k)}><C size={16} />{l}</button>)}</div>}
    {view === 'friends' && sub === 'got' && <ul className="got">{msgs.filter(m => m.to_id === me && m.file).reverse().map(m => <li key={m.id}><Ava p={people[m.from_id]} /><span className="grow"><File_ f={m.file} /></span><small><I.Eye size={13} /> {people[m.from_id]?.name}</small></li>)}</ul>}
    {view === 'friends' && sub === 'chat' && <div className="chat">
      <div className="pals"><button onClick={addFriend}><I.UserPlus size={17} />{T('Kết bạn')}</button>
        {asks.map(f => <div key={f.from_id} className="row"><Ava p={people[f.from_id]} />{people[f.from_id]?.name}
          <button title={T('Đồng ý')} onClick={async () => { ok(await db.from('friends').update({ ok: true }).match({ from_id: f.from_id, to_id: me })); load(); }}><I.Check size={15} /></button>
          <button title={T('Từ chối')} onClick={async () => { ok(await db.from('friends').delete().match({ from_id: f.from_id, to_id: me })); load(); }}><I.X size={15} /></button></div>)}
        {pals.map(p => <button key={p.id} className={chat === p.id ? 'on' : ''} onClick={() => setChat(p.id)}><Ava p={p} />{p.name}</button>)}
      </div>
      {chat && <div className="talk"><button onClick={async () => { if (await ask({ title: T('Xóa bạn?'), danger: true })) { ok(await db.from('friends').delete().or(`and(from_id.eq.${me},to_id.eq.${chat}),and(from_id.eq.${chat},to_id.eq.${me})`)); setChat(); load(); } }}><I.UserMinus size={16} />{T('Xóa bạn')}</button><div className="log">{msgs.filter(m => [m.from_id, m.to_id].includes(chat)).map(m => <div key={m.id} className={m.from_id === me ? 'me' : ''}>{m.file ? <File_ f={m.file} /> : m.body}{m.from_id === me && <button className="unsend" title={T('Thu hồi')} onClick={async () => { ok(await db.from('messages').delete().eq('id', m.id)); load(); }}><I.Undo2 size={13} /></button>}</div>)}</div>
        <form className="row" onSubmit={e => { e.preventDefault(); if (text.trim()) { post({ from_id: me, to_id: chat, body: text.trim() }); setText(''); } }}>
          <input className="grow" value={text} maxLength={3000} placeholder={T('Nhắn tin')} onChange={e => setText(e.target.value)} /><button className="primary" title={T('Gửi')}><I.Send size={17} /></button></form></div>}
    </div>}
    {send && <div className="modal"><form onSubmit={async e => { e.preventDefault(); if (!to.length) return; await post(to.map(id => ({ from_id: me, to_id: id, file: send }))); say(T('Đã gửi')); setTo([]); onSent(); }}>
      <b>{send.name}</b>{pals.map(p => <label key={p.id} className="row"><input type="checkbox" checked={to.includes(p.id)} onChange={() => setTo(to.includes(p.id) ? to.filter(x => x !== p.id) : [...to, p.id])} /><Ava p={p} />{p.name}</label>)}
      {!pals.length && <small>{T('Chưa có bạn bè')}</small>}
      <div className="row"><button type="button" onClick={onSent}><I.X size={16} />{T('Hủy')}</button><button className="primary"><I.Send size={16} />{T('Gửi')}</button></div></form></div>}
  </>;
}
