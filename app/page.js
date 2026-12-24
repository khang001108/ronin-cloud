'use client';
import { useEffect, useState } from 'react';
import * as I from 'lucide-react';
import QR from 'qrcode';
import * as drivers from '../lib/drivers';

const KINDS = { all: ['Tất cả', I.HardDrive], image: ['Hình ảnh', I.Image, /\.(jpe?g|png|gif|webp|bmp)$/i], video: ['Video', I.Film, /\.(mp4|webm|mov|mkv|avi)$/i], doc: ['Tài liệu', I.FileText, /\.(pdf|docx?|xlsx?|pptx?|txt|csv)$/i] };
const SRC = { mega: 'MEGA', dropbox: 'Dropbox', links: 'Liên kết' };
const size = n => { if (!n) return ''; const k = Math.min(3, Math.floor(Math.log(n) / Math.log(1024))); return (n / 1024 ** k).toFixed(k ? 1 : 0) + ' ' + ['B', 'KB', 'MB', 'GB'][k]; };
const Btn = ({ icon: C, label, ...p }) => <button title={label} aria-label={label} {...p}><C size={17} />{p.children}</button>;

export default function Page() {
  const [src, setSrc] = useState('mega'), [conn, setConn] = useState({}), [form, setForm] = useState({});
  const [path, setPath] = useState([]), [items, setItems] = useState([]), [sel, setSel] = useState([]);
  const [q, setQ] = useState(''), [kind, setKind] = useState('all'), [sort, setSort] = useState('name'), [grid, setGrid] = useState(true);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [quota, setQuota] = useState(), [modal, setModal] = useState(), [drag, setDrag] = useState(false);
  const d = conn[src], dir = path.at(-1)?.id || '';

  async function run(text, fn) {
    setBusy(true); setMsg(text);
    try { await fn(); setMsg(''); } catch (e) { setMsg('Lỗi: ' + e.message.slice(0, 200)); }
    setBusy(false);
  }
  const refresh = async (drv = d, at = dir) => { setItems(await drv.list(at)); setSel([]); setQuota(await drv.quota?.()); };
  const connect = (name, data) => run('Đang kết nối…', async () => {
    const drv = await drivers[name](data);
    if (name !== 'links') sessionStorage.setItem(name, JSON.stringify(data));
    setConn(c => ({ ...c, [name]: drv }));
  });
  useEffect(() => { const s = sessionStorage.getItem('mega'); if (s) connect('mega', JSON.parse(s)); }, []);
  useEffect(() => {
    setItems([]); setQuota(); setSel([]);
    if (d) run('Đang tải…', () => refresh());
    else if (src === 'links') connect('links');
    else if (sessionStorage.getItem(src) && !busy) connect(src, JSON.parse(sessionStorage.getItem(src)));
  }, [src, d, dir]);

  const act = (text, fn) => run(text, async () => { await fn(); await refresh(); });
  const upload = files => d?.upload && !busy && act('Đang tải lên…', async () => {
    for (const f of files) await d.upload(dir, f, p => setMsg(`${f.name} ${Math.round(p * 100)}%`));
  });
  const download = list => run('Đang tải xuống…', async () => {
    for (const it of list) {
      if (it.url) { window.open(it.url, '_blank', 'noopener'); continue; }
      const u = URL.createObjectURL(await d.blob(it));
      Object.assign(document.createElement('a'), { href: u, download: it.name }).click();
      setTimeout(() => URL.revokeObjectURL(u), 60000);
    }
  });
  const open = it => {
    if (it.dir) return setPath([...path, it]);
    if (KINDS.image[2].test(it.name) && d.blob) return run('Đang mở…', async () => setModal({ img: URL.createObjectURL(await d.blob(it)) }));
    download([it]);
  };
  const share = it => run('Đang tạo link…', async () => { const url = await d.share(it); setModal({ url, qr: await QR.toDataURL(url, { width: 240 }) }); });
  const rename = it => { const n = prompt('Tên mới', it.name)?.trim(); if (n) act('Đang đổi tên…', () => d.rename(it, n)); };
  const remove = list => confirm(`Xóa ${list.length} mục?`) && act('Đang xóa…', async () => { for (const it of list) await d.remove(it); });
  const mkdir = () => { const n = prompt('Tên thư mục')?.trim(); if (n) act('Đang tạo…', () => d.mkdir(dir, n)); };
  const addLink = () => {
    const url = prompt('Dán link (https://…)')?.trim();
    if (!/^https?:\/\//i.test(url || '')) return;
    const n = prompt('Đặt tên', url);
    if (n) act('Đang lưu…', () => d.addLink(dir, n, url));
  };

  const shown = items.filter(i => i.name.toLowerCase().includes(q.toLowerCase()) && (kind === 'all' || i.dir || KINDS[kind][2].test(i.name)))
    .sort((a, b) => b.dir - a.dir || (sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort]));
  const picked = items.filter(i => sel.includes(i.id));

  return <div className="app">
    <aside>
      <h1><I.Cloud /> Ronin Cloud</h1>
      {Object.entries(SRC).map(([k, v]) => <button key={k} disabled={busy} className={src === k ? 'on' : ''} onClick={() => { setSrc(k); setPath([]); }}>{k === 'links' ? <I.Link size={17} /> : <I.Database size={17} />}{v}{conn[k] && <I.Check size={14} />}</button>)}
      <hr />
      {Object.entries(KINDS).map(([k, [v, C]]) => <button key={k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}><C size={17} />{v}</button>)}
      {quota && <small><progress value={quota[0]} max={quota[1]} />{size(quota[0]) || '0 B'} / {size(quota[1])}</small>}
      {d && src !== 'links' && <Btn icon={I.LogOut} label="Ngắt kết nối" onClick={() => { sessionStorage.removeItem(src); setConn({ ...conn, [src]: null }); setPath([]); }}>Ngắt kết nối</Btn>}
    </aside>

    <main className={drag ? 'drag' : ''} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); upload([...e.dataTransfer.files]); }}>
      <p role="status">{busy && <I.Loader2 size={16} className="spin" />} {msg}</p>
      {!d ? src !== 'links' && <form onSubmit={e => { e.preventDefault(); connect(src, form); }}>
        <h2>Kết nối {SRC[src]}</h2>
        {(src === 'mega' ? [['email', 'Email', 'email'], ['password', 'Mật khẩu', 'password'], ['code', 'Mã 2FA (nếu có)', 'text']] : [['token', 'Access token', 'password']])
          .map(([k, v, t]) => <input key={src + k} type={t} placeholder={v} aria-label={v} required={k !== 'code'} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
        <button className="primary" disabled={busy}>Kết nối</button>
      </form> : <>
        <nav><button onClick={() => setPath([])}>{SRC[src]}</button>{path.map((p, n) => <button key={p.id} onClick={() => setPath(path.slice(0, n + 1))}><I.ChevronRight size={14} />{p.name}</button>)}</nav>
        <div className="bar">
          {d.upload && <label className="btn primary"><I.Upload size={17} />Tải lên<input type="file" multiple hidden disabled={busy} onChange={e => { upload([...e.target.files]); e.target.value = ''; }} /></label>}
          {d.addLink && <Btn icon={I.Plus} label="Thêm link" className="primary" onClick={addLink}>Thêm link</Btn>}
          <Btn icon={I.FolderPlus} label="Thư mục mới" disabled={busy} onClick={mkdir} />
          <input className="grow" placeholder="Tìm kiếm" value={q} onChange={e => setQ(e.target.value)} />
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sắp xếp"><option value="name">Tên</option><option value="date">Mới nhất</option><option value="size">Dung lượng</option></select>
          <Btn icon={grid ? I.List : I.LayoutGrid} label="Đổi kiểu xem" onClick={() => setGrid(!grid)} />
          <Btn icon={I.RefreshCw} label="Làm mới" disabled={busy} onClick={() => act('Đang tải…', async () => {})} />
          <Btn icon={I.CheckSquare} label="Chọn tất cả" onClick={() => setSel(sel.length === shown.length ? [] : shown.map(i => i.id))} />
          {picked.length > 0 && <><Btn icon={I.Download} label="Tải đã chọn" disabled={busy} onClick={() => download(picked.filter(i => !i.dir))} /><Btn icon={I.Trash2} label="Xóa đã chọn" disabled={busy} onClick={() => remove(picked)} /></>}
        </div>
        <ul className={grid ? 'grid' : ''}>{shown.map(it => {
          const C = it.dir ? I.Folder : it.url ? I.Link : Object.values(KINDS).find(k => k[2]?.test(it.name))?.[1] || I.File;
          return <li key={it.id} className={sel.includes(it.id) ? 'on' : ''}>
            <input type="checkbox" aria-label={'Chọn ' + it.name} checked={sel.includes(it.id)} onChange={() => setSel(sel.includes(it.id) ? sel.filter(x => x !== it.id) : [...sel, it.id])} />
            <button className="name" disabled={busy} onClick={() => open(it)}><C className={it.dir ? 'folder' : ''} />{it.name}</button>
            <small>{size(it.size)}</small>
            <span>
              {!it.dir && <><Btn icon={I.Share2} label="Chia sẻ" disabled={busy} onClick={() => share(it)} /><Btn icon={I.Download} label="Tải xuống" disabled={busy} onClick={() => download([it])} /></>}
              <Btn icon={I.Pencil} label="Đổi tên" disabled={busy} onClick={() => rename(it)} />
              <Btn icon={I.Trash2} label="Xóa" disabled={busy} onClick={() => remove([it])} />
            </span>
          </li>;
        })}</ul>
        {!shown.length && !busy && <p className="empty">Chưa có gì ở đây. {d.upload ? 'Kéo thả file vào để tải lên.' : 'Bấm “Thêm link” để bắt đầu.'}</p>}
      </>}
    </main>
    {modal && <div className="modal" onClick={() => setModal()}><div onClick={e => e.stopPropagation()}>
      <Btn icon={I.X} label="Đóng" onClick={() => setModal()} />
      {modal.img ? <img src={modal.img} alt="Xem trước" /> : <><img src={modal.qr} alt="Mã QR" /><input readOnly value={modal.url} onFocus={e => e.target.select()} /><Btn icon={I.Copy} label="Sao chép" className="primary" onClick={() => navigator.clipboard.writeText(modal.url)}>Sao chép link</Btn></>}
    </div></div>}
  </div>;
}
