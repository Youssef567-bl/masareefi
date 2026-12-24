/* الدخول والمزامنة: الموبايل هو الأصل، والسيرفر بيتساوى معاه لما يبقى فيه نت */
(function (root) {
  'use strict';
  const LISTS = { entry: 'entries', client: 'clients', rec: 'recurring', cat: 'cats', goal: 'goals', loan: 'loans', move: 'moves', limit: 'limits' };

  // ترتيب ثابت للمفاتيح، لأن jsonb بيغير ترتيبها
  const canon = o => JSON.stringify(o, Object.keys(o).sort());
  function toMap(st) {
    const m = {};
    Object.keys(LISTS).forEach(k => st[LISTS[k]].forEach(o => { m[k + ':' + o.id] = canon(o); }));
    m['set:main'] = canon({ budget: st.budget || 0, opening: st.opening || 0 });
    return m;
  }
  const NOSET = canon({ budget: 0, opening: 0 });

  // صف من السيرفر => نص موحد، أو null لو ممسوح أو بايظ
  function rowValue(row, clean) {
    if (row.deleted) return null;
    if (row.kind === 'set') { const s = clean({ entries: [], budget: row.data.budget, opening: row.data.opening }); return canon({ budget: s.budget, opening: s.opening }); }
    const f = LISTS[row.kind]; if (!f) return null;
    const x = { entries: [] }; x[f] = [Object.assign({}, row.data, { id: row.id })];
    const o = clean(x)[f][0];
    return o ? canon(o) : null;
  }
  function put(st, key, val) {
    const i = key.indexOf(':'), kind = key.slice(0, i), id = key.slice(i + 1);
    if (kind === 'set') { if (val) Object.assign(st, JSON.parse(val)); return; }
    const a = st[LISTS[kind]], at = a.findIndex(o => o.id === id);
    if (!val) { if (at >= 0) a.splice(at, 1); } else if (at >= 0) a[at] = JSON.parse(val); else a.push(JSON.parse(val));
  }
  // يدمج صفوف السيرفر. shadow = آخر نسخة اتفقنا عليها مع السيرفر
  function merge(st, shadow, rows, clean) {
    const cur = toMap(st); let changed = false;
    rows.forEach(r => {
      if (r.kind !== 'set' && !LISTS[r.kind]) return;
      const key = r.kind + ':' + r.id, val = rowValue(r, clean), base = shadow[key], loc = cur[key];
      let takeRemote = loc === base || base === undefined;
      // جديد هنا وممسوح هناك: نحتفظ بالجديد، إلا المصروف الثابت المتكرر
      if (base === undefined && loc !== undefined && val === null) takeRemote = /^entry:r-/.test(key);
      if (takeRemote && loc !== (val === null ? undefined : val)) { put(st, key, val); changed = true; if (val === null) delete cur[key]; else cur[key] = val; }
      if (val === null) delete shadow[key]; else shadow[key] = val;
    });
    return changed;
  }
  function diff(st, shadow) {
    const cur = toMap(st), out = [];
    const row = (key, val) => { const i = key.indexOf(':'); return { kind: key.slice(0, i), id: key.slice(i + 1), data: val ? JSON.parse(val) : {}, deleted: !val }; };
    Object.keys(cur).forEach(k => {
      if (cur[k] === shadow[k] || (k === 'set:main' && shadow[k] === undefined && cur[k] === NOSET)) return;
      out.push(row(k, cur[k]));
    });
    Object.keys(shadow).forEach(k => { if (cur[k] === undefined) out.push(row(k, null)); });
    return out;
  }
  function settle(shadow, rows) {
    rows.forEach(r => { const k = r.kind + ':' + r.id; if (r.deleted) delete shadow[k]; else shadow[k] = canon(r.data); });
  }

  /* ---------- الاتصال ---------- */
  function Client(cfg, store) {
    const SK = 'masareefi-session';
    let refreshing = null;
    const read = () => { try { return JSON.parse(store.getItem(SK)); } catch (e) { return null; } };
    const write = s => { if (s) store.setItem(SK, JSON.stringify(s)); else store.removeItem(SK); };
    async function http(path, method, body, token, headers) {
      const h = Object.assign({ apikey: cfg.key, 'Content-Type': 'application/json' }, headers);
      if (token) h.Authorization = 'Bearer ' + token;
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
      let r, text;
      try { r = await fetch(cfg.url + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, signal: ctl.signal, cache: 'no-store' }); text = await r.text(); }
      catch (e) { throw Object.assign(new Error('offline'), { code: 'offline' }); } finally { clearTimeout(t); }
      let j = null; try { j = text ? JSON.parse(text) : null; } catch (e) { /* مش JSON */ }
      if (!r.ok) throw Object.assign(new Error((j && (j.msg || j.message)) || 'http ' + r.status), { status: r.status, code: (j && (j.error_code || j.code)) || '' });
      return j;
    }
    function keep(j) {
      const s = { access: j.access_token, refresh: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user.id, email: j.user.email };
      write(s); return s;
    }
    async function token() {
      const s = read(); if (!s || s.dead) throw Object.assign(new Error('signed out'), { code: 'signed_out' });
      if (s.exp - Date.now() > 60000) return s.access;
      if (!refreshing) refreshing = (async () => {
        try {
          const j = await http('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: s.refresh });
          const now = read();
          if (!now || now.uid !== s.uid) throw Object.assign(new Error('signed out'), { code: 'signed_out' });
          return keep(j).access;
        } catch (e) {
          const now = read();
          if (now && now.refresh !== s.refresh && now.uid === s.uid) return now.access; // تاب تاني جدده
          if (now && now.uid === s.uid && (e.status === 400 || e.status === 401 || e.status === 403)) { now.dead = true; write(now); throw Object.assign(new Error('expired'), { code: 'signed_out' }); }
          throw e;
        }
      })().finally(() => { refreshing = null; });
      return refreshing;
    }
    return {
      session: read,
      async signIn(email, password) { return keep(await http('/auth/v1/token?grant_type=password', 'POST', { email, password })); },
      async signUp(email, password) {
        const j = await http('/auth/v1/signup', 'POST', { email, password });
        if (!j || !j.access_token) throw Object.assign(new Error('confirm'), { code: 'confirm' });
        return keep(j);
      },
      async setPassword(password) { return http('/auth/v1/user', 'PUT', { password }, await token()); },
      async signOut() {
        const s = read(); write(null);
        if (s && !s.dead) { try { await http('/auth/v1/logout?scope=local', 'POST', null, s.access); } catch (e) { /* الخروج من الموبايل كفاية */ } }
      },
      async pull(since) {
        const all = [], size = 1000;
        for (let off = 0; ; off += size) {
          const q = '/rest/v1/items?select=kind,id,data,deleted,updated_at&order=updated_at,kind,id&limit=' + size + '&offset=' + off + (since ? '&updated_at=gte.' + encodeURIComponent(since) : '');
          const rows = await http(q, 'GET', null, await token());
          all.push(...rows);
          if (rows.length < size) return all;
        }
      },
      async push(rows, uid) {
        await http('/rest/v1/items?on_conflict=user_id,kind,id', 'POST', rows.map(r => Object.assign({ user_id: uid }, r)), await token(), { Prefer: 'resolution=merge-duplicates,return=minimal' });
      }
    };
  }

  root.Sync = { canon, toMap, merge, diff, settle, Client };
})(typeof module !== 'undefined' ? module.exports : window);
