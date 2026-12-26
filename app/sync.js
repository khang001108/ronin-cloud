'use client';
import { T } from '../lib/tx';
import { useEffect, useRef, useState } from 'react';
import { db } from '../lib/supa';
import { pack, unpack, syncKey } from '../lib/vault';

export const same = (a, b) => a.type === b.type && a.email === b.email && a.token === b.token;

export default function Sync({ prefs, applyPrefs, creds, ready, apply, ask, say }) {
  const [user, setUser] = useState(), [on, setOn] = useState(), [again, setAgain] = useState(0);
  const pulling = useRef(false), last = useRef();
  useEffect(() => {
    if (!db) return;
    const re = () => { last.current = undefined; setAgain(n => n + 1); };
    const again = () => { setOn(); re(); };
    addEventListener('ronin-sync', re); addEventListener('ronin-pull', again);
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s?.user));
    return () => { removeEventListener('ronin-sync', re); removeEventListener('ronin-pull', again); data.subscription.unsubscribe(); };
  }, []);

  const secret = async title => (await ask({ title, fields: [['p', 'Mật khẩu', 'password']] }))?.p;
  async function pull() {
    const uid = user.id;
    let key = localStorage.getItem('sync');
    if (!key || localStorage.getItem('syncUser') !== uid) {
      const p = await secret(T('Nhập mật khẩu đăng nhập để bật đồng bộ'));
      if (!p) return;
      let r = await db.auth.signInWithPassword({ email: user.email, password: 'ronin#' + p });
      if (r.error) r = await db.auth.signInWithPassword({ email: user.email, password: p });
      if (r.error) return say(r.error.message);
      key = await syncKey(p, uid);
    }
    const { data: row, error } = await db.from('vaults').select('data').maybeSingle();
    if (error) return say(error.message);
    let cloud = [];
    if (row) {
      try { cloud = await unpack(key, row.data); } catch {
        const p = await secret(T('Nhập mật khẩu đăng nhập mới, hoặc mật khẩu đã dùng khi Lưu liên kết kho'));
        if (!p) return;
        try { cloud = await unpack(p, row.data); }
        catch {
          try { key = await syncKey(p, uid); cloud = await unpack(key, row.data); }
          catch { return say(T('Sai mật khẩu, dữ liệu trên mây được giữ nguyên')); }
        }
      }
    }
    localStorage.setItem('sync', key); localStorage.setItem('syncUser', uid);
    // Cài đặt bảo mật đi theo tài khoản
    const saved = (await db.auth.getUser()).data.user?.user_metadata?.prefs;
    if (saved) try {
      const cloudPrefs = await unpack(key, saved), here = JSON.parse(prefs);
      if (localStorage.getItem('synced') !== uid) for (const k of ['locks', 'fav', 'star', 'shared']) cloudPrefs[k] = [...new Set([...(cloudPrefs[k] || []), ...here[k]])];
      applyPrefs({ ...cloudPrefs, pw: cloudPrefs.pw || here.pw });
    } catch { }
    // Lần đầu trên máy này: gộp kho đang có với kho trên mây. Sau đó: lấy theo mây.
    const local = JSON.parse(creds);
    const list = localStorage.getItem('synced') === uid && cloud.length ? cloud : [...cloud, ...local.filter(a => !cloud.some(c => same(a, c)))];
    localStorage.setItem('synced', uid);
    apply(list); setOn(uid);
    say(list.length ? `Đồng bộ: ${list.length} kho` : T('Trên mây chưa có kho nào. Hãy mở web trên máy đang có kho trước.'));
  }

  useEffect(() => {
    if (!user || !ready || on === user.id || pulling.current) return;
    pulling.current = true;
    pull().catch(e => say(e.message)).finally(() => { pulling.current = false; });
  }, [user?.id, ready, again]);
  useEffect(() => {
    if (!user || on !== user.id || !ready || last.current === creds) return;
    if (creds === '[]' && last.current === undefined) return;
    const key = localStorage.getItem('sync');
    if (!key) return;
    last.current = creds;
    pack(key, JSON.parse(creds)).then(data => db.from('vaults').upsert({ user_id: user.id, data }))
      .then(r => { if (r.error) { last.current = undefined; say(r.error.message); } });
  }, [on, creds, ready, again]);
  useEffect(() => {
    const key = localStorage.getItem('sync');
    if (!user || on !== user.id || !key) return;
    const id = setTimeout(() => pack(key, JSON.parse(prefs)).then(data => db.auth.updateUser({ data: { prefs: data } })), 1500);
    return () => clearTimeout(id);
  }, [on, prefs, again]);
  return null;
}
