'use client';
import { T, setLang, err } from '../lib/tx';
import { useEffect, useRef, useState } from 'react';
import * as I from 'lucide-react';
import QR from 'qrcode';
import * as drivers from '../lib/drivers';
import Thumb from './thumb';
import Dialog from './dialog';
import Viewer from './viewer';
import Editor from './editor';
import Social from './social';
import Links from './links';
import IconPick from './iconpick';
import * as feed from '../lib/activity';
import { fileIcon } from './fileicon';
import './iconsets.css';
import Sync, { same } from './sync';
import { db } from '../lib/supa';
import 'highlight.js/styles/github-dark.css';
import { keep, recall } from '../lib/device';
import { seal, unseal, pack, unpack } from '../lib/vault';
import { LANGS, tr } from '../lib/i18n';
const VERSION = '30.2.0';
const hash = async p => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('ronin:' + p)))].map(b => b.toString(16).padStart(2, '0')).join('');

const KINDS = { all: [T('Tất cả'), I.HardDrive], image: [T('Hình ảnh'), I.Image, /\.(jpe?g|png|gif|webp|bmp)$/i], video: ['Video', I.Film, /\.(mp4|webm|mov|mkv|avi|3gp|flv|wmv|m4v)$/i], audio: [T('Âm nhạc'), I.Music, /\.(mp3|wav|ogg|m4a|flac|aac|wma|amr|mid|midi|opus)$/i], doc: [T('Tài liệu'), I.FileText, /\.(pdf|docx?|xlsx?|pptx?|txt|csv)$/i], other: ['', I.Archive], recent: ['', I.Clock], fav: ['', I.Star] };
const COLORS = { orange: '#ff6a13', red: '#e0303a', blue: '#2f6bff', green: '#16a35a', purple: '#8250df', yellow: '#f2b705', pink: '#e8468f' };
const CATS = [['image', '#ef4650'], ['video', '#2f6bff'], ['doc', '#2fbf5f'], ['other', '#f2c230']];
const EXT = [/^$/, /$^/, /\.(jpe?g|png|gif|webp|bmp|svg)$/i, /\.(mp4|webm|mov|mkv|avi)$/i, /\.(mp3|wav|ogg|m4a|flac)$/i, /\.(xlsx?|csv)$/i, /\.(docx?|txt|md)$/i, /\.pdf$/i, /\.(zip|rar|7z|jar)$/i, /\.(js|py|c|cpp|cs|ino|java|html|css|json)$/i];
const EMO = ['📁', '📄', '🖼️', '🎬', '🎵', '📊', '📝', '📕', '📦', '💻'].map(e => function Emoji() { return <span className="emo">{e}</span>; });
const catOf = n => ['image', 'video', 'audio', 'doc'].find(k => KINDS[k][2].test(n)) || 'other';
const size = n => { if (!n) return ''; const k = Math.min(3, Math.floor(Math.log(n) / Math.log(1024))); return (n / 1024 ** k).toFixed(k ? 1 : 0) + ' ' + ['B', 'KB', 'MB', 'GB'][k]; };
const Btn = ({ icon: C, label, ...p }) => <button title={label} aria-label={label} {...p}><C size={17} />{p.children}</button>;

const SRC = { mega: 'MEGA', dropbox: 'Dropbox', links: 'Links' };

export default function Page() {
  const [cfg, setCfg] = useState(), [locked, setLocked] = useState(false), [pass, setPass] = useState(''), [pw, setPw] = useState({}), [draft, setDraft] = useState({});
  const [accs, setAccs] = useState([]), [scope, setScope] = useState('all'), [path, setPath] = useState([]), [items, setItems] = useState([]), [tick, setTick] = useState(0);
  const [view, setView] = useState('files'), [kind, setKind] = useState('all'), [q, setQ] = useState(''), [sort, setSort] = useState('name'), [grid, setGrid] = useState(true), [sel, setSel] = useState([]);
  const [msg, setMsg] = useState(''), [toast, setToast] = useState(''), [busy, setBusy] = useState(false), [jobs, setJobs] = useState([]), [panel, setPanel] = useState(0);
  const [modal, setModal] = useState(), [box, setBox] = useState(), [menu, setMenu] = useState(false), [drag, setDrag] = useState(false), [installer, setInstaller] = useState();
  const t = tr(cfg?.lang || 'vi'), ro = cfg?.mode === 'read', put = o => setCfg(c => ({ ...c, ...o }));
  const ask = o => new Promise(done => setBox({ ...o, done: v => { setBox(); done(v); } }));
  // Nút tải ứng dụng: chọn APK (Android) hoặc PWA (mọi thiết bị)
  const getApp = async () => {
    const kind = await ask({ title: T('Tải ứng dụng'), choices: {
      apk: <><I.Smartphone size={16} /> {T('File APK cho Android')}</>,
      pwa: <><I.MonitorDown size={16} /> {T('Cài PWA (không cần file)')}</> } });
    if (kind === 'apk') Object.assign(document.createElement('a'), { href: '/RoninShare.apk', download: 'RoninShare.apk' }).click();
    if (kind !== 'pwa') return;
    if (installer) { installer.prompt(); return setInstaller(); }
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return say(T('Ứng dụng đã được cài'));
    await ask({ title: /iPad|iPhone|iPod/.test(navigator.userAgent)
      ? T('Mở bằng Safari, bấm Chia sẻ rồi chọn "Thêm vào MH chính"')
      : T('Mở menu trình duyệt rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính"') });
  };
  const say = m => { setToast(err(m)); setTimeout(() => setToast(''), 4000); };
  const [log, setLog] = useState([]), [picking, setPicking] = useState();
  useEffect(() => setLog(JSON.parse(localStorage.getItem('log') || '[]')), []);
  const logit = (action, name, where) => (feed.send(action, where ? `${name} (${where})` : name), setLog)(l => { const n = [{ at: Date.now(), action, name: where ? `${name} (${where})` : name }, ...l].slice(0, 300); localStorage.setItem('log', JSON.stringify(n)); return n; });
  useEffect(() => { if (view === 'log') feed.fetchAll().then(rows => rows && setLog(rows.map(r => ({ at: Date.parse(r.at), action: r.action, name: `${r.detail} · ${r.device}` })))); }, [view]);
  const notify = async (body, kind) => { window.RoninApp && cfg?.noti?.[kind] !== false && window.RoninApp.notify(body); if (cfg?.noti?.[kind] !== false && window.Notification?.permission === 'granted') (await navigator.serviceWorker.ready).showNotification('Ronin Share', { body, icon: '/icon-192.png' }); };

  setLang(cfg?.lang);
  async function run(fn) {
    setBusy(true); setMsg('…');
    try { await fn(); setMsg(''); } catch (e) { setMsg(''); say(t('fail') + ': ' + e.message.slice(0, 160)); }
    setBusy(false); setTick(n => n + 1);
  }
  const open1 = async cred => {
    const drv = await drivers[cred.type](cred);
    return { key: cred.type + (cred.email || cred.token?.slice(-8) || ''), label: cred.name || cred.email || SRC[cred.type], cred, drv, quota: await drv.quota?.() };
  };
  const failed = useRef([]);
  const [opened, setOpened] = useState([]), shut = a => a.cred.lock && !opened.includes(a.key), readOnly = list => list.some(i => acc(i.acc)?.cred.ro) && (say(T('Kho này chỉ đọc')), true);
  const applyCloud = list => {
    setAccs(x => x.filter(a => a.cred.env || list.some(c => same(c, a.cred))).map(a => { const c = list.find(c => same(c, a.cred)); return c ? { ...a, cred: c, label: c.name || c.email || a.label } : a; }));
    restore(list.filter(c => !accs.some(a => same(c, a.cred))));
  };
  const merge = add => setAccs(x => [...x.filter(y => !add.some(a => a.key === y.key)), ...add]);
  const cloud = async () => {
    const { on } = await fetch('/api/accounts').then(r => r.json()).catch(() => ({}));
    if (!on) return;
    const password = sessionStorage.getItem('adm') || (await ask({ title: 'Admin', fields: [['p', t('pw'), 'password']] }))?.p;
    if (!password) return;
    const r = await fetch('/api/accounts', { method: 'POST', body: JSON.stringify({ password }) });
    if (!r.ok) { sessionStorage.removeItem('adm'); return say(t('wrong')); }
    sessionStorage.setItem('adm', password);
    const list = await r.json();
    run(async () => merge(await Promise.all(list.map(c => open1({ ...c, type: 'mega', env: true })))));
  };
  const loaded = useRef(false);
  const restore = list => run(async () => {
    loaded.current = true; failed.current = list;
    const res = await Promise.allSettled(list.map(open1));
    merge(res.filter(r => r.status === 'fulfilled').map(r => r.value));
    failed.current = list.filter((c, i) => res[i].status === 'rejected');
    const bad = res.find(r => r.status === 'rejected'); if (bad) throw bad.reason;
  });

  useEffect(() => {
    const c = { lang: 'vi', theme: 'dark', color: 'orange', mode: 'write', layout: 'classic', icons: 'color', ...JSON.parse(localStorage.getItem('cfg') || '{}') };
    setCfg(c); setLocked(!!c.pw);
    if (!c.pw) recall().then(restore).catch(e => say(e.message));
    navigator.serviceWorker?.register('/sw.js');
    const h = e => { e.preventDefault(); setInstaller(e); };
    const f = () => setTick(n => n + 1);
    addEventListener('beforeinstallprompt', h); addEventListener('focus', f);
    return () => { removeEventListener('beforeinstallprompt', h); removeEventListener('focus', f); };
  }, []);
  useEffect(() => {
    if (!cfg) return;
    localStorage.setItem('cfg', JSON.stringify(cfg));
    Object.assign(document.documentElement.dataset, (({ theme, color, layout, icons, pack }) => ({ theme, color, layout, icons, pack: pack || 'lucide' }))(view === 'set' && draft.theme ? draft : cfg)); document.documentElement.lang = cfg.lang;
  }, [cfg, draft, view]);
  // Giữ phiên: có mật khẩu web thì mã hóa vào localStorage, không thì chỉ giữ trong tab
  const creds = JSON.stringify([...accs.filter(a => !a.cred.env).map(a => a.cred), ...failed.current.filter(c => !accs.some(a => a.cred.type === c.type && a.cred.email === c.email && a.cred.token === c.token))]);
  const ready = !!cfg;
  useEffect(() => { if (ready && !locked) cloud(); }, [ready, locked]);
  useEffect(() => {
    if (!cfg || locked || busy || (!loaded.current && !accs.length)) return;
    if (cfg.pw && pass) { seal(pass, JSON.parse(creds)); sessionStorage.removeItem('accs'); localStorage.removeItem('device'); }
    else if (!cfg.pw) { localStorage.removeItem('vault'); sessionStorage.removeItem('accs'); keep(creds).catch(e => say(e.message)); }
  }, [creds, pass, cfg?.pw, busy]);

  const dir = path.at(-1), active = dir?.acc || (scope !== 'all' ? scope : null);
  const acc = k => accs.find(a => a.key === k);
  const freest = () => [...accs].filter(a => a.drv.upload && !a.cred.ro && !shut(a)).sort((a, b) => (b.quota[1] - b.quota[0]) - (a.quota[1] - a.quota[0]))[0];
  const target = active ? (acc(active)?.cred.ro ? undefined : acc(active)) : freest();
  useEffect(() => {
    let off = false;
    const src = (active ? [acc(active)].filter(Boolean) : accs).filter(a => !shut(a));
    Promise.all(src.map(async a => (await a.drv.list(dir?.id || '')).map(i => ({ ...i, acc: a.key, key: a.key + i.id }))))
      .then(r => !off && setItems(r.flat())).catch(e => say(e.message));
    return () => { off = true; };
  }, [accs, scope, dir?.key, tick, opened]);
  // MEGA tự đẩy thay đổi về bộ nhớ, chỉ cần đọc lại (không tốn request Vercel)
  useEffect(() => { if (accs.length && !busy) scan().catch(() => {}); }, [accs]);
  useEffect(() => { if (!active || acc(active)?.cred.type === 'mega') { const i = setInterval(() => setTick(n => n + 1), 4000); return () => clearInterval(i); } }, [active, accs]);

  const quotas = async () => {
    const next = await Promise.all(accs.map(async a => ({ ...a, quota: await a.drv.quota?.() })));
    setAccs(next);
    next.filter(a => a.quota && a.quota[0] / a.quota[1] > 0.9).forEach(a => { say(t('full') + ': ' + a.label); notify(t('full') + ': ' + a.label, 'full'); });
  };
  const act = fn => run(async () => { await fn(); setSel([]); await quotas(); });
  const save = (blob, name) => { const u = URL.createObjectURL(blob); Object.assign(document.createElement('a'), { href: u, download: name }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
  const upload = files => !ro && !busy && target?.drv.upload && act(async () => {
    setPanel(2);
    const bulk = freest(), made = {};
    for (const f of files) {
      const to = active ? target : bulk, id = crypto.randomUUID(), set = o => setJobs(j => j.map(x => x.id === id ? { ...x, ...o } : x)), start = Date.now();
      setJobs(j => [{ id, name: f.name, p: 0 }, ...j]);
      for (let n = 1; ; n++) try {
        let into = dir?.id || '', key = '';
        if (to.cred.type === 'mega') for (const part of (f.webkitRelativePath || '').split('/').slice(0, -1)) {
          key += '/' + part;
          into = made[key] ||= await to.drv.mkdir(into, part);
        }
        if (!(await to.drv.list(into)).some(y => !y.dir && y.name === f.name && y.size === f.size)) await to.drv.upload(into, f, p => set({ p, speed: f.size * p / Math.max(0.1, (Date.now() - start) / 1000) })); set({ p: 1 }); logit(T('Tải lên'), f.name, here()); to.quota[0] += f.size; break; }
      catch (e) { if (n < 3) { await new Promise(r => setTimeout(r, n * 3000)); continue; } set({ fail: true }); throw e; }
    }
    notify(`${t('up')}: ${t('done')} (${files.length})`, 'upload');
  });
  const download = async list => await gate(list) && run(async () => {
    logit('Tải xuống', list.map(i => i.name).join(', '));
    const id = crypto.randomUUID(), end = o => setJobs(j => j.map(x => x.id === id ? { ...x, ...o } : x));
    setJobs(j => [{ id, name: list[0].name, down: true }, ...j]); setPanel(2);
    try {
    const a = list[0];
    if (list.length === 1 && !a.dir) { if (a.url) window.open(a.url, '_blank', 'noopener'); else { save(await acc(a.acc).drv.blob(a), a.name); notify(t('done') + ': ' + a.name, 'download'); } return; }
    const zip = new (await import('jszip')).default();
    const add = async (it, z, drv) => {
      if (it.dir) { const f = z.folder(it.name); for (const c of await drv.list(it.id)) await add(c, f, drv); }
      else z.file(it.url ? it.name + '.url' : it.name, it.url ? '[InternetShortcut]\nURL=' + it.url : await drv.blob(it));
    };
    for (const it of list) await add(it, zip, acc(it.acc).drv);
    save(await zip.generateAsync({ type: 'blob' }), 'Ronin-files.zip'); notify(t('done'), 'download');
    } catch (e) { end({ fail: true }); throw e; } finally { end({ p: 1 }); }
  });
  const locks = cfg?.locks || [];
  const gate = async list => {
    if (!cfg.pw || !list.some(i => locks.includes(i.id))) return true;
    const r = await ask({ title: t('pw'), fields: [['p', t('pw'), 'password']] });
    if (r && await hash(r.p) === cfg.pw) return true;
    if (r) say(t('wrong'));
    return false;
  };
  const note = () => setDoc({ name: '', acc: target.key, key: 'new', isNew: true, rich: true, parent: dir?.id || '' });
  const task = async (title, list, fn, where) => {
    const id = crypto.randomUUID(), set = o => setJobs(j => j.map(x => x.id === id ? { ...x, ...o } : x));
    setJobs(j => [{ id, name: `${title} (${list.length})`, p: 0, note: '…' }, ...j]); setPanel(2);
    try {
      for (const [i, it] of list.entries()) {
        const step = (part, name = it.name) => set({ p: (i + Math.min(part, 0.99)) / list.length, note: `${i + 1}/${list.length} · ${name}` });
        step(0); await fn(it, step);
      }
      set({ p: 1, note: '' }); logit(title, list.map(i => (i.dir ? '📁 ' : '') + i.name).join(', '), where || here()); notify(`${title}: ${t('done')}`, 'task');
    } catch (e) { set({ fail: true }); throw e; }
  };
  const runPaste = job => act(async () => {
    const to = acc(job.to).drv;
    let left = job.list;
    const keepJob = () => localStorage.setItem('pending', JSON.stringify({ ...job, list: left }));
    keepJob();
    await task(job.cut ? T('Di chuyển') : T('Sao chép'), job.list, async (it, step) => {
      const from = acc(it.acc).drv;
      if (job.cut && it.acc === job.to && from.move) await from.move(it, job.dest);
      else {
        const copy = async (x, into) => {
          const same = (await to.list(into)).find(y => y.name === x.name && !y.dir === !x.dir && (x.dir || y.size === x.size));
          if (x.dir) { const id = same ? same.id : await to.mkdir(into, x.name); for (const c of await from.list(x.id)) await copy(c, id); }
          else if (!same) { step(0, x.name); await to.upload(into, new File([await from.blob(x)], x.name), p => step(p, x.name)); }
        };
        await copy(it, job.dest);
        if (job.cut) await from.remove(it);
      }
      left = left.filter(x => x.key !== it.key); keepJob();
    }, job.route);
    localStorage.removeItem('pending'); setClip(); setSel([]);
  });
  const paste = () => {
    if (clip.list.some(it => it.dir && path.some(p => p.key === it.key))) return say(T('Không thể dán thư mục vào chính nó'));
    runPaste({ route: `${clip.from || ''} → ${here()}`, cut: !!clip.cut, to: target.key, dest: dir?.id || '', list: clip.list.map(({ id, key, acc, name, dir, size }) => ({ id, key, acc, name, dir, size })) });
  };
  const asked = useRef(false);
  useEffect(() => {
    const job = JSON.parse(localStorage.getItem('pending') || 'null');
    if (!job || asked.current || busy || ![job.to, ...job.list.map(i => i.acc)].every(acc)) return;
    asked.current = true;
    ask({ title: `Làm tiếp ${job.cut ? 'di chuyển' : T('sao chép')} đang dở (${job.list.length} mục)?`, danger: true }).then(async ok => {
      if (!ok) return localStorage.removeItem('pending');
      for (const k of new Set([job.to, ...job.list.map(i => i.acc)])) await acc(k).drv.all?.();
      runPaste(job);
    });
  }, [accs, busy]);
  const take = async (list, cut) => { if (cut && readOnly(list)) return; if (!await gate(list)) return; setClip({ list, cut, from: here() }); setSel([]); say(T('Mở thư mục đích rồi bấm Dán')); };
  const bulk = (x, y) => setCtx({ x, y, list: [[I.Download, t('dl'), () => download(picked)], [I.Copy, T('Sao chép'), () => take(picked)], !ro && [I.Scissors, T('Di chuyển'), () => take(picked, true)], [I.Pin, T('Ghim'), () => put({ fav: [...new Set([...favs, ...picked.map(i => i.id)])] })], cfg.pw && [I.Lock, T('Khóa / mở khóa'), async () => { if (await gate(picked)) { const all = picked.every(i => locks.includes(i.id)), ids = picked.map(i => i.id); put({ locks: all ? locks.filter(i => !ids.includes(i)) : [...new Set([...locks, ...ids])] }); } }], !ro && [I.Trash2, T('Xóa'), () => remove(picked)]] });
  const info = it => ask({ title: it.name, choices: { a: acc(it.acc)?.label, s: it.dir ? t('folder') : size(it.size) || '0 B', d: it.date ? new Date(it.date * 1000).toLocaleString(cfg.lang) : '—', l: locks.includes(it.id) ? '🔒 Đã khóa' : T('Không khóa') } });
  const lock = async it => {
    if (!cfg.pw) return say(T('Đặt mật khẩu trong Cài đặt trước'));
    if (await gate([it])) put({ locks: locks.includes(it.id) ? locks.filter(x => x !== it.id) : [...locks, it.id] });
  };
  const flip = (k, id) => { const l = cfg[k] || []; put({ [k]: l.includes(id) ? l.filter(x => x !== id) : [...l, id] }); };
  const open = async it => {
    if (!await gate([it])) return;
    if (it.dir) return setPath([...path, it]);
    logit('Mở', it.name);
    if (!it.url) return setDoc({ ...it, parent: it.parent ?? (dir?.id || '') });
    download([it]);
  };
  // Mở popup ngay, lấy link sau; quá 30 giây thì báo lỗi thay vì quay mãi
  const share = async it => {
    if (!await gate([it])) return;
    const id = Date.now();
    setSharing({ id, name: it.name });
    try {
      let timer;
      const url = it.url || cfg.links?.[it.id] || await Promise.race([acc(it.acc).drv.share(it), new Promise((_, no) => { timer = setTimeout(() => no(new Error(T('MEGA không phản hồi, hãy thử lại'))), 240000); })]);
      clearTimeout(timer);
      setCfg(c => ({ ...c, links: { ...c.links, [it.id]: url } }));
      logit(T('Chia sẻ'), it.name); put({ shared: [...new Set([...(cfg.shared || []), it.id])] });
      setSharing(x => (x?.id === id ? { ...x, url } : x));
    } catch (e) { setSharing(x => (x?.id === id ? { ...x, error: err(e.message) } : x)); }
  };
  const logout = async () => {
    if (me && !await ask({ title: T('Đăng xuất? Liên kết kho trên máy này sẽ bị xóa (đăng nhập lại để lấy về).'), danger: true })) return;
    await db?.auth.signOut(); sessionStorage.clear(); localStorage.removeItem('vault'); localStorage.removeItem('device'); localStorage.removeItem('guest'); ['sync', 'syncUser', 'synced'].forEach(k => localStorage.removeItem(k)); loaded.current = false; failed.current = []; setAccs([]); put({ pw: '', fav: [], locks: [] });
    setTimeout(() => location.reload(), 100);
  };
  const external = async (it, mode) => await gate([it]) && run(async () => {
    const ext = it.name.split('.').pop().toLowerCase(), img = /^(png|jpe?g|webp|gif|bmp)$/.test(ext);
    const blob = await acc(it.acc).drv.blob(it);
    if (mode === 'send') return setSharing(undefined) || await ask({ title: `Gửi ${it.name} sang app khác?` }) && navigator.share({ files: [new File([blob], it.name, { type: img ? 'image/' + ext.replace('jpg', 'jpeg') : 'text/plain' })] });
    if (!img) { await navigator.clipboard.writeText(await blob.text()); return say(T('Đã sao chép nội dung')); }
    const b = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; c.getContext('2d').drawImage(b, 0, 0);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': await new Promise(r => c.toBlob(r, 'image/png')) })]); say(T('Đã sao chép ảnh'));
  });
  const rename = async it => { if (readOnly([it])) return; if (!await gate([it])) return; const n = await ask({ title: t('newname'), value: it.name }); if (n) act(async () => { await acc(it.acc).drv.rename(it, n); logit('Đổi tên', `${it.name} → ${n}`); }); };
  const remove = async (list, hard) => { if (!readOnly(list) && await gate(list) && await ask({ title: `${t('confirm')} (${list.length})`, danger: true })) act(async () => {
    await task(T('Xóa'), list, async it => { await acc(it.acc).drv.remove(it, hard); setItems(x => x.filter(i => i.key !== it.key)); });
    setSel([]);
    if (view === 'stats') await scan();
  }); };
  const mkdir = async () => { const n = await ask({ title: t('fname'), value: '' }); if (n) act(async () => { await target.drv.mkdir(dir?.id || '', n); logit(T('Tạo thư mục'), n); }); };
  const addLink = async () => {
    const url = await ask({ title: t('paste'), value: '' });
    if (!/^https?:\/\//i.test(url || '')) return;
    const n = await ask({ title: t('name'), value: url }); if (n) act(() => target.drv.addLink(dir?.id || '', n, url));
  };
  const addAccount = async () => {
    const type = await ask({ title: t('add'), choices: SRC });
    if (!type) return;
    const fields = type === 'mega' ? [['email', 'Email', 'email'], ['password', t('pw'), 'password'], ['code', '2FA', 'text']] : type === 'dropbox' ? [['token', 'Access token', 'password']] : [];
    const data = fields.length ? await ask({ title: SRC[type], fields }) : {};
    if (data) run(async () => { const a = await open1({ type, ...data, code: undefined, ...(data.code && { code: data.code }) }); setAccs(x => [...x.filter(y => y.key !== a.key), a]); });
  };
  const renameAcc = async a => { const n = await ask({ title: t('newname'), value: a.label }); if (n) setAccs(x => x.map(y => y === a ? { ...a, label: n, cred: { ...a.cred, name: n } } : y)); };
  const setCred = (a, o) => setAccs(x => x.map(y => y.key === a.key ? { ...y, cred: { ...y.cred, ...o } } : y));
  const picFor = useRef();
  const accImage = async file => {
    const img = await createImageBitmap(file), c = document.createElement('canvas'), m = Math.min(img.width, img.height);
    c.width = c.height = 80; c.getContext('2d').drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, 80, 80);
    setCred(picFor.current, { icon: c.toDataURL('image/jpeg', 0.8) });
  };
  const editAcc = (a, e) => setCtx({ x: e.clientX, y: e.clientY, list: [[I.Pencil, t('newname'), () => renameAcc(a)],
    [I.Smile, T('Chọn icon'), () => setPicking(a)],
    [I.ImageUp, 'Đổi ảnh', () => { picFor.current = a; document.getElementById('accimg').click(); }],
    [I.Pin, a.cred.pin ? 'Bỏ ghim' : T('Ghim lên đầu'), () => setCred(a, { pin: !a.cred.pin })],
    [I.Star, a.cred.star ? 'Bỏ yêu thích' : T('Yêu thích'), () => setCred(a, { star: !a.cred.star })],
    [a.cred.lock ? I.LockOpen : I.Lock, a.cred.lock ? 'Mở khóa kho' : T('Khóa kho'), async () => { if (!cfg.pw) return say(T('Đặt mật khẩu trong Cài đặt trước')); if (await unlockDrive(a)) { setCred(a, { lock: !a.cred.lock }); setOpened(o => o.filter(k => k !== a.key)); setItems([]); } }],
    [a.cred.ro ? I.PencilLine : I.Eye, a.cred.ro ? 'Cho phép đọc/ghi' : T('Đặt chỉ đọc'), async () => { if (await unlockDrive(a)) setCred(a, { ro: !a.cred.ro }); }]] });
  const unlockDrive = async a => {
    if (!a?.cred.lock || opened.includes(a.key)) return true;
    if (!cfg.pw) { say(T('Đặt mật khẩu trong Cài đặt trước')); return false; }
    const r = await ask({ title: a.label, fields: [['p', t('pw'), 'password']] });
    if (!r) return false;
    if (await hash(r.p) !== cfg.pw) { say(t('wrong')); return false; }
    setOpened(o => [...o, a.key]); return true;
  };
  const drop = async a => { if (await ask({ title: `${t('disconnect')}: ${a.label}?`, danger: true })) { setAccs(x => x.filter(y => y !== a)); pick('all'); } };
  const pick = async k => { if (!await unlockDrive(acc(k))) return; setScope(k); setPath([]); setSel([]); setView('files'); setMenu(false); };
  const [send, setSend] = useState(), [tab, setTab] = useState('ui'), [bin, setBin] = useState([]);
  const [me, setMe] = useState(), [um, setUm] = useState(false), [sharing, setSharing] = useState();
  const [doc, setDoc] = useState(), [ctx, setCtx] = useState(), [clip, setClip] = useState(), [pools, setPools] = useState(false), press = useRef({});
  const [tree, setTree] = useState([]);
  const scan = async () => setTree((await Promise.all(accs.filter(a => !shut(a)).map(async a => (await (a.drv.all?.() ?? a.drv.list(''))).map(i => ({ ...i, acc: a.key, key: a.key + i.id }))))).flat());
  const go = v => { setView(v); setMenu(false); if (v === 'set') setDraft(cfg); if (v === 'stats') run(scan); };
  const loadBin = async () => setBin((await Promise.all(accs.map(async a => (await a.drv.trash?.() || []).map(i => ({ ...i, acc: a.key, key: a.key + i.id }))))).flat());
  const backup = async () => {
    const p = (await ask({ title: T('Sao lưu'), fields: [['p', t('pw'), 'password']] }))?.p;
    if (p) save(new Blob([await pack(p, JSON.parse(creds))]), 'ronin-backup.json');
  };
  const restoreFile = async file => {
    const p = (await ask({ title: T('Khôi phục'), fields: [['p', t('pw'), 'password']] }))?.p;
    if (p) unpack(p, await file.text()).then(restore).catch(() => say(t('wrong')));
  };
  const unlock = async e => {
    e.preventDefault();
    if (await hash(pw.in || '') !== cfg.pw) return say(t('wrong'));
    setPass(pw.in); setLocked(false); setPw({}); setMsg(''); restore(await unseal(pw.in));
  };
  const changePw = async e => {
    e.preventDefault();
    if (cfg.pw && await hash(pw.old || '') !== cfg.pw) return say(t('wrong'));
    put({ pw: pw.new ? await hash(pw.new) : '' }); setPass(pw.new || ''); setPw({}); e.target.reset(); say(t('saved'));
  };
  const working = jobs.some(j => j.p !== 1 && !j.fail);
  useEffect(() => {
    if (!working) return;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    let lock;
    navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {});
    addEventListener('beforeunload', warn);
    window.RoninApp?.busy(true);
    return () => { removeEventListener('beforeunload', warn); lock?.release(); window.RoninApp?.busy(false); };
  }, [working]);
  useEffect(() => { if (kind !== 'all' && !busy) scan().catch(() => {}); }, [kind, accs, busy]);
  const [art, setArt] = useState();
  const songs = () => items.filter(i => /\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(i.name));
  const step = (d, mix) => { const l = songs(), i = l.findIndex(x => x.id === doc.id); if (l.length < 2) return; const n = l[mix ? (i + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length : (i + d + l.length) % l.length]; setDoc({ ...n, parent: doc.parent }); };
  useEffect(() => {
    setArt();
    if (!doc || !/\.(mp3|m4a|wav|ogg|flac|aac)$/i.test(doc.name)) return;
    const base = doc.name.replace(/\.\w+$/, '').toLowerCase();
    const pic = items.find(i => /\.(jpe?g|png|webp)$/i.test(i.name) && (i.name.toLowerCase().startsWith(base) || /^(cover|folder|albumart)/i.test(i.name)));
    if (pic) acc(pic.acc)?.drv.blob(pic).then(b => setArt(URL.createObjectURL(b))).catch(() => {});
  }, [doc?.key]);
  const here = () => [acc(active)?.label || t('pool'), ...path.map(p => p.name)].join('/');
  useEffect(() => feed.watch(r => { say(`${r.device}: ${r.action} ${r.detail}`); notify(`${r.device}: ${r.action} ${r.detail}`, 'task'); setTick(n => n + 1); }), [me?.id]);
  // Nút Back của điện thoại: đóng popup, lên thư mục cha, về Tổng quan rồi mới thoát
  const back = useRef(), leaving = useRef(false);
  back.current = () => {
    if (box) box.done();
    else if (ctx) setCtx();
    else if (doc) document.querySelector('.vbar button:last-of-type')?.click();
    else if (modal || sharing || send) { setModal(); setSharing(); setSend(); }
    else if (menu || um) { setMenu(false); setUm(false); }
    else if (sel.length) setSel([]);
    else if (path.length) setPath(path.slice(0, -1));
    else if (view !== 'files' || scope !== 'all' || kind !== 'all') { setKind('all'); pick('all'); }
    else ask({ title: T('Thoát ứng dụng?'), danger: true }).then(ok => { if (ok) { leaving.current = true; history.go(-((history.state?.ronin || 0) + 1)); setTimeout(() => window.close(), 300); } });
    return true;
  };
  useEffect(() => {
    // Đẩy sẵn vài mốc lịch sử ngay lúc chạm: Chrome bỏ qua mốc được thêm khi không có thao tác
    const arm = () => { for (let n = history.state?.ronin || 0; n < 6;) history.pushState({ ...history.state, ronin: ++n }, ''); };
    const pop = () => { if (leaving.current) return; back.current(); if (!history.state?.ronin) history.pushState({ ...history.state, ronin: 1 }, ''); };
    addEventListener('click', arm, true); addEventListener('popstate', pop);
    return () => { removeEventListener('click', arm, true); removeEventListener('popstate', pop); };
  }, []);

  if (!cfg) return null;
  if (locked) return <form className="card login" onSubmit={unlock}><I.Lock size={40} />
    <input type="password" autoFocus placeholder={t('pw')} onChange={e => setPw({ in: e.target.value })} /><Btn icon={I.LogIn} label={t('login')} className="primary">{t('login')}</Btn><p>{toast}</p></form>;

  const favs = cfg.fav || [];
  const home = scope === 'all' && !path.length && kind === 'all' && !q;
  const sorted = [...accs].sort((a, b) => !!b.cred.pin - !!a.cred.pin || !!b.cred.star - !!a.cred.star);
  const source = kind === 'all' ? items : tree.filter(i => kind === 'fav' || !i.dir);
  const shown = source.filter(i => !home && i.name.toLowerCase().includes(q.toLowerCase()) && (kind === 'all' || (kind === 'fav' ? (cfg.star || []).includes(i.id) : i.dir ? kind !== 'recent' : kind === 'recent' || catOf(i.name) === kind)))
    .sort((a, b) => b.dir - a.dir || (kind !== 'recent' && sort === 'name' ? a.name.localeCompare(b.name) : kind === 'recent' ? b.date - a.date : b[sort] - a[sort]));
  const picked = source.filter(i => sel.includes(i.key));
  const nav = (on, C, label, click) => <button key={label} title={label} className={on ? 'on' : ''} onClick={click}><C size={18} /><span>{label}</span></button>;
  const total = accs.reduce((n, a) => [n[0] + (a.quota?.[0] || 0), n[1] + (a.quota?.[1] || 0)], [0, 0]);
  const card = (k, C, label, quota) => <button key={k} title={label} className={'card' + (scope === k ? ' sel' : '') + (quota && quota[0] / quota[1] > 0.9 ? ' high' : quota && quota[0] / quota[1] > 0.7 ? ' mid' : '')} onClick={() => pick(k)}><span>{acc(k)?.cred.icon ? (acc(k).cred.icon.match(/^(data:|https:)/) ? <img className="ava" src={acc(k).cred.icon} alt="" /> : <span className="emo">{acc(k).cred.icon}</span>) : <C size={20} />}<b>{label}</b>{acc(k)?.cred.lock && <I.Lock size={15} />}{acc(k)?.cred.ro && <I.Eye size={15} />}{acc(k)?.cred.pin && <I.Pin size={14} />}{acc(k)?.cred.star && <I.Star size={14} />}</span><progress value={quota?.[0] || 0} max={quota?.[1] || 1} /><small>{size(quota?.[0]) || '0 B'} / {size(quota?.[1]) || '∞'}</small></button>;
  const files = tree.filter(i => !i.dir), seen = {};
  files.forEach(f => (seen[f.name + f.size] ||= []).push(f));
  const groups = [['big', I.Weight, [...files].sort((a, b) => b.size - a.size).slice(0, 10)], ['dup', I.Copy, Object.values(seen).flatMap(g => g.slice(1))], ['hollow', I.FolderX, tree.filter(i => i.empty)]];

  return <div className="shell">
    <header><Btn icon={I.Menu} label="Menu" className="burger" onClick={() => setMenu(!menu)} />{busy ? <I.Loader2 className="brand spin" /> : <I.Cloud className="brand" />}<strong>Ronin Share</strong>
      <label className="search"><I.Search size={17} /><input type="search" placeholder={t('search')} value={q} onChange={e => { setQ(e.target.value); setView('files'); }} /></label>
      {!window.RoninApp && <Btn icon={I.MonitorDown} label={T('Tải ứng dụng')} onClick={getApp} />}
      <Btn icon={{ light: I.Sun, dark: I.Moon, system: I.Monitor }[cfg.theme]} label={t('theme')} onClick={() => { const theme = { light: 'dark', dark: 'system', system: 'light' }[cfg.theme]; put({ theme }); setDraft(d => ({ ...d, theme })); }} />
      <Btn icon={I.RefreshCw} label={t('ref')} onClick={() => run(quotas)} />
      <Btn icon={I.Bell} label={t('notify')} onClick={async () => say(await window.Notification?.requestPermission() || 'denied')} />
      <button className="avabtn" title={T('Tài khoản')} onClick={() => setUm(!um)}>{me?.avatar ? <img className="ava" src={me.avatar} alt="" /> : <I.CircleUserRound size={20} />}</button>
      {um && <div className="ctxbg" onClick={() => setUm(false)}><div className="ctx um">
        <b>{me?.name || T('Khách')}</b>
        {[[I.CircleUserRound, me ? T('Tài khoản') : T('Đăng nhập'), () => go('me')], [I.Settings, t('set'), () => go('set')], [I.Link, T('Link đã chia sẻ'), () => go('links')], [I.LogOut, t('logout'), logout]].map(([C, l, fn]) => <button key={l} onClick={fn}><C size={17} />{l}</button>)}
      </div></div>}
    </header>
    <aside className={menu ? 'show' : ''}>
      <div className="sidelogo"><I.Cloud />Ronin Share</div><hr />
      {Object.entries(KINDS).map(([k, [, C]]) => nav(view === 'files' && kind === k, C, t(k), () => { setKind(k); if (k === 'all') pick('all'); else { setPath([]); go('files'); } }))}
      <hr /><button className={'store' + (view === 'storage' ? ' on' : '')} onClick={() => go('storage')}><I.Layers size={18} /><span>{t('pool')}<progress value={total[0]} max={total[1] || 1} /><small>{size(total[0]) || '0 B'} / {size(total[1]) || '0 B'}</small></span></button>
      <hr />{nav(view === 'friends', I.MessageCircle, T('Bạn bè'), () => go('friends'))}{nav(view === 'links', I.Link, T('Link đã chia sẻ'), () => go('links'))}{nav(view === 'log', I.History, T('Lịch sử'), () => go('log'))}
      <hr />{nav(view === 'trash', I.Trash, T('Thùng rác'), () => { go('trash'); setSel([]); run(loadBin); })}{nav(panel > 0, I.ArrowUpDown, t('trans'), () => { setPanel(2); setMenu(false); })}{nav(view === 'set', I.Settings, t('set'), () => go('set'))}
    </aside>
    <main onContextMenu={e => { if (e.target.closest('input,textarea')) return; e.preventDefault(); if (view === 'files') setCtx({ x: e.clientX, y: e.clientY }); }} className={drag ? 'drag' : ''} onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={e => { e.preventDefault(); setDrag(false); upload([...e.dataTransfer.files]); }}>
      <Social view={view} send={send} onSent={() => setSend()} creds={accs.filter(a => !a.cred.env).map(a => a.cred)} onPull={restore} ask={ask} say={say} onProfile={setMe} notify={notify} />
      <Sync prefs={JSON.stringify({ pw: cfg.pw || '', locks: cfg.locks || [], fav: cfg.fav || [], star: cfg.star || [], shared: cfg.shared || [] })} applyPrefs={put} creds={creds} ready={!busy && loaded.current} apply={applyCloud} ask={ask} say={say} />
      <Links view={view} item={sharing} onClose={() => setSharing()} ask={ask} say={say} />
      {['friends', 'shared', 'me', 'links'].includes(view) ? null : view === 'set' ? <section className="settings" data-tab={tab}>
        <div className="card wide" data-g="noti">{[['upload', T('Tải lên xong')], ['download', T('Tải xuống xong')], ['task', T('Sao chép, di chuyển, xóa')], ['message', 'Tin nhắn mới'], ['full', T('Kho sắp đầy')]].map(([k, l]) => <label key={k} className="switch">{l}<input type="checkbox" role="switch" checked={cfg.noti?.[k] !== false} onChange={e => { put({ noti: { ...cfg.noti, [k]: e.target.checked } }); if (e.target.checked) window.Notification?.requestPermission(); }} /></label>)}</div>
        <div className="tabs">{[['ui', I.Palette, T('Giao diện')], ['sec', I.ShieldCheck, T('Bảo mật')], ['store', I.Database, T('Lưu trữ')], ['noti', I.Bell, T('Thông báo')], ['about', I.Info, T('Thông tin')]].map(([k, C, l]) => <button key={k} type="button" className={tab === k ? 'primary' : ''} onClick={() => setTab(k)}><C size={16} />{l}</button>)}{['lang', 'theme', 'mode', 'color', 'layout', 'icons', 'pack'].some(k => draft[k] !== cfg[k]) && <button className="primary apply" onClick={() => { put({ lang: draft.lang, theme: draft.theme, mode: draft.mode, color: draft.color, layout: draft.layout, icons: draft.icons, pack: draft.pack }); setToast(tr(draft.lang)('applied')); setTimeout(() => setToast(''), 3000); }}><I.Check size={17} />{t('apply')}</button>}</div>
        <div className="card" data-g="store"><span><I.HardDriveDownload size={18} />{T('Sao lưu')}</span><button onClick={backup}><I.Download size={16} />{T('Xuất file')}</button><label className="btn"><I.Upload size={16} />{T('Nhập file')}<input type="file" hidden onChange={e => { if (e.target.files[0]) restoreFile(e.target.files[0]); e.target.value = ''; }} /></label></div>
        {[['layout', I.LayoutDashboard, T('Bố cục'), { classic: T('Cổ điển'), rounded: T('Bo tròn'), compact: T('Gọn'), glass: T('Kính mờ') }], ['pack', I.Blocks, T('Thư viện icon'), { lucide: 'Lucide', tabler: 'Tabler', ph: 'Phosphor', mdi: 'Material' }], ['icons', I.Shapes, T('Bộ icon'), { color: T('Màu'), mono: T('Đơn sắc'), thin: T('Nét mảnh'), bold: T('Nét đậm'), emoji: T('Hình ảnh (emoji)') }]].map(([k, C, label, opts]) => <label key={k} data-g="ui" className="card"><span><C size={18} />{label}</span><select value={draft[k] || ''} onChange={e => setDraft(d => ({ ...d, [k]: e.target.value }))}>{Object.entries(opts).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>)}
        <div data-g="store" className="card wide"><span><I.Link size={18} />{t('links')}</span>
          {accs.map(a => <div className="acc" key={a.key}><I.Database size={18} /><span className="grow">{a.label}<small>{a.cred.email}</small></span><Btn icon={I.Pencil} label={t('newname')} onClick={e => editAcc(a, e)} /><Btn icon={I.Unplug} label={t('disconnect')} onClick={() => drop(a)} /></div>)}
          <Btn icon={I.Plus} label={t('add')} onClick={addAccount}>{t('add')}</Btn></div>
        
        <label data-g="ui" className="card"><span><I.Languages size={18} />{t('lang')}</span><select value={draft.lang} onChange={e => setDraft({ ...draft, lang: e.target.value })}>{Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label data-g="ui" className="card"><span><I.Palette size={18} />{t('theme')}</span><select value={draft.theme} onChange={e => setDraft({ ...draft, theme: e.target.value })}>{['light', 'dark', 'system'].map(k => <option key={k} value={k}>{t(k)}</option>)}</select></label>
        <div data-g="ui" className="card"><span><I.PaintBucket size={18} />{t('color')}</span><div className="swatches">{Object.entries(COLORS).map(([k, c]) => <button key={k} type="button" aria-label={k} title={k} style={{ background: c }} onClick={() => setDraft({ ...draft, color: k })}>{draft.color === k && <I.Check size={16} />}</button>)}</div></div>
        <label data-g="sec" className="card"><span><I.ShieldCheck size={18} />{t('access')}</span><select value={draft.mode} onChange={e => setDraft({ ...draft, mode: e.target.value })}><option value="write">{t('write')}</option><option value="read">{t('read')}</option></select></label>
        <form data-g="sec" className="card" onSubmit={changePw}><span><I.KeyRound size={18} />{t('pw')}</span>
          {cfg.pw && <input type="password" placeholder={t('old')} onChange={e => setPw({ ...pw, old: e.target.value })} />}
          <input type="password" autoComplete="new-password" placeholder={t('new')} onChange={e => setPw({ ...pw, new: e.target.value })} />
          <button className="primary">{t('save')}</button><small>{t('note')}. {t('auto')}.</small></form>
        <div data-g="about" className="card"><span><I.Info size={18} />{t('about')}</span>Ronin Share · V{VERSION}<small>© 2026 Ronin. All rights reserved.</small></div>
      </section> : view === 'storage' ? <>
        <div className="bar"><h2 className="grow">{t('pool')}</h2><Btn icon={grid ? I.List : I.LayoutGrid} label="View" onClick={() => setGrid(!grid)} /><Btn icon={I.ChartPie} label={t('stats')} onClick={() => go('stats')} /><Btn icon={I.RefreshCw} label={T('Đồng bộ')} onClick={() => (me ? dispatchEvent(new Event('ronin-pull')) : go('me'))} /><Btn icon={I.Plus} label={t('add')} className="primary" onClick={addAccount} /></div>
        <div className={grid ? 'cats' : 'rows'}>{[{ key: 'all', label: t('pool'), quota: total }, ...sorted].map(a => <div key={a.key} className="acccard">{card(a.key, a.key === 'all' ? I.Layers : I.Database, a.label, a.quota)}
          {a.key !== 'all' && <div><Btn icon={I.Pencil} label={t('newname')} onClick={e => editAcc(a, e)} /><Btn icon={I.Unplug} label={t('disconnect')} onClick={() => drop(a)} /></div>}</div>)}</div>
      </> : view === 'log' ? <><div className="bar"><h2 className="grow">{T('Lịch sử')}</h2><Btn icon={I.Trash2} label={t('del')} onClick={() => { setLog([]); localStorage.removeItem('log'); feed.wipe(); }} /></div><ul>{log.map((l, i) => <li key={l.at + '' + i}><I.History size={17} /><span className="name">{l.action}: {l.name}</span><small>{new Date(l.at).toLocaleString(cfg.lang)}</small></li>)}{!log.length && <p className="empty">{t('empty')}</p>}</ul></> : view === 'trash' ? <>{!ro && bin.length > 0 && <div className="bar"><Btn icon={I.CheckSquare} label={t('selall')} onClick={() => setSel(sel.length === bin.length ? [] : bin.map(f => f.key))} />{sel.length > 0 && <Btn icon={I.Trash2} label={t('del')} className="primary" disabled={busy} onClick={async () => { const list = bin.filter(f => sel.includes(f.key)); if (await ask({ title: `${t('del')} (${list.length})?`, danger: true })) act(async () => { await task(T('Xóa'), list, f => acc(f.acc).drv.remove(f, true), t('pool')); await loadBin(); }); }}>{sel.length}</Btn>}</div>}<ul>{bin.map(f => <li key={f.key}><input type="checkbox" checked={sel.includes(f.key)} onChange={() => setSel(x => x.includes(f.key) ? x.filter(k => k !== f.key) : [...x, f.key])} />{(F => <F size={20} />)(fileIcon(f.name))}<span className="name">{f.name}<small className="meta">{acc(f.acc)?.label.split('@')[0]} {size(f.size)}</small></span>
        {!ro && <><Btn icon={I.ArchiveRestore} label={T('Khôi phục')} disabled={busy} onClick={() => act(async () => { await acc(f.acc).drv.restore(f); await loadBin(); })} />
        <Btn icon={I.Trash2} label={t('del')} disabled={busy} onClick={async () => { if (await ask({ title: `${t('del')}: ${f.name}?`, danger: true })) act(async () => { await acc(f.acc).drv.remove(f, true); await loadBin(); }); }} /></>}</li>)}{!bin.length && <p className="empty">{t('empty')}</p>}</ul></>
      : view === 'stats' ? <>
        <div className="cats">{card('all', I.Layers, t('pool'), total)}{accs.map(a => card(a.key, I.Database, a.label, a.quota))}</div>
        <div className="cats">{['image', 'video', 'doc', 'other'].map(k => { const l = files.filter(f => catOf(f.name) === k), C = KINDS[k][1]; return <div key={k} className="card" title={t(k)}><span><C size={20} /><b>{size(l.reduce((n, f) => n + f.size, 0)) || '0 B'}</b></span><small>{l.length} {t('items')}</small></div>; })}</div>
        {!ro && <Btn icon={I.Trash} label={t('trash')} disabled={busy} onClick={async () => { if (await ask({ title: t('trash') + '?', danger: true })) act(async () => { for (const a of accs) await a.drv.emptyTrash?.(); }); }}>{t('trash')}</Btn>}
        {groups.map(([k, C, list]) => <details key={k} className="card"><summary><C size={17} /> {t(k)} ({list.length})</summary><ul>{list.map(f => <li key={f.key}><span className="name">{f.path}{f.name}</span><small>{size(f.size)}</small>{!ro && <Btn icon={I.Trash2} label={t('del')} disabled={busy} onClick={() => remove([f], true)} />}</li>)}</ul></details>)}
      </> : <>
        {!path.length && kind === 'all' && !q && [T('Đã ghim')].map(title => { const list = tree.filter(i => favs.includes(i.id));
          return list.length > 0 && <div key={title}><h3>{title}</h3><div className="strip">{list.map(it => <button key={it.key} className="card" title={it.path} onClick={() => it.dir ? (setScope(it.acc), setPath([it])) : open(it)}>{it.dir ? <I.Folder className="folder" /> : (F => <F />)(fileIcon(it.name))}<span>{it.name}</span>{!it.dir && it.size > 0 && <em className="fsize">{size(it.size)}</em>}</button>)}</div></div>; })}
        <div className="sticky"><nav><Btn icon={I.Home} label={t('store')} onClick={() => { setKind('all'); pick('all'); }}>{(kind !== 'all' || !path.length) && <b className='hometitle'>{kind !== 'all' ? t(kind) : scope === 'all' ? t('all') : acc(scope)?.label}</b>}</Btn><div className="line">{kind === 'all' && path.map((p, n) => <button key={p.key} onClick={() => setPath(path.slice(0, n + 1))}><I.ChevronRight size={14} /><I.Folder size={16} className="folder" />{p.name}</button>)}</div></nav>
        <div className="bar line">
          {!ro && target?.drv.upload && <Btn icon={I.Plus} label={T('Tạo mới')} className="primary fab" disabled={busy} onClick={e => setCtx({ x: e.clientX, y: e.clientY, list: [[I.FileUp, T('Tải file'), () => document.getElementById('up').click()], target.cred.type === 'mega' && [I.FolderUp, T('Tải thư mục'), () => document.getElementById('updir').click()], target.cred.type === 'mega' && [I.FilePen, T('Ghi chú'), note], [I.FolderPlus, t('folder'), mkdir]] })} />}
          {!ro && target?.drv.addLink && <Btn icon={I.Link} label={t('paste')} onClick={addLink} />}
          {!ro && clip && target && <Btn icon={I.ClipboardPaste} label={T('Dán')} className="primary" disabled={busy} onClick={paste} />}
          <Btn icon={I.ArrowLeft} label={t('back')} disabled={!path.length} onClick={() => setPath(path.slice(0, -1))} />
          <Btn icon={I.ArrowDownUp} label={t('name')} onClick={e => setCtx({ x: e.clientX, y: e.clientY, list: [['name', I.ArrowDownAZ], ['date', I.CalendarArrowDown], ['size', I.ArrowDownWideNarrow]].map(([k, C]) => [C, t(k) + (sort === k ? ' ✓' : ''), () => setSort(k)]) })} />
          <Btn icon={grid ? I.List : I.LayoutGrid} label="View" onClick={() => setGrid(!grid)} />
          <Btn icon={I.CheckSquare} label={t('selall')} onClick={() => setSel(sel.length === shown.length ? [] : shown.map(i => i.key))} />
          {picked.length > 0 && <Btn icon={I.ListChecks} label={T('Tác vụ')} className="tasks" disabled={busy} onClick={e => bulk(e.clientX, e.clientY)}><b className="count">{picked.length}</b></Btn>}
        </div></div>
        {home && <div className="cats">{sorted.map(a => card(a.key, a.cred.type === 'links' ? I.Link : I.HardDrive, a.label, a.quota))}</div>}
        <input id="up" type="file" multiple hidden onChange={e => { upload([...e.target.files]); e.target.value = ''; }} />
        <input id="updir" type="file" webkitdirectory="" hidden onChange={e => { upload([...e.target.files]); e.target.value = ''; }} />
        <ul className={grid ? 'grid' : ''}>{shown.map(it => { const C = cfg.icons === 'emoji' ? EMO[it.dir ? 0 : Math.max(1, EXT.findIndex(r => r.test(it.name)))] : it.dir ? I.Folder : it.url ? I.Link : fileIcon(it.name), on = sel.includes(it.key), locked = locks.includes(it.id);
          const show = (x, y) => setCtx({ x, y, it }), stop = () => clearTimeout(press.current.timer);
          return <li key={it.key} className={(on ? 'on' : '') + (ctx?.it?.key === it.key ? ' held' : '')} title={it.name}
            onContextMenu={e => { e.preventDefault(); e.stopPropagation(); stop(); show(e.clientX, e.clientY); }}
            onTouchStart={e => { const p = e.touches[0]; press.current = { timer: setTimeout(() => { press.current.held = true; show(p.clientX, p.clientY); }, 550) }; }}
            onTouchMove={stop} onTouchEnd={e => { stop(); if (press.current.held) e.preventDefault(); }}>
            <input type="checkbox" aria-label={it.name} checked={on} onChange={() => setSel(on ? sel.filter(x => x !== it.key) : [...sel, it.key])} />
            <button className="name" onClick={() => open(it)}><i className="pic">{!locked && !it.dir && !it.url && it.size < 1e7 && KINDS.image[2].test(it.name) && acc(it.acc) ? <Thumb drv={acc(it.acc).drv} item={it} fallback={C} /> : <C className={it.dir ? 'folder' : ''} />}</i><span>{it.name}</span></button>
            <em className="badges">{locked && <I.Lock size={13} />}{(cfg.star || []).includes(it.id) && <I.Star size={13} />}{favs.includes(it.id) && <I.Pin size={13} />}{(cfg.shared || []).includes(it.id) && <I.Share2 size={13} />}</em>
            <small className="meta">{acc(it.acc)?.label.split('@')[0]}</small>
            <Btn icon={I.EllipsisVertical} label={T('Tùy chọn')} className="more" onClick={e => show(e.clientX, e.clientY)} />
          </li>; })}</ul>
        {!home && !shown.length && !busy && <p className="empty"><I.Inbox size={48} /><br />{accs.length ? t('empty') : t('add')}</p>}
      </>}
    </main>
    {menu && <div className="shade" onClick={() => setMenu(false)} />}
    {toast && <div className={'toast' + (toast.startsWith(t('fail')) || toast.startsWith('⚠') ? ' bad' : '')} role="status">{toast}</div>}
    {panel > 0 && <div className="panel"><div><b>{t('trans')}</b><span className="grow" /><Btn icon={panel === 2 ? I.Minus : I.ChevronUp} label="Minimize" onClick={() => setPanel(panel === 2 ? 1 : 2)} /><Btn icon={I.X} label="Close" onClick={() => setPanel(0)} /></div>
      {panel === 2 && <ul>{jobs.map(j => <li key={j.id} className={j.fail ? 'bad' : j.p === 1 ? 'ok' : 'run'}>{j.fail ? <I.CircleX size={20} /> : j.p === 1 ? <I.CircleCheck size={20} /> : j.down ? <I.CircleArrowDown size={20} /> : <I.CircleArrowUp size={20} />}<span className="name">{j.name}<progress value={j.p} /><small>{j.fail ? t('fail') : j.p === 1 ? '✓ ' + t('done') : j.note ? j.note : j.down ? '…' : `${Math.round(j.p * 100)}% · ${size(j.speed) || '0 B'}/s `}</small></span></li>)}</ul>}
    </div>}
    {modal && <div className="modal" onClick={() => setModal()}><div onClick={e => e.stopPropagation()}>
      <Btn icon={I.X} label={T('Đóng')} onClick={() => setModal()} />
      {modal.img ? <img src={modal.img} alt={T('Xem trước')} /> : <><img src={modal.qr} alt={T('Mã QR')} /><input readOnly value={modal.url} onFocus={e => e.target.select()} /><Btn icon={I.Copy} label={T('Sao chép')} className="primary" onClick={() => navigator.clipboard.writeText(modal.url)}>{T('Sao chép link')}</Btn></>}
    </div></div>}
    {doc && acc(doc.acc) && (() => { const View = doc.rich || doc.name.endsWith('.note') ? Editor : Viewer; return <View key={doc.key} item={doc} art={art} onStep={step} drv={acc(doc.acc).drv} ask={ask} onClose={() => setDoc()} onDownload={() => download([doc])}
      onSave={!ro && acc(doc.acc).cred.type === 'mega' ? file => { const to = acc(doc.acc).drv; setDoc(); act(async () => { const id = await to.upload(doc.parent, file, () => {});
        if (!doc.isNew && id !== doc.id) await to.remove(doc); /* ghi đè: bản cũ vào thùng rác */ }); } : undefined} />; })()}
    <input id="accimg" type="file" accept="image/*" hidden onChange={e => { if (e.target.files[0]) accImage(e.target.files[0]); e.target.value = ''; }} />
    {picking && <IconPick onClose={() => setPicking()} onPick={icon => { setCred(picking, { icon }); setPicking(); }} />}
    {ctx && <div className="ctxbg" onClick={() => setCtx()} onContextMenu={e => { e.preventDefault(); setCtx(); }}>
      <div className="ctx" style={{ left: Math.min(ctx.x, innerWidth - 230) }} ref={el => { if (el) el.style.top = Math.max(8, Math.min(ctx.y, innerHeight - el.offsetHeight - 8)) + 'px'; }}>
        {(ctx.list || (ctx.it ? [[I.FolderOpen, T('Mở'), () => open(ctx.it)], [I.Download, t('dl'), () => download([ctx.it])], [I.Share2, t('share'), () => share(ctx.it)], !ro && [I.Pencil, T('Đổi tên'), () => rename(ctx.it)], !ctx.it.dir && /\.(png|jpe?g|webp|gif|bmp|txt|md|log|csv|json|py|js|c|cpp|cs|ino)$/i.test(ctx.it.name) && [I.ClipboardCopy, T('Copy nhanh'), () => external(ctx.it)], [I.Send, T('Gửi bạn bè'), async () => { const it = ctx.it; if (await gate([it])) run(async () => setSend({ name: it.name, dir: !!it.dir, url: it.url || await acc(it.acc).drv.share(it) })); }], [I.Copy, T('Sao chép'), async () => await gate([ctx.it]) && setClip({ list: [ctx.it] })], !ro && [I.Scissors, T('Di chuyển'), async () => await gate([ctx.it]) && setClip({ list: [ctx.it], cut: true })], [I.Pin, T('Ghim'), () => flip('fav', ctx.it.id)], [I.Star, T('Yêu thích'), () => flip('star', ctx.it.id)], [I.Lock, T('Khóa / mở khóa'), () => lock(ctx.it)], [I.Info, T('Thông tin'), () => info(ctx.it)], !ro && [I.Trash2, T('Xóa'), () => remove([ctx.it])]]
          : [!ro && target && [I.FolderPlus, t('folder'), mkdir], !ro && target && [I.NotebookPen, T('Ghi chú'), note], !ro && target && [I.Upload, t('up'), () => document.getElementById('up')?.click()], !ro && clip && target && [I.ClipboardPaste, T('Dán'), paste], [I.RefreshCw, t('ref'), () => setTick(n => n + 1)]]))
          .filter(Boolean).map(([C, label, fn]) => <button key={label} onClick={() => { setCtx(); fn(); }}><C size={17} />{label}</button>)}
      </div></div>}
    {box && <Dialog key={box.title} {...box} t={t} />}
  </div>;
}
