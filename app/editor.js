'use client';
import { useEffect, useRef, useState } from 'react';
import { X, Save, Bold, Italic, Underline, Heading, List, ListChecks, IndentIncrease, IndentDecrease, ALargeSmall } from 'lucide-react';

const OK = /^(B|I|U|STRONG|EM|DIV|P|BR|SPAN|FONT|UL|OL|LI|H2|BLOCKQUOTE)$/;
function clean(html) {
  const d = new DOMParser().parseFromString(html, 'text/html');
  [...d.body.querySelectorAll('*')].forEach(el => {
    if (!OK.test(el.tagName)) return el.remove();
    [...el.attributes].forEach(a => { if (!/^(color|size)$/.test(a.name) && !(a.name === 'style' && !/url|expression/i.test(a.value))) el.removeAttribute(a.name); });
  });
  return d.body.innerHTML;
}

export default function Editor({ item, drv, onSave, onClose, ask }) {
  const [title, setTitle] = useState(item.name.replace(/\.note$/, '')), [dirty, setDirty] = useState(false), [size, setSize] = useState(3), body = useRef();
  useEffect(() => { if (!item.isNew) drv.blob(item).then(b => b.text()).then(h => { body.current.innerHTML = clean(h); }); }, []);
  const cmd = (c, v) => { body.current.focus(); document.execCommand(c, false, v); setDirty(true); };
  const close = async () => { if (!dirty || await ask({ title: 'Bỏ thay đổi?', danger: true })) onClose(); };
  const save = () => onSave(new File([clean(body.current.innerHTML)], (title.trim() || 'Ghi chú').replace(/[\\/]/g, '-') + '.note'));
  const tools = [[Bold, 'Đậm', 'bold'], [Italic, 'Nghiêng', 'italic'], [Underline, 'Gạch chân', 'underline'], [Heading, 'Tiêu đề', 'formatBlock', 'h2'], [ALargeSmall, 'Cỡ chữ', 'fontSize'], [List, 'Danh sách', 'insertUnorderedList'], [ListChecks, 'Ô việc', 'insertText', '☐ '], [IndentIncrease, 'Thụt vào', 'indent'], [IndentDecrease, 'Lùi ra', 'outdent']];
  return <div className="viewer">
    <div className="vbar"><span className="grow" />{onSave && <button title="Lưu" className="primary" onClick={save}><Save size={18} /></button>}<button title="Đóng" onClick={close}><X size={18} /></button></div>
    <input className="ntitle" placeholder="Tiêu đề" value={title} onChange={e => { setTitle(e.target.value); setDirty(true); }} />
    <div className="nbody" contentEditable suppressContentEditableWarning ref={body} data-ph="Nội dung" onInput={() => setDirty(true)} />
    <div className="bar line ntools">{tools.map(([C, label, c, v]) => <button key={label} title={label} onPointerDown={e => e.preventDefault()} onClick={() => { if (c === 'fontSize') { const n = size >= 6 ? 2 : size + 1; setSize(n); cmd(c, n); } else cmd(c, v); }}><C size={17} /></button>)}
      <input type="color" title="Màu chữ" onChange={e => cmd('foreColor', e.target.value)} /></div>
  </div>;
}
