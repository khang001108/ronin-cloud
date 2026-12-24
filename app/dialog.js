'use client';
import { useState } from 'react';
import { Check, X } from 'lucide-react';

export default function Dialog({ title, value, fields, choices, danger, done, t }) {
  const [data, setData] = useState({ v: value });
  return <div className="modal" onClick={() => done()}>
    <form onClick={e => e.stopPropagation()} onKeyDown={e => e.key === 'Escape' && done()}
      onSubmit={e => { e.preventDefault(); done(fields ? data : value !== undefined ? data.v.trim() : true); }}>
      <b>{title}</b>
      {value !== undefined && <input autoFocus required value={data.v} onFocus={e => e.target.select()} onChange={e => setData({ v: e.target.value })} />}
      {fields?.map(([k, label, type], i) => <input key={k} autoFocus={!i} type={type} placeholder={label} required={k !== 'code'} onChange={e => setData(d => ({ ...d, [k]: e.target.value }))} />)}
      {choices && Object.entries(choices).map(([k, v]) => <button type="button" key={k} onClick={() => done(k)}>{v}</button>)}
      <div className="row">
        <button type="button" onClick={() => done()}><X size={16} />{t('cancel')}</button>
        {!choices && <button className="primary" autoFocus={danger}><Check size={16} />{t('ok')}</button>}
      </div>
    </form>
  </div>;
}
