'use client';
import { useEffect, useRef, useState } from 'react';

// Chỉ tải ảnh đang nhìn thấy, tối đa 2 ảnh cùng lúc để không nghẽn chia sẻ, phát nhạc
let running = 0; const waiting = [];
const next = () => { while (running < 2 && waiting.length) { running++; waiting.shift()().finally(() => { running--; next(); }); } };

export default function Thumb({ drv, item, fallback: Icon }) {
  const [url, setUrl] = useState(), box = useRef();
  useEffect(() => {
    let u, off = false;
    const job = () => (off ? Promise.resolve() : drv.blob(item).then(b => { if (!off) setUrl(u = URL.createObjectURL(b)); }).catch(() => {}));
    const see = new IntersectionObserver(([x]) => { if (x.isIntersecting) { see.disconnect(); waiting.push(job); next(); } });
    see.observe(box.current);
    return () => { off = true; see.disconnect(); if (u) URL.revokeObjectURL(u); };
  }, [item.id]);
  return url ? <img className="thumb" src={url} alt="" /> : <em ref={box} className="ficon"><Icon /></em>;
}
