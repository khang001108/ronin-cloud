'use client';
import { useEffect, useRef, useState } from 'react';
import { Music, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat } from 'lucide-react';

// Ảnh bìa nằm trong thẻ APIC của file MP3
async function cover(url) {
  const b = new Uint8Array(await (await fetch(url, { headers: { Range: 'bytes=0-1048575' } })).arrayBuffer());
  for (let i = 0; i + 4 < Math.min(b.length, 2e5); i++) {
    if (String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]) !== 'APIC') continue;
    for (let k = i + 10; k < i + 600; k++)
      if ((b[k] === 0xff && b[k + 1] === 0xd8 && b[k + 2] === 0xff) || (b[k] === 0x89 && b[k + 1] === 0x50)) {
        const len = (b[i + 4] << 24) | (b[i + 5] << 16) | (b[i + 6] << 8) | b[i + 7];
        return URL.createObjectURL(new Blob([b.slice(k, i + 10 + len)]));
      }
  }
}
const time = s => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00');

export default function Player({ url, name, art: folderArt, onStep }) {
  const audio = useRef(), [art, setArt] = useState(), [on, setOn] = useState(false), [at, setAt] = useState(0), [len, setLen] = useState(0);
  const [mix, setMix] = useState(false), [loop, setLoop] = useState(false);
  useEffect(() => { setMix(!!localStorage.getItem('mix')); setLoop(!!localStorage.getItem('loop')); }, []);
  useEffect(() => { cover(url).then(setArt).catch(() => {}); }, [url]);
  const toggle = (k, v, set) => { v ? localStorage.removeItem(k) : localStorage.setItem(k, '1'); set(!v); };
  const pic = art || folderArt, hue = [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 360;
  return <div className="player">
    <div className="bg" style={pic ? { backgroundImage: `url(${pic})` } : { background: `radial-gradient(circle at 70% 15%,hsl(${hue} 55% 38%),#0c0c0c 70%)` }} />
    <div className={'disc' + (on ? ' on' : '')}>{pic ? <img src={pic} alt="" /> : <Music size={88} />}</div>
    <b>{name.replace(/\.\w+$/, '')}</b>
    <audio ref={audio} src={url} autoPlay loop={loop} onPlay={() => setOn(true)} onPause={() => setOn(false)} onTimeUpdate={e => setAt(e.target.currentTime)} onLoadedMetadata={e => setLen(e.target.duration)} onEnded={() => onStep?.(1, mix)} />
    <div className="seek"><input type="range" aria-label="seek" min="0" max={len || 1} step="1" value={at} onChange={e => { audio.current.currentTime = +e.target.value; }} /><small>{time(at)}</small><small>{time(len)}</small></div>
    <div className="keys">
      <button className={mix ? 'lit' : ''} onClick={() => toggle('mix', mix, setMix)}><Shuffle /></button>
      <button onClick={() => onStep?.(-1, mix)}><SkipBack fill="currentColor" /></button>
      <button className="main" onClick={() => (on ? audio.current.pause() : audio.current.play())}>{on ? <Pause size={32} /> : <Play size={32} />}</button>
      <button onClick={() => onStep?.(1, mix)}><SkipForward fill="currentColor" /></button>
      <button className={loop ? 'lit' : ''} onClick={() => toggle('loop', loop, setLoop)}><Repeat /></button>
    </div>
  </div>;
}
