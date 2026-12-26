'use client';
import { useEffect, useState } from 'react';
import { Music } from 'lucide-react';

// Lấy ảnh bìa (thẻ APIC trong ID3v2) nếu file nhạc có
async function cover(url) {
  const b = new Uint8Array(await (await fetch(url, { headers: { Range: 'bytes=0-1048575' } })).arrayBuffer());
  if (String.fromCharCode(...b.slice(0, 3)) !== 'ID3') return;
  const num = (i, safe) => safe ? (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3] : (b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3];
  const end = num(6, true) + 10;
  for (let i = 10; i + 10 < end;) {
    const size = num(i + 4, b[3] === 4);
    if (size <= 0) return;
    if (String.fromCharCode(...b.slice(i, i + 4)) === 'APIC') {
      const data = b.subarray(i + 10, i + 10 + size);
      for (let k = 12; k < Math.min(data.length, 600); k++)
        if ((data[k] === 0xff && data[k + 1] === 0xd8) || (data[k] === 0x89 && data[k + 1] === 0x50)) return URL.createObjectURL(new Blob([data.slice(k)]));
      return;
    }
    i += 10 + size;
  }
}
export default function Player({ url, name }) {
  const [art, setArt] = useState(), [playing, setPlaying] = useState(false);
  useEffect(() => { let u; cover(url).then(x => setArt(u = x)).catch(() => {}); return () => u && URL.revokeObjectURL(u); }, [url]);
  return <div className="player" style={art ? { backgroundImage: `linear-gradient(#000a,#000d),url(${art})` } : undefined}>
    <div className={'disc' + (playing ? ' on' : '')}>{art ? <img src={art} alt="" /> : <Music size={72} />}</div>
    <b>{name}</b>
    <audio src={url} controls autoPlay onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
  </div>;
}
