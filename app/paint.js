'use client';
import { useEffect, useRef, useState } from 'react';
import { Brush, Frame, Type, Undo2, Check } from 'lucide-react';
import { T } from '../lib/tx';

export default function Paint({ url, type, onDone }) {
  const cv = useRef(), steps = useRef([]), drawing = useRef(false);
  const [mode, setMode] = useState('brush'), [color, setColor] = useState('#ff3b30'), [width, setWidth] = useState(2), [text, setText] = useState('');
  useEffect(() => { const img = new Image(); img.onload = () => { const c = cv.current; c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); }; img.src = url; }, [url]);
  const g = () => cv.current.getContext('2d');
  const at = e => { const r = cv.current.getBoundingClientRect(); return [(e.clientX - r.left) * cv.current.width / r.width, (e.clientY - r.top) * cv.current.height / r.height]; };
  const snap = () => { steps.current = [...steps.current.slice(-7), g().getImageData(0, 0, cv.current.width, cv.current.height)]; };
  const unit = () => Math.max(2, cv.current.width / 200) * width;
  const down = e => {
    if (mode === 'frame') return;
    const [x, y] = at(e), c = g(); snap();
    if (mode === 'text') { c.fillStyle = color; c.font = `bold ${unit() * 6}px sans-serif`; return c.fillText(text, x, y); }
    drawing.current = true; e.target.setPointerCapture(e.pointerId);
    c.strokeStyle = color; c.lineWidth = unit(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y); c.stroke();
  };
  const move = e => { if (!drawing.current) return; g().lineTo(...at(e)); g().stroke(); };
  const frame = () => { snap(); const w = unit() * 3, c = g(); c.strokeStyle = color; c.lineWidth = w; c.strokeRect(w / 2, w / 2, cv.current.width - w, cv.current.height - w); };
  return <div className="paint">
    <canvas ref={cv} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drawing.current = false; }} />
    <div className="ntools">
      {[['brush', Brush], ['frame', Frame], ['text', Type]].map(([k, C]) => <button key={k} className={mode === k ? 'primary' : ''} onClick={() => { setMode(k); if (k === 'frame') frame(); }}><C size={18} /></button>)}
      <input type="color" value={color} onChange={e => setColor(e.target.value)} />
      <input type="range" min="1" max="6" value={width} onChange={e => setWidth(+e.target.value)} />
      {mode === 'text' && <input value={text} placeholder={T('Nhập chữ rồi chạm vào ảnh')} onChange={e => setText(e.target.value)} />}
      <button onClick={() => { const s = steps.current.pop(); if (s) g().putImageData(s, 0, 0); }}><Undo2 size={18} /></button>
      <button className="primary" onClick={() => cv.current.toBlob(onDone, type, 0.92)}><Check size={18} /></button>
    </div>
  </div>;
}
