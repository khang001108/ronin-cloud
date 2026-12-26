'use client';
import { T } from '../lib/tx';
import { useEffect, useState } from 'react';
export default function IconPick({ onPick, onClose }) {
  const [q, setQ] = useState('folder'), [list, setList] = useState([]);
  useEffect(() => {
    const id = setTimeout(() => fetch(`https://api.iconify.design/search?limit=120&query=${encodeURIComponent(q)}`).then(r => r.json()).then(d => setList(d.icons || [])).catch(() => setList([])), 300);
    return () => clearTimeout(id);
  }, [q]);
  return <div className="modal" onClick={onClose}><div className="pools" onClick={e => e.stopPropagation()}>
    <input autoFocus value={q} placeholder={T('Tìm icon (tiếng Anh)')} onChange={e => setQ(e.target.value)} />
    <div className="icons">{list.map(n => { const u = `https://api.iconify.design/${n.replace(':', '/')}.svg?color=%23888888`; return <button key={n} title={n} onClick={() => onPick(u.replace('?color=%23888888', ''))}><img src={u} alt={n} loading="lazy" /></button>; })}</div>
  </div></div>;
}
