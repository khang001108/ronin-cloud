'use client';
import { useEffect, useState } from 'react';

export default function Thumb({ drv, item, fallback: Icon }) {
  const [url, setUrl] = useState();
  useEffect(() => {
    let u, off = false;
    drv.blob(item).then(b => { if (!off) setUrl(u = URL.createObjectURL(b)); }).catch(() => {});
    return () => { off = true; if (u) URL.revokeObjectURL(u); };
  }, [item.id]);
  return url ? <img className="thumb" src={url} alt="" /> : <Icon />;
}
