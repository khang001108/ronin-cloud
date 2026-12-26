'use client';
import Paint from './paint';
import Player from './audio';
import { T } from '../lib/tx';
import { useEffect, useState } from 'react';
import { Palette, RotateCw, FlipHorizontal2, Contrast, Sun, X, Download, Pencil, Save, Loader2, ExternalLink } from 'lucide-react';

const MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', svg: 'image/svg+xml', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', mkv: 'video/x-matroska', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', flac: 'audio/flac', pdf: 'application/pdf' };
const CODE = /^(txt|md|log|csv|json|xml|html?|css|jsx?|tsx?|py|c|h|cpp|hpp|cs|java|ino|lua|php|sql|sh|bat|ps1|ini|cfg|yml|yaml|toml|go|rs|kt|swift|rb|vb|asm|gcode|nc|st|jad|mf|env)$/;
const esc = s => String(s).replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
const page = body => `<meta charset="utf-8"><style>body{font:14px system-ui,sans-serif;background:#fff;color:#111;padding:12px}table{border-collapse:collapse;margin-bottom:20px}td{border:1px solid #ccc;padding:3px 8px;white-space:pre}img{max-width:100%}section{border:1px solid #ccc;border-radius:8px;padding:12px;margin-bottom:12px}</style>${body}`;

async function read(blob, ext) {
  if (MIME[ext]) return { kind: MIME[ext].split('/')[0], url: URL.createObjectURL(new Blob([blob], { type: MIME[ext] })) };
  if (ext === 'docx') { const m = (await import('mammoth')).default; return { kind: 'doc', html: page((await m.convertToHtml({ arrayBuffer: await blob.arrayBuffer() })).value) }; }
  if (ext === 'xlsx') return { kind: 'doc', html: page(await (await import('../lib/xlsx')).default(blob, esc)) };
  if (ext === 'pptx') {
    const zip = await (await import('jszip')).default.loadAsync(blob);
    const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => a.match(/\d+/)[0] - b.match(/\d+/)[0]);
    let out = '';
    for (const [i, n] of names.entries()) {
      const xml = new DOMParser().parseFromString(await zip.file(n).async('string'), 'application/xml');
      out += `<section><b>${i + 1}</b>${[...xml.getElementsByTagName('a:p')].map(p => `<p>${esc(p.textContent)}</p>`).join('')}</section>`;
    }
    return { kind: 'doc', html: page(out) };
  }
  if (ext === 'zip' || ext === 'jar') {
    const zip = await (await import('jszip')).default.loadAsync(blob);
    return { kind: 'doc', html: page(Object.keys(zip.files).map(esc).join('<br>')) };
  }
  if (CODE.test(ext) && blob.size < 2e6) {
    const text = await blob.text(), hl = (await import('highlight.js/lib/common')).default;
    const lang = { ino: 'cpp', h: 'cpp', hpp: 'cpp', htm: 'xml', html: 'xml' }[ext] || ext;
    return { kind: 'code', text, html: hl.getLanguage(lang) && text.length < 3e5 ? hl.highlight(text, { language: lang }).value : esc(text) };
  }
  return { kind: 'none' };
}

export default function Viewer({ item, drv, art, onStep, onSave, onClose, onDownload, ask }) {
  const [paint, setPaint] = useState(false);
  const [data, setData] = useState(item.isNew ? { kind: 'code', text: null } : undefined), [edit, setEdit] = useState(item.isNew ? '' : undefined), [pic, setPic] = useState(), [error, setError] = useState('');
  const ext = item.name.split('.').pop().toLowerCase();
  useEffect(() => {
    if (item.isNew) return;
    let url, off = false;
    const media = /^(video|audio)\//.test(MIME[ext] || '') && drv.range && item.size && navigator.serviceWorker?.controller;
    if (media) {
      const path = `/stream/${encodeURIComponent(item.id)}`;
      const serve = e => { if (e.data?.stream === path) drv.range(item, e.data.start, e.data.end).then(b => e.ports[0].postMessage(new Uint8Array(b))).catch(() => e.ports[0].postMessage(null)); };
      navigator.serviceWorker.addEventListener('message', serve); navigator.serviceWorker.startMessages();
      setData({ kind: MIME[ext].split('/')[0], url: `${path}?size=${item.size}&type=${encodeURIComponent(MIME[ext])}` });
      return () => navigator.serviceWorker.removeEventListener('message', serve);
    }
    drv.blob(item).then(b => read(b, ext)).then(d => { url = d.url; if (off) url && URL.revokeObjectURL(url); else setData(d); }).catch(e => setError(e.message));
    return () => { off = true; if (url) URL.revokeObjectURL(url); };
  }, []);
  const change = async (turn, flip, filter) => {
    const img = new Image(); img.src = data.url; await img.decode();
    const c = document.createElement('canvas'), w = img.naturalWidth, h = img.naturalHeight;
    c.width = turn ? h : w; c.height = turn ? w : h;
    const g = c.getContext('2d');
    g.filter = filter || 'none'; g.translate(c.width / 2, c.height / 2);
    if (turn) g.rotate(Math.PI / 2);
    if (flip) g.scale(-1, 1);
    g.drawImage(img, -w / 2, -h / 2);
    c.toBlob(b => { setPic(b); setData({ kind: 'image', url: URL.createObjectURL(b) }); }, MIME[ext], 0.92);
  };
  const dirty = edit !== undefined && edit !== data?.text;
  const close = async () => { if ((!dirty && !pic) || await ask({ title: `${item.name}: bỏ thay đổi?`, danger: true })) onClose(); };
  return <div className="viewer">
    <div className="vbar"><b>{item.name}</b>
      {data?.kind === 'code' && onSave && (edit === undefined ? <button title={T('Sửa')} onClick={() => setEdit(data.text)}><Pencil size={17} /></button> : <button title={T('Lưu')} className="primary" disabled={!dirty} onClick={() => onSave(new File([edit], item.name))}><Save size={17} /></button>)}
      {data?.kind === 'image' && /^(jpe?g|png|webp)$/.test(ext) && <>
        <button title={T('Vẽ')} onClick={() => setPaint(!paint)}><Palette size={17} /></button>
        {[[RotateCw, 'Xoay', [1]], [FlipHorizontal2, T('Lật'), [0, 1]], [Contrast, T('Đen trắng'), [0, 0, 'grayscale(1)']], [Sun, T('Sáng hơn'), [0, 0, 'brightness(1.15)']]].map(([C, label, args]) => <button key={label} title={label} onClick={() => change(...args)}><C size={17} /></button>)}
        {pic && onSave && <button title={T('Lưu')} className="primary" onClick={() => onSave(new File([pic], item.name))}><Save size={17} /></button>}</>}
      {data?.url && <a className="btn" title={T('Mở tab mới')} href={data.url} target="_blank" rel="noreferrer" hidden={ext === 'svg'}><ExternalLink size={17} /></a>}
      <button title={T('Tải xuống')} hidden={item.isNew} onClick={onDownload}><Download size={17} /></button>
      <button title={T('Đóng')} onClick={close}><X size={17} /></button>
    </div>
    <div className="vbody">
      {error ? <p>{error}</p> : !data ? <Loader2 className="spin" size={40} />
        : paint ? <Paint url={data.url} type={MIME[ext]} onDone={b => { setPic(b); setData({ kind: 'image', url: URL.createObjectURL(b) }); setPaint(false); }} />
        : data.kind === 'image' ? <img src={data.url} alt={item.name} />
        : data.kind === 'video' ? <video src={data.url} controls autoPlay />
        : data.kind === 'audio' ? <Player url={data.url} name={item.name} art={art} onStep={onStep} />
        : data.kind === 'application' ? <iframe src={data.url} title={item.name} />
        : data.kind === 'doc' ? <iframe sandbox="" srcDoc={data.html} title={item.name} />
        : data.kind === 'code' ? (edit === undefined ? <pre><code className="hljs" dangerouslySetInnerHTML={{ __html: data.html }} /></pre> : <textarea value={edit} spellCheck={false} onChange={e => setEdit(e.target.value)} />)
        : <p>{T('Chưa xem được định dạng này, hãy tải xuống.')}</p>}
    </div>
  </div>;
}
