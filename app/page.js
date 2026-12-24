'use client';
import { useEffect, useState } from 'react';
import * as I from 'lucide-react';
import QR from 'qrcode';
import * as drivers from '../lib/drivers';
import Thumb from './thumb';
import { LANGS, tr } from '../lib/i18n';
const VERSION = '11.0.0';
const hash = async p => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ronin:' + p)))].map(b => b.toString(16).padStart(2, '0')).join('');

const KINDS = { all: ['Tất cả', I.HardDrive], image: ['Hình ảnh', I.Image, /\.(jpe?g|png|gif|webp|bmp)$/i], video: ['Video', I.Film, /\.(mp4|webm|mov|mkv|avi)$/i], doc: ['Tài liệu', I.FileText, /\.(pdf|docx?|xlsx?|pptx?|txt|csv)$/i], other: ['', I.Archive], recent: ['', I.Clock], fav: ['', I.Star] };
const COLORS = { orange: '#ff6a13', red: '#e0303a', blue: '#2f6bff', green: '#16a35a', purple: '#8250df', yellow: '#f2b705', pink: '#e8468f' };
const CATS = [['image', '#ef4650'], ['video', '#2f6bff'], ['doc', '#2fbf5f'], ['other', '#f2c230']];
const catOf = n => ['image', 'video', 'doc'].find(k => KINDS[k][2].test(n)) || 'other';
const SRC = { mega: 'MEGA', dropbox: 'Dropbox', links: 'Liên kết' };
const size = n => { if (!n) return ''; const k = Math.min(3, Math.floor(Math.log(n) / Math.log(1024))); return (n / 1024 ** k).toFixed(k ? 1 : 0) + ' ' + ['B', 'KB', 'MB', 'GB'][k]; };
const Btn = ({ icon: C, label, ...p }) => <button title={label} aria-label={label} {...p}><C size={17} />{p.children}</button>;

export default function Page() {
  const [src, setSrc] = useState('mega'), [conn, setConn] = useState({}), [form, setForm] = useState({});
  const [path, setPath] = useState([]), [items, setItems] = useState([]), [sel, setSel] = useState([]);
  const [q, setQ] = useState(''), [kind, setKind] = useState('all'), [sort, setSort] = useState('name'), [grid, setGrid] = useState(false);
  const [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [quota, setQuota] = useState(), [modal, setModal] = useState(), [drag, setDrag] = useState(false);
  const [view, setView] = useState('files'), [cfg, setCfg] = useState(), [locked, setLocked] = useState(false), [jobs, setJobs] = useState([]), [pw, setPw] = useState({});
  useEffect(() => {
    const c = { lang: 'vi', theme: 'dark', color: 'orange', mode: 'write', ...JSON.parse(localStorage.getItem('cfg') || '{}') };
    setCfg(c); setLocked(!!c.pw && !sessionStorage.getItem('open'));
  }, []);
  useEffect(() => {
    if (!cfg) return;
    localStorage.setItem('cfg', JSON.stringify(cfg));
    document.documentElement.dataset.theme = cfg.theme; document.documentElement.dataset.color = cfg.color; document.documentElement.lang = cfg.lang;
  }, [cfg]);
  const t = tr(cfg?.lang || 'vi'), ro = cfg?.mode === 'read', put = o => setCfg(c => ({ ...c, ...o }));
  const unlock = async e => {
    e.preventDefault();
    if (await hash(pw.in || '') !== cfg.pw) return setMsg(t('wrong'));
    sessionStorage.setItem('open', '1'); setLocked(false); setPw({}); setMsg('');
  };
  const changePw = async e => {
    e.preventDefault();
    if (cfg.pw && await hash(pw.old || '') !== cfg.pw) return setMsg(t('wrong'));
    put({ pw: pw.new ? await hash(pw.new) : '' }); sessionStorage.setItem('open', '1'); setPw({}); e.target.reset(); setMsg(t('saved'));
  };
  const logout = () => { sessionStorage.clear(); location.reload(); };
  const [draft, setDraft] = useState({}), [toast, setToast] = useState(''), [panel, setPanel] = useState(0);
  const d = conn[src], dir = path.at(-1)?.id || '';

  async function run(text, fn) {
    setBusy(true); setMsg(text);
    try { await fn(); setMsg(''); } catch (e) { setMsg(t('fail') + ': ' + e.message.slice(0, 200)); }
    setBusy(false);
  }
  const refresh = async (drv = d, at = dir) => { setItems(await drv.list(at)); setSel([]); setQuota(await drv.quota?.()); };
  const connect = (name, data) => run('…', async () => {
    const drv = await drivers[name](data);
    if (name !== 'links') sessionStorage.setItem(name, JSON.stringify(data));
    setConn(c => ({ ...c, [name]: drv }));
  });
  useEffect(() => { const s = sessionStorage.getItem('mega'); if (s) connect('mega', JSON.parse(s)); }, []);
  useEffect(() => {
    setItems([]); setQuota(); setSel([]);
    if (d) run('…', () => refresh());
    else if (src === 'links') connect('links');
    else if (sessionStorage.getItem(src) && !busy) connect(src, JSON.parse(sessionStorage.getItem(src)));
  }, [src, d, dir]);

  const act = (text, fn) => run(text, async () => { await fn(); await refresh(); });
  const upload = files => !ro && d?.upload && !busy && act('…', async () => {
    for (const f of files) {
      const id = crypto.randomUUID(), set = o => setJobs(j => j.map(x => x.id === id ? { ...x, ...o } : x));
      setJobs(j => [{ id, name: f.name, p: 0 }, ...j]);
      setPanel(2); const start = Date.now();
      try { await d.upload(dir, f, p => { const sec = Math.max(0.1, (Date.now() - start) / 1000); set({ p, speed: f.size * p / sec, eta: p ? Math.ceil(sec / p - sec) : 0 }); setMsg(`${f.name} ${Math.round(p * 100)}%`); }); set({ p: 1 }); }
      catch (e) { set({ fail: true }); throw e; }
    }
  });
  const save = (blob, name) => {
    const u = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'), { href: u, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  };
  const download = list => run('…', async () => {
    if (list.length === 1 && !list[0].dir) return list[0].url ? window.open(list[0].url, '_blank', 'noopener') : save(await d.blob(list[0]), list[0].name);
    const zip = new (await import('jszip')).default();
    const add = async (it, z) => {
      if (it.dir) { const f = z.folder(it.name); for (const c of await d.list(it.id)) await add(c, f); }
      else if (it.url) z.file(it.name + '.url', '[InternetShortcut]\nURL=' + it.url);
      else { setMsg(it.name); z.file(it.name, await d.blob(it)); }
    };
    for (const it of list) await add(it, zip);
    save(await zip.generateAsync({ type: 'blob' }), 'Ronin-files.zip');
  });
  const open = it => {
    if (it.dir) return setPath([...path, it]);
    if (KINDS.image[2].test(it.name) && d.blob) return run('…', async () => setModal({ img: URL.createObjectURL(await d.blob(it)) }));
    download([it]);
  };
  const share = it => run('…', async () => { const url = await d.share(it); setModal({ url, qr: await QR.toDataURL(url, { width: 240 }) }); });
  const rename = it => { const n = prompt(t('newname'), it.name)?.trim(); if (n) act('…', () => d.rename(it, n)); };
  const remove = list => confirm(`${t('confirm')} (${list.length})`) && act('…', async () => { for (const it of list) await d.remove(it); });
  const mkdir = () => { const n = prompt(t('fname'))?.trim(); if (n) act('…', () => d.mkdir(dir, n)); };
  const addLink = () => {
    const url = prompt(t('paste'))?.trim();
    if (!/^https?:\/\//i.test(url || '')) return;
    const n = prompt(t('name'), url);
    if (n) act('…', () => d.addLink(dir, n, url));
  };

  const favs = cfg?.fav || [];
  const star = id => put({ fav: favs.includes(id) ? favs.filter(x => x !== id) : [...favs, id] });
  const match = i => kind === 'all' ? true : kind === 'fav' ? favs.includes(i.id) : kind === 'recent' ? !i.dir : i.dir || catOf(i.name) === kind;
  const by = kind === 'recent' ? 'date' : sort;
  const shown = items.filter(i => i.name.toLowerCase().includes(q.toLowerCase()) && match(i))
    .sort((a, b) => b.dir - a.dir || (by === 'name' ? a.name.localeCompare(b.name) : b[by] - a[by]));
  const files = items.filter(i => !i.dir), total = files.reduce((n, i) => n + i.size, 0);
  const newest = [...files].sort((a, b) => b.date - a.date).slice(0, 4);
  const picked = items.filter(i => sel.includes(i.id));

  if (!cfg) return null;
  if (locked) return <form className="card login" onSubmit={unlock}>
    <h1><I.Lock /> RONIN SHARE</h1>
    <input type="password" autoFocus placeholder={t('pw')} onChange={e => setPw({ in: e.target.value })} />
    <button className="primary">{t('login')}</button><p>{msg}</p>
  </form>;
  const themes = { light: I.Sun, dark: I.Moon, system: I.Monitor };
  const nav = (on, C, label, click) => <button key={label} className={on ? 'on' : ''} onClick={click}><C size={18} />{label}</button>;

  return <>
    <header><div className="logo"><I.Box /><strong>Ronin Share</strong></div><b className="title">File Manager</b>
      <label className="search"><I.Search size={17} /><input type="search" placeholder={t('search')} value={q} onChange={e => { setQ(e.target.value); setView('files'); }} /></label>
      <button className="share" onClick={async () => setModal({ url: location.origin, qr: await QR.toDataURL(location.origin, { width: 240 }) })}><I.Share2 size={17} /><span>{location.host}</span></button>
      <Btn icon={themes[cfg.theme]} label={t(cfg.theme)} onClick={() => { const theme = { light: 'dark', dark: 'system', system: 'light' }[cfg.theme]; put({ theme }); setDraft(x => ({ ...x, theme })); }} />
      <Btn icon={I.Settings} label={t('set')} onClick={() => { setView('set'); setDraft(cfg); }} />
      <Btn icon={I.LogOut} label={t('logout')} onClick={logout} />
    </header>
    <div className="app">
    <aside>
      <small>{t('overview')}</small>
      {Object.entries(KINDS).map(([k, [, C]]) => nav(view === 'files' && kind === k, C, t(k), () => { setView('files'); setKind(k); }))}
      {nav(view === 'trans', I.ArrowUpDown, t('trans'), () => setView('trans'))}
      
      <hr /><small>{t('store')}</small>
      {Object.entries(SRC).map(([k, v]) => nav(src === k, k === 'links' ? I.Link : I.Database, k === 'links' ? t('links') : v, () => { if (busy) return; setView('files'); setSrc(k); setPath([]); }))}
      {quota && <small className="card"><progress value={quota[0]} max={quota[1]} /><b>{Math.round(quota[0] / quota[1] * 100) || 0}% {t('used')}</b>{size(quota[0]) || '0 B'} / {size(quota[1])}</small>}
      {d && src !== 'links' && nav(false, I.Unplug, t('disconnect'), () => { sessionStorage.removeItem(src); setConn({ ...conn, [src]: null }); setPath([]); })}
      {nav(view === 'set', I.Settings, t('set'), () => { setView('set'); setMsg(''); setDraft(cfg); })}
    </aside>

    <main className={drag ? 'drag' : ''} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
      onDrop={e => { e.preventDefault(); setDrag(false); upload([...e.dataTransfer.files]); }}>
      <p role="status">{busy && <I.Loader2 size={16} className="spin" />} {msg}</p>
      <h2>{view === 'set' ? t('set') : view === 'trans' ? t('trans') : t('store')}</h2>
      {view === 'set' ? <section className="settings">
        {['lang', 'theme', 'mode', 'color'].some(k => draft[k] !== cfg[k]) && <button className="primary apply" onClick={() => { put({ lang: draft.lang, theme: draft.theme, mode: draft.mode, color: draft.color }); setToast(tr(draft.lang)('applied')); setTimeout(() => setToast(''), 3000); }}><I.Check size={17} />{t('apply')}</button>}
        <label className="card"><span><I.Languages size={18} />{t('lang')}</span><select value={draft.lang} onChange={e => setDraft({ ...draft, lang: e.target.value })}>{Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="card"><span><I.Palette size={18} />{t('theme')}</span><select value={draft.theme} onChange={e => setDraft({ ...draft, theme: e.target.value })}>{['light', 'dark', 'system'].map(k => <option key={k} value={k}>{t(k)}</option>)}</select></label>
        <div className="card"><span><I.PaintBucket size={18} />{t('color')}</span><div className="swatches">{Object.entries(COLORS).map(([k, c]) => <button key={k} type="button" aria-label={k} title={k} style={{ background: c }} onClick={() => setDraft({ ...draft, color: k })}>{draft.color === k && <I.Check size={16} />}</button>)}</div></div>
        <label className="card"><span><I.ShieldCheck size={18} />{t('access')}</span><select value={draft.mode} onChange={e => setDraft({ ...draft, mode: e.target.value })}><option value="write">{t('write')}</option><option value="read">{t('read')}</option></select></label>
        <form className="card" onSubmit={changePw}><span><I.KeyRound size={18} />{t('pw')}</span>
          {cfg.pw && <input type="password" placeholder={t('old')} onChange={e => setPw({ ...pw, old: e.target.value })} />}
          <input type="password" autoComplete="new-password" placeholder={t('new')} onChange={e => setPw({ ...pw, new: e.target.value })} />
          <button className="primary">{t('save')}</button><small>{t('note')}</small></form>
        <div className="card"><span><I.Info size={18} />{t('about')}</span>Ronin Share · V{VERSION}<small>© 2026 Ronin. All rights reserved.</small><small>{t('store')}: {SRC[src]}</small></div>
      </section> : view === 'trans' ? <ul>{jobs.map(j => <li key={j.id}><I.Upload size={17} /><span className="name">{j.name}<progress value={j.p} /></span><small>{j.fail ? t('fail') : j.p === 1 ? t('done') : Math.round(j.p * 100) + '%'}</small></li>)}{!jobs.length && <p className="empty">{t('empty')}</p>}</ul>
      : !d ? src !== 'links' && <form onSubmit={e => { e.preventDefault(); connect(src, form); }}>
        <h2>{t('connect')} {SRC[src]}</h2>
        {(src === 'mega' ? [['email', 'Email', 'email'], ['password', 'Mật khẩu', 'password'], ['code', 'Mã 2FA (nếu có)', 'text']] : [['token', 'Access token', 'password']])
          .map(([k, v, t]) => <input key={src + k} type={t} placeholder={v} aria-label={v} required={k !== 'code'} onChange={e => setForm({ ...form, [k]: e.target.value })} />)}
        <button className="primary" disabled={busy}>{t('connect')}</button>
      </form> : <>
        <nav><button onClick={() => setPath([])}>{SRC[src]}</button>{path.map((p, n) => <button key={p.id} onClick={() => setPath(path.slice(0, n + 1))}><I.ChevronRight size={14} />{p.name}</button>)}</nav>
        {kind === 'all' && !q && <>
          <div className="cats">{CATS.map(([k, color]) => { const list = files.filter(i => catOf(i.name) === k), bytes = list.reduce((n, i) => n + i.size, 0), C = KINDS[k][1];
            return <button key={k} className="card" onClick={() => setKind(k)}><span><i style={{ background: color }}><C size={18} /></i><span>{t(k)}<small>{list.length} {t('items')}</small></span></span><progress style={{ '--bar': color }} value={bytes} max={total || 1} /><small>{size(bytes) || '0 B'}</small></button>; })}</div>
          {newest.length > 0 && <><h3>{t('suggested')}</h3><div className="cats">{newest.map(it => { const C = KINDS[catOf(it.name)][1];
            return <button key={it.id} className="card tile" disabled={busy} onClick={() => open(it)}><div>{d.blob && it.size < 3e6 && catOf(it.name) === 'image' ? <Thumb drv={d} item={it} fallback={C} /> : <C size={44} />}</div><span>{it.name}</span></button>; })}</div></>}
        </>}
        <div className="bar">
          {!ro && d.upload && <label className="btn primary"><I.Upload size={17} />{t('up')}<input type="file" multiple hidden disabled={busy} onChange={e => { upload([...e.target.files]); e.target.value = ''; }} /></label>}
          {!ro && d.addLink && <Btn icon={I.Plus} label="Thêm link" className="primary" onClick={addLink}>Thêm link</Btn>}
          {!ro && <Btn icon={I.FolderPlus} label={t('folder')} disabled={busy} onClick={mkdir}>{t('folder')}</Btn>}
          <Btn icon={I.ArrowLeft} label={t('back')} disabled={busy || !path.length} onClick={() => setPath(path.slice(0, -1))} />
          
          <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sắp xếp"><option value="name">{t('name')}</option><option value="date">{t('date')}</option><option value="size">{t('size')}</option></select>
          <Btn icon={grid ? I.List : I.LayoutGrid} label="Đổi kiểu xem" onClick={() => setGrid(!grid)} />
          <Btn icon={I.RefreshCw} label={t('ref')} disabled={busy} onClick={() => act('…', async () => {})} />
          <Btn icon={I.CheckSquare} label={t('selall')} onClick={() => setSel(sel.length === shown.length ? [] : shown.map(i => i.id))} />
          {picked.length > 0 && <><Btn icon={I.Download} label={t('dl')} disabled={busy} onClick={() => download(picked)} />{!ro && <Btn icon={I.Trash2} label={t('del')} disabled={busy} onClick={() => remove(picked)} />}</>}
        </div>
        {!grid && <div className="thead">{[['name', 'name'], ['size', 'size'], ['date', 'date']].map(([k, l]) => <button key={k} onClick={() => setSort(k)}>{t(l)}<I.ArrowUpDown size={13} /></button>)}</div>}
        <ul className={grid ? 'grid' : ''}>{shown.map(it => {
          const C = it.dir ? I.Folder : it.url ? I.Link : Object.values(KINDS).find(k => k[2]?.test(it.name))?.[1] || I.File;
          return <li key={it.id} className={sel.includes(it.id) ? 'on' : ''}>
            <input type="checkbox" aria-label={'Chọn ' + it.name} checked={sel.includes(it.id)} onChange={() => setSel(sel.includes(it.id) ? sel.filter(x => x !== it.id) : [...sel, it.id])} />
            <button className="name" disabled={busy} onClick={() => open(it)}>{!it.dir && d.blob && it.size < 3e6 && KINDS.image[2].test(it.name) ? <Thumb drv={d} item={it} fallback={C} /> : <C className={it.dir ? 'folder' : ''} />}{it.name}</button>
            <small className="sz">{size(it.size)}</small>{!grid && <small className="dt">{it.date ? new Date(it.date * 1000).toLocaleDateString(cfg.lang) : ''}</small>}
            <span>
              <Btn icon={I.Star} label={t('fav')} className={favs.includes(it.id) ? 'starred' : ''} onClick={() => star(it.id)} />
              {!it.dir && <><Btn icon={I.Share2} label="Chia sẻ" disabled={busy} onClick={() => share(it)} /><Btn icon={I.Download} label="Tải xuống" disabled={busy} onClick={() => download([it])} /></>}
              {!ro && <><Btn icon={I.Pencil} label="Đổi tên" disabled={busy} onClick={() => rename(it)} />
              <Btn icon={I.Trash2} label="Xóa" disabled={busy} onClick={() => remove([it])} /></>}
            </span>
          </li>;
        })}</ul>
        {!shown.length && !busy && <p className="empty">{t('empty')}. {d.upload && !ro && t('drop')}</p>}
      </>}
      
    </main>
    {toast && <div className="toast" role="status">{toast}</div>}
    {panel > 0 && <div className="panel"><div><b>{t('trans')}</b><span className="grow" /><Btn icon={panel === 2 ? I.Minus : I.ChevronUp} label="Minimize" onClick={() => setPanel(panel === 2 ? 1 : 2)} /><Btn icon={I.X} label="Close" onClick={() => setPanel(0)} /></div>
      {panel === 2 && <ul>{jobs.map(j => <li key={j.id}><span className="name">{j.name}<progress value={j.p} /><small>{j.fail ? t('fail') : j.p === 1 ? '✓ ' + t('done') : `${Math.round(j.p * 100)}% · ${size(j.speed) || '0 B'}/s · ${t('left')} ${j.eta || 0}s`}</small></span></li>)}</ul>}
    </div>}
    {modal && <div className="modal" onClick={() => setModal()}><div onClick={e => e.stopPropagation()}>
      <Btn icon={I.X} label="Đóng" onClick={() => setModal()} />
      {modal.img ? <img src={modal.img} alt="Xem trước" /> : <><img src={modal.qr} alt="Mã QR" /><input readOnly value={modal.url} onFocus={e => e.target.select()} /><Btn icon={I.Copy} label="Sao chép" className="primary" onClick={() => navigator.clipboard.writeText(modal.url)}>Sao chép link</Btn></>}
    </div></div>}
    </div>
  </>;
}
