export async function mega({ email, password, code }) {
  const { Storage } = await import('megajs');
  const s = await new Storage({ email, password, secondFactorCode: code || undefined }).ready;
  const map = new Map(), gone = new Set();
  const node = id => (id ? map.get(id) || s.files[id] : s.root);
  return {
    async list(dir) {
      return (node(dir).children || []).filter(n => !gone.has(n.nodeId)).map(n => {
        map.set(n.nodeId, n);
        return { id: n.nodeId, name: n.name || '?', dir: n.directory, size: n.size || 0, date: n.timestamp };
      });
    },
    async upload(dir, f, on) {
      const up = node(dir).upload({ name: f.name, size: f.size }, new Uint8Array(await f.arrayBuffer()));
      up.on('progress', p => on(p.bytesUploaded / p.bytesTotal));
      return (await up.complete)?.nodeId;
    },
    async mkdir(dir, name) { const n = await node(dir).mkdir(name); map.set(n.nodeId, n); return n.nodeId; },
    move: (it, dir) => node(it.id).moveTo(node(dir)),
    rename: (it, name) => node(it.id).rename(name),
    async remove(it, hard) { await node(it.id).delete(!!hard); gone.add(it.id); },
    async all() {
      const out = [], walk = (n, path) => (n.children || []).forEach(c => {
        if (gone.has(c.nodeId)) return;
        map.set(c.nodeId, c);
        out.push({ id: c.nodeId, name: c.name || '?', dir: c.directory, size: c.size || 0, path, date: c.timestamp, parent: n === s.root ? '' : n.nodeId, empty: c.directory && !c.children?.length });
        walk(c, path + c.name + '/');
      });
      walk(s.root, '/');
      return out;
    },
    trash: async () => (s.trash?.children || []).map(n => { map.set(n.nodeId, n); return { id: n.nodeId, name: n.name || '?', size: n.size || 0 }; }),
    async restore(it) { await node(it.id).moveTo(s.root); gone.delete(it.id); },
    async emptyTrash() { for (const c of [...(s.trash?.children || [])]) await c.delete(true); },
    blob: async it => new Blob([await node(it.id).downloadBuffer({})]),
    range: (it, start, end) => node(it.id).downloadBuffer({ start, end }),
    async share(it) {
      const n = node(it.id);
      try { return await n.link({}); }
      catch (e) { if (!n.directory) throw e; delete s.shareKeys[it.id]; return await n.link({}); } // khóa chia sẻ cũ bị hỏng thì tạo lại
    },
    async quota() { const q = await s.getAccountInfo(); return [q.spaceUsed, q.spaceTotal]; }
  };
}

export async function dropbox({ token }) {
  const auth = { Authorization: 'Bearer ' + token.trim() };
  async function api(path, body) {
    const r = await fetch('https://api.dropboxapi.com/2/' + path, {
      method: 'POST', headers: body ? { ...auth, 'Content-Type': 'application/json' } : auth, body: body && JSON.stringify(body)
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  }
  const arg = o => JSON.stringify(o).replace(/[\u007f-\uffff]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
  const d = {
    async list(dir) {
      let r = await api('files/list_folder', { path: dir || '' }), all = r.entries;
      while (r.has_more) { r = await api('files/list_folder/continue', { cursor: r.cursor }); all = all.concat(r.entries); }
      return all.map(e => ({ id: e.path_lower, path: e.path_display, name: e.name, dir: e['.tag'] === 'folder', size: e.size || 0, date: Date.parse(e.server_modified || 0) / 1000 }));
    },
    upload: (dir, f, on) => new Promise((ok, no) => {
      if (f.size > 150e6) return no(new Error('Dropbox: max 150 MB/file'));
      const x = new XMLHttpRequest();
      x.open('POST', 'https://content.dropboxapi.com/2/files/upload');
      x.setRequestHeader('Authorization', auth.Authorization);
      x.setRequestHeader('Dropbox-API-Arg', arg({ path: (dir || '') + '/' + f.name, autorename: true }));
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.upload.onprogress = e => on(e.loaded / e.total);
      x.onload = () => (x.status < 300 ? ok() : no(new Error(x.responseText)));
      x.onerror = () => no(new Error('Network error'));
      x.send(f);
    }),
    mkdir: (dir, name) => api('files/create_folder_v2', { path: (dir || '') + '/' + name }),
    rename: (it, name) => api('files/move_v2', { from_path: it.id, to_path: it.path.replace(/[^/]*$/, () => name) }),
    remove: it => api('files/delete_v2', { path: it.id }),
    async blob(it) {
      const r = await fetch('https://content.dropboxapi.com/2/files/download', { method: 'POST', headers: { ...auth, 'Dropbox-API-Arg': arg({ path: it.id }) } });
      if (!r.ok) throw new Error(await r.text());
      return r.blob();
    },
    async share(it) {
      try { return (await api('sharing/create_shared_link_with_settings', { path: it.id })).url; }
      catch (e) { const l = (await api('sharing/list_shared_links', { path: it.id, direct_only: true })).links[0]; if (l) return l.url; throw e; }
    },
    async quota() { const q = await api('users/get_space_usage'); return [q.used, q.allocation.allocated]; }
  };
  await d.quota();
  return d;
}

export async function links() {
  const load = () => JSON.parse(localStorage.getItem('links') || '[]');
  const save = a => localStorage.setItem('links', JSON.stringify(a));
  const add = o => save([...load(), { id: crypto.randomUUID(), date: Date.now() / 1000, size: 0, ...o }]);
  return {
    list: async dir => load().filter(i => i.parent === dir),
    mkdir: async (parent, name) => add({ parent, name, dir: true }),
    addLink: async (parent, name, url) => add({ parent, name, url }),
    rename: async (it, name) => save(load().map(i => (i.id === it.id ? { ...i, name } : i))),
    remove: async it => {
      const all = load(), gone = new Set([it.id]);
      for (let n = 0; n !== gone.size;) { n = gone.size; all.forEach(i => gone.has(i.parent) && gone.add(i.id)); }
      save(all.filter(i => !gone.has(i.id)));
    },
    share: async it => it.url
  };
}
