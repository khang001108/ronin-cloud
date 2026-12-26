'use client';
import { T, setLang } from '../../lib/tx';
import { useEffect, useState } from 'react';
import { Cloud, Download, File, Folder, Lock, Loader2 } from 'lucide-react';
import { db } from '../../lib/supa';
import { unpack } from '../../lib/vault';

export default function Guest() {
  const [node, setNode] = useState(), [url, setUrl] = useState(), [locked, setLocked] = useState(), [pw, setPw] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(true);
  const fail = m => { setMsg(m); setBusy(false); };
  const openUrl = async u => {
    setUrl(u);
    if (!/^https:\/\/mega\.nz\//.test(u)) return setBusy(false);
    try { const { File: Mega } = await import('megajs'); const n = Mega.fromURL(u); await n.loadAttributes(); setNode(n); setBusy(false); } catch (e) { fail(e.message); }
  };
  useEffect(() => {
    setLang(JSON.parse(localStorage.getItem('cfg') || '{}').lang);
    const h = location.hash.slice(1);
    if (h.startsWith('u=')) return void openUrl(decodeURIComponent(h.slice(2)));
    if (!db || !h) return fail(T('Link không hợp lệ'));
    db.rpc('get_share', { sid: h }).then(({ data }) => {
      const r = data?.[0];
      if (!r) return fail(T('Link đã hết hạn, hết lượt hoặc bị xóa'));
      if (r.locked) { setLocked(r); setBusy(false); } else openUrl(r.data);
    });
  }, []);
  const save = async n => {
    setBusy(true);
    try { const u = URL.createObjectURL(new Blob([await n.downloadBuffer({})])); Object.assign(document.createElement('a'), { href: u, download: n.name }).click(); setBusy(false); } catch (e) { fail(e.message); }
  };
  const row = n => <li key={n.name + n.size}>{n.directory ? <Folder className="folder" /> : <File />}<span className="grow">{n.name}</span>
    {n.directory ? null : <button title="Tải xuống" disabled={busy} onClick={() => save(n)}><Download size={17} /></button>}</li>;
  const tree = n => n.directory ? (n.children || []).flatMap(tree) : [n];
  return <div className="card guest"><h2><Cloud /> Ronin Share</h2>
    {busy && <Loader2 className="spin" />}<p>{msg}</p>
    {locked && !url && <form onSubmit={e => { e.preventDefault(); unpack(pw, locked.data).then(openUrl).catch(() => setMsg(T('Sai mật khẩu'))); }}><Lock /><input type="password" placeholder="Mật khẩu" onChange={e => setPw(e.target.value)} /><button className="primary">Mở</button></form>}
    {node && <ul>{tree(node).map(row)}</ul>}
    {url && !node && !busy && /^https:\/\/www\.dropbox\.com\//.test(url) && <a className="btn primary" href={url}>Mở file</a>}
  </div>;
}
