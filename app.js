(function () {
  'use strict';
  const L = window.Logic, catIcon = window.catIcon, S = window.Sync, GUEST = 'masareefi-v1';
  const cfg = window.MASAREEFI || {}, cloud = cfg.url ? S.Client(cfg, localStorage) : null;
  const me = () => cloud && cloud.session();
  const keyFor = s => s ? GUEST + ':' + s.uid : GUEST;
  let KEY = keyFor(me());
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => '<bdi class="n">' + (n < 0 ? '−' : '') + L.fmt(Math.abs(n)) + '</bdi>';
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => L.iso(new Date());
  const I = {
    home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M5 20v-7M12 20V5M19 20v-10"/></svg>',
    ask: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H11l-4 4v-4H4z"/></svg>',
    people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.800 3 5.500"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/></svg>',
    right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>'
  };

  /* ---------- الداتا ---------- */
  let st = load(), saveOk = true;
  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { return L.blank(); }
    if (!raw) return L.blank();
    try { const s = L.clean(JSON.parse(raw)); if (s) return s; } catch (e) { /* تحت */ }
    try { localStorage.setItem(KEY + '-broken-' + Date.now(), raw); } catch (e) { /* مفيش مساحة */ }
    return L.blank();
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st)); saveOk = true; later(); }
    catch (e) { saveOk = false; toast('الحفظ فشل. اعمل نسخة احتياطية من الإعدادات دلوقتي.'); }
    return saveOk;
  }

  /* ---------- المزامنة ---------- */
  const skipped = () => localStorage.getItem('masareefi-skip') === '1';
  const gate = () => cloud && !me() && !skipped();
  const metaKey = () => KEY + ':sync';
  function meta() { try { return JSON.parse(localStorage.getItem(metaKey())) || { shadow: {}, since: '' }; } catch (e) { return { shadow: {}, since: '' }; } }
  let syncing = null, again = false, timer = null, state = '';
  function later() { if (cloud && me()) { clearTimeout(timer); timer = setTimeout(sync, 1200); } }
  function sync() {
    if (!cloud || !me() || me().dead) return Promise.resolve(false);
    if (syncing) { again = true; return syncing; }
    syncing = run().finally(() => { syncing = null; if (again) { again = false; later(); } });
    return syncing;
  }
  async function run() {
    const key = KEY, uid = me().uid, m = meta();
    const same = () => KEY === key && me() && me().uid === uid;
    try {
      const rows = await cloud.pull(m.since);
      if (!same()) return false;
      const changed = S.merge(st, m.shadow, rows, L.clean);
      // دقيقة لورا احتياطي، عشان كتابة كانت لسه بتتسجل من جهاز تاني
      if (rows.length) m.since = new Date(Date.parse(rows[rows.length - 1].updated_at) - 60000).toISOString();
      L.applyRecurring(st, today());
      localStorage.setItem(key, JSON.stringify(st)); localStorage.setItem(metaKey(), JSON.stringify(m));
      if (changed && !sh && ui.tab !== 'ask') render();
      const out = S.diff(st, m.shadow);
      for (let i = 0; i < out.length; i += 400) {
        const part = out.slice(i, i + 400);
        await cloud.push(part, uid);
        if (!same()) return false;
        S.settle(m.shadow, part); localStorage.setItem(metaKey(), JSON.stringify(m));
      }
      setState('ok'); return true;
    } catch (e) { if (same()) setState(e.code === 'signed_out' ? 'dead' : e.code === 'offline' ? 'offline' : 'error'); return false; }
  }
  const pending = () => S.diff(st, meta().shadow).length;
  function setState(s) {
    const was = state; state = s;
    if ($('#syncline')) $('#syncline').textContent = syncText();
    if ((s === 'dead') !== (was === 'dead') && !sh) render();
  }
  function syncText() {
    const n = pending();
    if (state === 'dead' || (me() && me().dead)) return 'محتاج تسجل دخولك تاني';
    if (!n && state === 'ok') return 'كل حاجة محفوظة على حسابك';
    if (state === 'offline') return 'مفيش اتصال. ' + (n ? n + ' حاجة مستنية تترفع' : 'هيتحدث لوحده');
    if (state === 'error') return 'السيرفر مش بيرد. الداتا محفوظة على الموبايل';
    return 'بيحدّث…';
  }
  const ERR = { invalid_credentials: 'الإيميل أو الباسورد غلط.', user_already_exists: 'الإيميل ده له حساب. ادخل بيه من «دخول».', email_exists: 'الإيميل ده له حساب. ادخل بيه من «دخول».', weak_password: 'الباسورد ضعيف. خليه 8 حروف على الأقل.', same_password: 'ده نفس الباسورد القديم.', validation_failed: 'اكتب إيميل صحيح.', email_address_invalid: 'اكتب إيميل صحيح.', over_request_rate_limit: 'محاولات كتير. استنى دقيقة وجرّب تاني.', signup_disabled: 'عمل حسابات جديدة مقفول دلوقتي.', confirm: 'لازم الإيميل يتأكد الأول.', offline: 'مفيش اتصال. اتأكد من النت وجرّب تاني.', signed_out: 'سجّل دخولك تاني الأول.' };
  const errText = e => ERR[e.code] || 'حصلت مشكلة من السيرفر. جرّب تاني بعد شوية.';

  function vGate() {
    const up = ui.gate === 'up', s = me();
    return `<div class="gate"><img src="icon-192.png" alt=""><h1>مصاريفي</h1><p class="soft">حساباتك على إيميلك، تلاقيها على أي موبايل.</p>
      ${isIos() && !standalone() ? '<p class="card pad" style="margin-top:14px">ثبّته الأول: زرار المشاركة في Safari، وبعدها «إضافة إلى الشاشة الرئيسية»، وسجّل دخولك من الأيقونة.</p>' : ''}
      <div class="seg"><button data-act="gate" data-v="in" aria-pressed="${!up}">دخول</button><button data-act="gate" data-v="up" aria-pressed="${up}">حساب جديد</button></div>
      <form data-form="auth" novalidate><label for="em">الإيميل</label><input id="em" type="email" dir="ltr" autocomplete="username" autocapitalize="none" value="${esc((s && s.email) || ui.email || '')}">
      <label for="pw">الباسورد</label><input id="pw" type="password" dir="ltr" autocomplete="${up ? 'new-password' : 'current-password'}">
      ${up ? '<p class="hint">8 حروف على الأقل. احفظه كويس، لأن استرجاعه بالإيميل مش متاح.</p>' : ''}
      <p class="err" role="alert" id="err"></p><button class="btn wide" id="go">${up ? 'اعمل حساب' : 'ادخل'}</button></form>
      <button class="link" data-act="skip">${s ? 'رجوع' : 'كمّل من غير حساب'}</button></div>`;
  }
  async function auth() {
    const email = $('#em').value.trim().toLowerCase(), pw = $('#pw').value, up = ui.gate === 'up', err = t => { if ($('#err')) $('#err').textContent = t; };
    if (!/^\S+@\S+\.\S+$/.test(email)) return err('اكتب إيميل صحيح.');
    if (up ? pw.length < 8 : !pw) return err(up ? 'الباسورد لازم يكون 8 حروف على الأقل.' : 'اكتب الباسورد.');
    err(''); $('#go').disabled = true;
    try { await (up ? cloud.signUp(email, pw) : cloud.signIn(email, pw)); }
    catch (e) { ui.email = email; if ($('#go')) $('#go').disabled = false; return err(errText(e)); }
    enter();
  }
  // بعد الدخول: افتح داتا اليوزر ده بس، واسأل عن اللي كان متسجل من غير حساب
  function enter() {
    localStorage.removeItem('masareefi-skip');
    KEY = GUEST; const guest = load();
    KEY = keyFor(me()); st = load(); state = ''; ui.relog = false; ui.chat = []; ui.tab = 'home'; ui.cat = null;
    const n = guest.entries.length + guest.clients.length + guest.recurring.length + guest.cats.length + guest.goals.length + guest.loans.length + guest.limits.length + (guest.budget || guest.opening ? 1 : 0);
    if (n && confirm('فيه ' + guest.entries.length + ' عملية متسجلة على الموبايل ده من غير حساب. تضيفها لحساب ' + me().email + '؟')) {
      ['entries', 'clients', 'recurring', 'cats', 'goals', 'loans', 'moves', 'limits'].forEach(k => guest[k].forEach(o => { if (!st[k].some(x => x.id === o.id)) st[k].push(o); }));
      if (!st.budget) st.budget = guest.budget; if (!st.opening) st.opening = guest.opening;
      // النسخة القديمة بتتشال بس بعد ما الجديدة تتحفظ
      if (save()) localStorage.removeItem(GUEST);
    }
    save(); render(); window.scrollTo(0, 0); sync();
  }
  async function signOut() {
    const ok = await sync(), n = pending(), clear = ok && !n;
    if (!confirm(clear ? 'تخرج من الحساب؟ حساباتك محفوظة وهتلاقيها لما تدخل تاني.' : 'فيه حاجات لسه متحفظتش على السيرفر. لو خرجت هتفضل على الموبايل ده لحد ما تدخل بنفس الإيميل. تخرج؟')) return;
    clearTimeout(timer);
    if (clear) { localStorage.removeItem(metaKey()); localStorage.removeItem(KEY); }
    await cloud.signOut();
    KEY = GUEST; st = load(); state = ''; ui.chat = []; ui.tab = 'home'; ui.gate = 'in'; ui.email = ''; close();
  }

  const ui = { gate: 'in', relog: false, tab: 'home', kind: 'day', off: 0, cat: null, month: 0, chat: [] };
  let sh = null; // الشاشة المفتوحة فوق

  /* ---------- الشاشات ---------- */
  function render() {
    const t = today();
    $('#tabs').hidden = gate() || ui.relog;
    if (gate() || ui.relog) { $('#view').innerHTML = vGate(); return; }
    $('#view').innerHTML = { home: vHome, stats: vStats, ask: vAsk, clients: vTrack }[ui.tab](t);
    const tab = (id, ic, n) => `<button data-act="tab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic}${n}</button>`;
    $('#tabs').innerHTML = '<div>' + tab('home', I.home, 'الرئيسية') + tab('stats', I.chart, 'المقارنة') +
      `<button class="plus" data-act="add" data-v="out" aria-label="سجّل مصروف"><span>${I.plus}</span></button>` +
      tab('ask', I.ask, 'اسأل') + tab('clients', I.people, 'المتابعة') + '</div>';
  }
  const head = (t, btn) => `<header><h1>${t}</h1>${btn || ''}</header>`;
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const isIos = () => /iPhone|iPad/.test(navigator.userAgent);

  function vHome(t) {
    const r = L.range(ui.kind, ui.off, t), es = L.inRange(st.entries, r), o = L.outs(es), cats = L.byCat(o);
    if (ui.cat && !cats.some(c => c.id === ui.cat)) ui.cat = null;
    const total = L.sum(o), inc = L.sum(L.ins(es)), b = L.budgetInfo(st, t), max = cats.length ? cats[0].total : 1;
    let h = head('مصاريفي', `<button class="icon" data-act="settings" aria-label="الإعدادات">${I.gear}</button>`);
    if (isIos() && !standalone()) h += `<div class="card pad" style="margin-bottom:14px"><b>ثبّته الأول قبل ما تسجل</b><p class="soft">دوس على زرار المشاركة في Safari، وبعدها «إضافة إلى الشاشة الرئيسية»، وافتحه من الأيقونة. اللي تسجله هنا مش هيظهر هناك.</p></div>`;
    if (me() && me().dead) h += '<div class="card pad between" style="margin-bottom:14px"><span>سجّل دخولك تاني عشان حساباتك تتحدث</span><button class="btn" data-act="relog">دخول</button></div>';
    h += '<div class="seg">' + [['day', 'اليوم'], ['week', 'الأسبوع'], ['month', 'الشهر']].map(k => `<button data-act="kind" data-v="${k[0]}" aria-pressed="${ui.kind === k[0]}">${k[1]}</button>`).join('') + '</div>';
    h += `<div class="step"><button class="icon" data-act="off" data-v="-1" aria-label="اللي قبله">${I.right}</button><b>${esc(L.rangeLabel(ui.kind, ui.off, t))}</b><button class="icon" data-act="off" data-v="1" aria-label="اللي بعده" ${ui.off >= 0 ? 'disabled' : ''}>${I.left}</button></div>`;
    h += `<div class="hero"><span class="soft">صرفت</span><div class="big">${num(total)} <small>جنيه</small></div>${inc ? `<span class="in">دخل ${num(inc)}</span>` : ''}</div>`;
    const bal = L.balance(st, t);
    h += `<div class="card pad wallet between"><div><span class="soft">معاك دلوقتي</span><strong class="${bal < 0 ? 'bad' : ''}">${num(bal)}</strong></div><button class="btn" data-act="add" data-v="in">إضافة فلوس</button></div>`;
    if (b) {
      const cls = b.ratio >= 1 ? 'bad' : b.ratio >= .8 ? 'warn' : '';
      const msg = b.remaining < 0 ? `عديت الميزانية بـ ${num(-b.remaining)}` : b.today >= 0 ? `تقدر تصرف ${num(b.today)} كمان النهارده` : `عديت نصيب النهارده بـ ${num(-b.today)}`;
      h += `<div class="card pad"><div class="between"><span>ميزانية الشهر</span><span class="soft">${num(b.spent)} من ${num(b.budget)}</span></div><div class="meter"><i class="${cls}" style="width:${Math.min(100, b.ratio * 100)}%"></i></div><span class="${b.remaining < 0 ? 'bad' : 'soft'}">${b.ratio >= .8 && b.remaining >= 0 ? 'قربت تخلصها. ' : ''}${msg}</span></div>`;
    }
    const hot = st.limits.map(l => ({ id: l.id, i: L.limitInfo(st, l.id, t) })).filter(x => x.i.ratio >= .8).sort((a, c) => c.i.ratio - a.i.ratio);
    if (hot.length) h += '<div class="card">' + hot.map(x => `<button class="row" data-act="limits"><span class="em">${catIcon(x.id)}</span><span class="mid"><span>${esc(L.catOf(st, x.id).name)}</span><span class="${x.i.left < 0 ? 'bad' : ''}" style="font-size:15px">${x.i.left < 0 ? 'عديت الميزانية بـ ' + num(-x.i.left) : 'قربت تخلص، فاضل ' + num(x.i.left)}</span></span><span class="soft">${num(x.i.spent)} من ${num(x.i.amount)}</span></button>`).join('') + '</div>';
    if (+t.slice(8) <= 5 && L.outs(L.inRange(st.entries, L.range('month', -1, t))).length) h += `<div class="card pad between"><span>ملخص ${L.rangeLabel('month', -1, t)} جاهز</span><button class="btn alt" data-act="summary" data-v="-1">شوفه</button></div>`;
    if (st.entries.length >= 20 && (!st.lastBackup || L.addDays(st.lastBackup, 30) < t)) h += `<div class="card pad between"><span class="soft">بقالك كتير من غير نسخة احتياطية</span><button class="btn alt" data-act="backup">اعمل نسخة</button></div>`;
    if (!es.length) return h + `<div class="empty" style="padding-top:36px"><b>مفيش حاجة متسجلة</b>${ui.off === 0 ? 'دوس على + وسجّل صرفت كام وفي إيه.' : 'جرّب يوم أو شهر تاني.'}</div>`;
    if (cats.length) h += '<h2>صرفتهم في إيه</h2><div class="card">' + cats.map(c => {
      const k = L.catOf(st, c.id);
      return `<button class="row" data-act="cat" data-v="${esc(c.id)}" aria-pressed="${ui.cat === c.id}"><span class="em">${catIcon(k.id)}</span><span class="mid"><span class="between"><span>${esc(k.name)}</span><span>${num(c.total)}${ui.kind === 'month' && st.limits.some(l => l.id === c.id) ? ' <span class="soft">من ' + num(st.limits.find(l => l.id === c.id).amount) + '</span>' : ''}</span></span><span class="track"><i style="width:${c.total / max * 100}%"></i></span></span></button>`;
    }).join('') + '</div>';
    const list = ui.cat ? o.filter(e => e.cat === ui.cat) : es;
    h += `<div class="between"><h2>${ui.cat ? esc(L.catOf(st, ui.cat).name) : 'التفاصيل'}</h2>${ui.cat ? '<button class="chip" data-act="cat" data-v="">اعرض الكل</button>' : `<button class="chip" data-act="search">بحث</button>`}</div>`;
    return h + entryList(list, t, ui.kind !== 'day');
  }
  function entryList(list, t, days) {
    const s = list.slice().sort((a, b) => a.date !== b.date ? (a.date < b.date ? 1 : -1) : b.ts - a.ts);
    const groups = [];
    s.forEach(e => { const g = groups[groups.length - 1]; if (g && g.d === e.date) g.l.push(e); else groups.push({ d: e.date, l: [e] }); });
    return groups.map(g => (days ? `<div class="day"><span>${esc(L.dayLabel(g.d, t))}</span>${num(L.sum(L.outs(g.l)))}</div>` : '') + '<div class="card">' + g.l.map(e => {
      const k = L.catOf(st, e.cat);
      return `<button class="row" data-act="edit" data-v="${esc(e.id)}"><span class="em">${catIcon(k.id)}</span><span class="mid"><span>${esc(e.note || k.name)}</span>${e.note || e.photo ? `<span class="soft">${[e.note ? esc(k.name) : '', e.photo ? 'معاها فاتورة' : ''].filter(Boolean).join(' · ')}</span>` : ''}</span><span class="${e.type === 'in' ? 'in' : ''}">${e.type === 'in' ? '<bdi class="n">+' + L.fmt(e.amount) + '</bdi>' : num(e.amount)}</span></button>`;
    }).join('') + '</div>').join('');
  }

  function vStats(t) {
    const ms = [-5, -4, -3, -2, -1, 0].map(o => { const r = L.range('month', o, t), es = L.inRange(st.entries, r); return { o, name: L.MONTHS[+r.from.slice(5, 7) - 1], out: L.sum(L.outs(es)), inc: L.sum(L.ins(es)), cats: L.byCat(L.outs(es)) }; });
    let h = head('المقارنة');
    if (!ms.some(m => m.out || m.inc)) return h + '<div class="card empty"><b>لسه بدري على المقارنة</b>سجّل مصاريفك، وهنا هتشوف كل شهر جنب اللي قبله.</div>';
    const max = Math.max(...ms.map(m => m.out), 1), cur = ms.find(m => m.o === ui.month) || ms[5], i = ms.indexOf(cur), prev = i ? ms[i - 1] : null;
    h += '<h2 style="margin-top:0">صرفك في آخر 6 شهور</h2><div class="card chart">' + ms.map(m => `<button data-act="month" data-v="${m.o}" aria-pressed="${m === cur}" aria-label="${m.name} ${L.fmt(m.out)} جنيه">${m.out ? '<bdi class="n">' + (m.out >= 10000 ? L.fmt(Math.round(m.out / 100) / 10) + 'k' : L.fmt(Math.round(m.out))) + '</bdi>' : ''}<i style="height:${m.out / max * 130}px"></i><span>${m.name}</span></button>`).join('') + '</div>';
    const net = cur.inc - cur.out;
    h += `<button class="btn alt wide" data-act="summary" data-v="${cur.o}">ملخص ${cur.name} كصورة</button>`;
    h += `<h2>${cur.name}</h2><div class="card"><table><tbody><tr><td>الدخل</td><td class="in">${num(cur.inc)}</td></tr><tr><td>المصاريف</td><td>${num(cur.out)}</td></tr><tr><td><b>${net < 0 ? 'صرفت أكتر من دخلك بـ' : 'وفّرت'}</b></td><td class="${net < 0 ? 'bad' : ''}"><b>${num(Math.abs(net))}</b></td></tr></tbody></table></div>`;
    if (prev && (cur.cats.length || prev.cats.length)) {
      const ids = [...new Set(cur.cats.concat(prev.cats).map(c => c.id))], g = (m, id) => (m.cats.find(c => c.id === id) || { total: 0 }).total;
      h += `<h2>كل بند قصاد الشهر اللي قبله</h2><div class="card"><table><thead><tr><th>البند</th><th>${prev.name}</th><th>${cur.name}</th></tr></thead><tbody>` + ids.map(id => `<tr><td>${esc(L.catOf(st, id).name)}</td><td class="soft">${num(g(prev, id))}</td><td>${num(g(cur, id))}</td></tr>`).join('') + '</tbody></table>' + (cur.o === 0 ? '<p class="soft pad" style="padding-top:4px">الشهر ده لسه مخلصش.</p>' : '') + '</div>';
    }
    return h;
  }

  function vAsk() {
    const ex = ['إيه الدنيا؟', 'صرفت كام النهارده؟', 'صرفت كام على الأكل الشهر ده؟', 'مين لسه عليه فلوس؟', 'قارن بالشهر اللي فات'];
    let h = head('اسأل') + '<div class="chat">';
    if (!ui.chat.length) h += '<p class="soft">اسأل عن حساباتك، أو اكتب «صرفت 50 قهوة» عشان تسجلها. تقدر تتكلم بمايك الكيبورد.</p>';
    h += ui.chat.map(m => m.me ? `<div class="msg me">${esc(m.t)}</div>` : `<div class="msg">${m.lines.map(x => `<div>${esc(x)}</div>`).join('')}${(m.rows || []).map(r => `<div class="line"><span>${esc(r[0])}</span>${num(r[1])}</div>`).join('')}</div>`).join('');
    h += `<div class="chips">${ex.map(x => `<button class="chip" data-act="askq" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div></div>`;
    return h + '<div class="askbar"><form data-form="ask"><input id="q" aria-label="سؤالك" placeholder="صرفت كام على…" enterkeyhint="send" autocomplete="off"><button class="btn">اسأل</button></form></div>';
  }

  const track = () => ui.track || 'clients';
  function vTrack(t) {
    const seg = '<div class="seg" style="margin-bottom:14px">' + [['clients', 'العملاء'], ['loans', 'السلف'], ['goals', 'التحويش']].map(k => `<button data-act="track" data-v="${k[0]}" aria-pressed="${track() === k[0]}">${k[1]}</button>`).join('') + '</div>';
    const act = { clients: 'client', loans: 'loan', goals: 'goal' }[track()];
    return head('المتابعة', `<button class="icon" data-act="${act}" data-v="" aria-label="ضيف">${I.plus}</button>`) + seg + { clients: vClients, loans: vLoans, goals: vGoals }[track()](t);
  }
  function vLoans() {
    const a = st.loans.map(l => ({ l, i: L.loanInfo(st, l) })), tot = d => a.filter(x => x.l.dir === d).reduce((s, x) => s + x.i.left, 0);
    if (!a.length) return '<div class="card empty"><b>مين واخد منك ومين ليه عندك؟</b>السلف بتتخصم وترجع للي معاك، ومش بتتحسب مصروف.<button class="btn wide" data-act="loan" data-v="">سجّل سلفة</button></div>';
    const list = (d, n) => { const x = a.filter(y => y.l.dir === d).sort((p, q) => q.i.left - p.i.left); return x.length ? `<h2>${n}</h2><div class="card">` + x.map(y => `<button class="row" data-act="loan" data-v="${esc(y.l.id)}"><span class="mid"><b>${esc(y.l.name)}</b><span class="soft">${y.l.note ? esc(y.l.note) + ' · ' : ''}${esc(L.dayLabel(y.l.date, today()))}</span></span>${y.i.left ? num(y.i.left) : '<span class="in">خالص</span>'}</button>`).join('') + '</div>' : ''; };
    return `<div class="card pad two"><div><span class="soft">ليك عند الناس</span><div><b>${num(tot('lent'))}</b></div></div><div><span class="soft">عليك للناس</span><div><b>${num(tot('owed'))}</b></div></div></div>` + list('lent', 'واخدين مني') + list('owed', 'ليهم عندي');
  }
  function goalLine(i) { return !i.left ? '<span class="in">الهدف اكتمل</span>' : i.late ? 'المعاد عدى، فاضل ' + num(i.left) : i.need ? 'حوّش ' + num(i.need) + (i.month > 0 ? ' كمان' : '') + ' الشهر ده' : '<span class="in">كفّيت الشهر ده</span>'; }
  function vGoals(t) {
    if (!st.goals.length) return '<div class="card empty"><b>نفسك تجيب إيه؟</b>اكتب الحاجة وسعرها وعايزها خلال كام شهر، وهقولك تحوّش كام كل شهر.<button class="btn wide" data-act="goal" data-v="">ضيف هدف</button></div>';
    return st.goals.map(g => { const i = L.goalInfo(st, g, t); return `<button class="card pad" style="display:block;width:100%;text-align:start;margin-bottom:12px" data-act="goal" data-v="${esc(g.id)}"><span class="between"><b>${esc(g.name)}</b><span class="soft">${num(i.saved)} من ${num(g.target)}</span></span><span class="meter" style="display:block"><i style="width:${Math.min(100, i.saved / g.target * 100)}%"></i></span><span>${goalLine(i)}</span></button>`; }).join('');
  }
  function vClients() {
    const cs = st.clients.map(c => ({ c, i: L.clientInfo(st, c) })).sort((a, b) => b.i.left - a.i.left);
    const left = cs.reduce((s, x) => s + x.i.left, 0);
    let h = '';
    if (!cs.length) return h + '<div class="card empty"><b>مين لسه عليه فلوس؟</b>ضيف العميل والمبلغ، ولما يدفع سجّل الدفعة وهتنزل في دخلك لوحدها.<button class="btn wide" data-act="client" data-v="">ضيف عميل</button></div>';
    h += `<div class="hero"><span class="soft">ليك عند العملاء</span><div class="big">${num(left)} <small>جنيه</small></div></div><div class="card">`;
    return h + cs.map(x => `<button class="row" data-act="client" data-v="${esc(x.c.id)}"><span class="mid"><b>${esc(x.c.name)}</b><span class="soft">${esc(x.c.work || '')}${x.c.work ? ' · ' : ''}دفع ${num(x.i.paid)} من ${num(x.c.total)}</span></span>${x.i.left ? num(x.i.left) : '<span class="in">خالص</span>'}</button>`).join('') + '</div>';
  }

  /* ---------- الشاشة اللي فوق ---------- */
  function open(title, body, ok, okText) {
    sh = { ok };
    $('#sheet').innerHTML = `<div class="top"><button data-act="close">${ok ? 'إلغاء' : 'رجوع'}</button><b>${title}</b><button data-act="ok" ${ok ? '' : 'style="visibility:hidden"'}>${okText || 'حفظ'}</button></div><div class="body">${body}</div>`;
    $('#sheet').hidden = false; $('#sheet').scrollTop = 0; document.body.style.overflow = 'hidden';
  }
  function close() { if (document.activeElement) document.activeElement.blur(); sh = null; $('#sheet').hidden = true; $('#sheet').innerHTML = ''; document.body.style.overflow = ''; render(); }
  const field = (id, label, val, ph, x) => `<label for="${id}">${label}</label><input id="${id}" value="${esc(val == null ? '' : val)}" placeholder="${esc(ph || '')}" autocomplete="off" ${x || ''}>`;
  const catsFor = ty => ty === 'in' ? L.INCOME_CATS : L.outCats(st);
  const chips = (ty, sel) => catsFor(ty).map(c => `<button type="button" class="chip" data-act="pick" data-v="${esc(c.id)}" aria-pressed="${c.id === sel}">${catIcon(c.id)}${esc(c.name)}</button>`).join('');
  const options = (ty, sel) => catsFor(ty).map(c => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('');

  // f: {id?, mode: out|in|paste, amount, cat, note, date, touched}
  let f = null;
  function entrySheet(x) {
    f = Object.assign({ mode: 'out', amount: '', cat: null, note: '', date: today(), touched: false }, x);
    drawEntry();
  }
  function drawEntry() {
    const seg = '<div class="seg">' + [['out', 'مصروف'], ['in', 'إضافة فلوس']].concat(f.id ? [] : [['paste', 'إشعار']]).map(k => `<button data-act="mode" data-v="${k[0]}" aria-pressed="${f.mode === k[0]}">${k[1]}</button>`).join('') + '</div>';
    let b = seg;
    if (f.mode === 'paste') {
      b += `<label for="bank">نص الإشعار من إنستاباي أو البنك</label><textarea id="bank" placeholder="الصق الكلام هنا"></textarea><button class="btn alt wide" data-act="clip">الصق اللي نسخته</button><p class="hint">خد سكرين شوت للإشعار، ودوس مطوّل على الكلام في الصورة وانسخه، وارجع الصقه هنا. هتراجع المبلغ قبل ما يتحفظ.</p>`;
      return open('لزق إشعار', b, readBank, 'اقرا');
    }
    const inn = f.mode === 'in';
    if (f.hint) b += `<p class="hint">${esc(f.hint)}</p>`;
    if (!f.id && !f.hint) b += `<label for="quick">اكتبها كلام، ولو كذا حاجة مرة واحدة</label><form data-form="quick" style="display:flex;gap:8px"><input id="quick" placeholder="${inn ? 'جالي 2000 من عميل' : '150 أكل و40 مواصلات'}" autocomplete="off" enterkeyhint="done"><button class="btn alt">سجّل</button></form>`;
    b += `<label for="amt">المبلغ بالجنيه</label><input id="amt" class="amount n" inputmode="decimal" placeholder="0" value="${esc(f.amount)}" autocomplete="off">`;
    b += field('note', inn ? 'جالك منين' : 'صرفته في إيه', f.note, inn ? 'مثلًا: ريل لعميل' : 'مثلًا: قهوة مع صحابي', 'maxlength="200"');
    b += `<span class="lab">البند</span><div class="chips" id="chips">${chips(f.mode, f.cat)}</div>`;
    b += `<label for="date">التاريخ</label><input id="date" type="date" value="${esc(f.date)}">`;
    if (!inn) b += '<span class="lab">صورة الفاتورة</span>' + (f.blob || f.photo ? '<div class="photo"><button type="button" data-act="zoom" aria-label="كبّر الصورة"><img id="pimg" alt="الفاتورة"></button></div><button class="btn del" data-act="nophoto">شيل الصورة</button>' : '<button class="btn alt wide" style="margin-top:0" data-act="pickphoto">صوّر أو اختار صورة</button>') + '<input type="file" id="pfile" accept="image/*" hidden>';
    if (f.id) b += '<button class="btn del wide" data-act="del">امسح</button>';
    setTimeout(showPhoto, 0);
    open(f.id ? 'تعديل' : inn ? 'إضافة فلوس' : 'مصروف جديد', b, saveEntry);
  }
  /* ---------- صور الفواتير: على الموبايل نفسه ---------- */
  const photos = (() => {
    let db = null;
    const open = () => db || (db = new Promise((ok, no) => { const r = indexedDB.open('masareefi', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => ok(r.result); r.onerror = () => { db = null; no(r.error); }; }));
    const tx = async (mode, fn) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('photos', mode), r = fn(t.objectStore('photos')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
    return { put: (id, b) => tx('readwrite', s => s.put(b, id)), get: id => tx('readonly', s => s.get(id)), del: id => tx('readwrite', s => s.delete(id)) };
  })();
  // بعد وقت «رجّعها»، ولو مفيش حاجة لسه بتستعملها
  function dropPhoto(id) { setTimeout(() => { if (!st.entries.some(e => e.photo === id)) photos.del(id).catch(() => {}); }, 8000); }
  function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
  async function shrink(file) {
    const u = URL.createObjectURL(file);
    try {
      const i = await loadImg(u), k = Math.min(1, 1400 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
      return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('blob')), 'image/jpeg', .72));
    } finally { URL.revokeObjectURL(u); }
  }
  let purl = null;
  async function showPhoto() {
    if (purl) { URL.revokeObjectURL(purl); purl = null; }
    const el = $('#pimg'); if (!el || !f) return;
    let b = f.blob;
    try { b = b || await photos.get(f.photo); } catch (e) { /* تحت */ }
    if (!el.isConnected) return;
    if (b) { purl = URL.createObjectURL(b); el.src = purl; }
    else el.closest('.photo').innerHTML = '<p class="hint">الصورة على الموبايل اللي اتصورت منه.</p>';
  }
  const toData = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
  function fromData(s) { const a = atob(s.split(',')[1]), u = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) u[i] = a.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); }

  function grab() { if ($('#amt')) { f.amount = $('#amt').value; f.note = $('#note').value; f.date = $('#date').value || today(); } }
  function saveEntry() {
    if ($('#quick') && $('#quick').value.trim() && !$('#amt').value.trim()) return quick();
    grab();
    const amount = L.parseAmount(f.amount);
    if (!amount) { toast('اكتب المبلغ الأول.'); $('#amt').focus(); return; }
    const note = f.note.trim(), cat = f.cat || L.guessCat(note, catsFor(f.mode)) || (f.mode === 'in' ? 'otherin' : 'other');
    const e = f.id && st.entries.find(z => z.id === f.id), old = e && e.photo;
    let rec = e;
    if (e) { Object.assign(e, { type: f.mode, amount, cat, note, date: f.date }); if (e.type === 'out') delete e.clientId; }
    else st.entries.push(rec = { id: uid(), type: f.mode, amount, cat, note, date: f.date, ts: Date.now() });
    if (f.blob) {
      const pid = rec.photo = uid(), rid = rec.id;
      photos.put(pid, f.blob).catch(() => { const x = st.entries.find(z => z.id === rid); if (x) { delete x.photo; save(); } toast('المصروف اتسجل، بس الصورة متحفظتش.'); });
    } else if (!f.photo) delete rec.photo;
    if (old && old !== rec.photo) dropPhoto(old);
    done(e ? 'اتعدل.' : f.mode === 'in' ? 'ضفت ' + L.egp(amount) + '.' : 'سجلت ' + L.egp(amount) + '.', f.date, [rec]);
  }
  function limitAlert(added) {
    const t = today(), m = t.slice(0, 7), seen = {};
    added.filter(e => e.type === 'out' && e.date.slice(0, 7) === m).forEach(e => { seen[e.cat] = 1; });
    return Object.keys(seen).map(c => { const i = L.limitInfo(st, c, t), n = L.catOf(st, c).name; return !i || i.ratio < .8 ? '' : i.left < 0 ? 'عديت ميزانية «' + n + '» بـ ' + L.egp(-i.left) + '.' : 'قربت: فاضل ' + L.egp(i.left) + ' في ميزانية «' + n + '».'; }).filter(Boolean).join(' ');
  }
  function done(msg, date, added) {
    const ok = save(); close();
    if (!ok) return;
    const al = added ? limitAlert(added) : '';
    if (al) return toast(msg + ' ' + al, null, 6000);
    const r = L.range(ui.kind, ui.off, today());
    toast(msg + (date && ui.tab === 'home' && (date < r.from || date > r.to) ? ' هتلاقيه في ' + L.dayLabel(date, today()) + '.' : ''));
  }
  function quick() {
    const v = $('#quick').value, ln = L.parseLoan(v, st, today());
    if (ln) return loanSheet('', ln);
    const d = L.looksBank(v) && L.parseBank(v, today()).type ? null : L.parseEntries(v, st, today());
    if (d === null) return fromBank(v);
    if (!d.length) return toast('اكتب المبلغ مع الكلام، زي «150 أكل».');
    if (f.mode === 'in') d.forEach(e => { if (e.type === 'out') { e.type = 'in'; e.cat = L.guessCat(e.note, L.INCOME_CATS) || 'otherin'; } });
    review(d);
  }
  let drafts = [];
  function review(d) {
    drafts = d;
    open('راجع قبل الحفظ', d.map((e, i) => `<div class="card draft"><div class="two"><input class="n" data-d="${i}" data-k="amount" inputmode="decimal" aria-label="المبلغ" value="${e.amount}"><select data-d="${i}" data-k="cat" aria-label="البند">${options(e.type, e.cat)}</select></div><input data-d="${i}" data-k="note" aria-label="الملاحظة" placeholder="ملاحظة" value="${esc(e.note)}"><p class="hint between"><span>${e.type === 'in' ? 'فلوس داخلة' : 'مصروف'} · ${esc(L.dayLabel(e.date, today()))}</span><button class="bad" style="min-height:44px" data-act="drop" data-v="${i}">شيلها</button></p></div>`).join(''), () => {
      syncDrafts();
      if (drafts.some(e => !L.parseAmount(e.amount))) return toast('فيه مبلغ ناقص.');
      drafts.forEach((e, i) => st.entries.push({ id: uid() + i, type: e.type, amount: L.parseAmount(e.amount), cat: e.cat, note: e.note.trim(), date: e.date, ts: Date.now() + i }));
      done('سجلت ' + (drafts.length === 1 ? L.egp(L.parseAmount(drafts[0].amount)) : drafts.length + ' حاجات') + '.', drafts[0].date, drafts);
    });
  }
  function syncDrafts() { document.querySelectorAll('[data-d]').forEach(el => { drafts[el.dataset.d][el.dataset.k] = el.value; }); }

  function readBank() { fromBank($('#bank').value); }
  function fromBank(text) {
    if (!text.trim()) return toast('الصق نص الإشعار الأول.');
    const p = L.parseBank(text, today());
    if (!p.amount) return toast('ملقتش مبلغ في الكلام ده. اتأكد إنك نسخت الإشعار كله.');
    const mode = p.type || 'out';
    const dup = st.entries.some(e => e.type === mode && e.amount === p.amount && e.date === p.date);
    entrySheet({ mode, amount: String(p.amount), note: p.who, cat: L.guessCat(p.who, catsFor(mode)), date: p.date,
      hint: (dup ? 'خد بالك: فيه نفس المبلغ متسجل في نفس اليوم. ' : '') + (p.type ? 'راجع المبلغ والاسم وبعدها احفظ.' : 'مش واضح الفلوس داخلة ولا خارجة. اختار من فوق.') });
  }

  function clientSheet(id) {
    const c = st.clients.find(x => x.id === id);
    let b = field('cname', 'اسم العميل', c && c.name, 'مثلًا: عميل ريلز رمضان', 'maxlength="80"') + field('cwork', 'الشغل', c && c.work, 'مثلًا: 3 ريلز', 'maxlength="200"') + field('ctotal', 'المبلغ المتفق عليه', c && c.total, '0', 'inputmode="decimal"');
    if (c) {
      const i = L.clientInfo(st, c), pays = st.entries.filter(e => e.clientId === c.id);
      b = `<div class="card pad"><div class="between"><span class="soft">فاضل عليه</span><strong>${num(i.left)}</strong></div>` + (i.left ? `<form data-form="pay" style="display:flex;gap:8px;margin-top:10px"><input id="pay" inputmode="decimal" aria-label="المبلغ اللي دفعه" value="${i.left}"><button class="btn">دفع</button></form>` : '') + '</div>' + b;
      if (pays.length) b += '<h2>الدفعات</h2>' + entryList(pays, today(), true);
      b += '<button class="btn del wide" data-act="delclient">امسح العميل</button>';
    }
    open(c ? esc(c.name) : 'عميل جديد', b, () => {
      const name = $('#cname').value.trim(), total = L.parseAmount($('#ctotal').value);
      if (!name || !total) return toast('اكتب الاسم والمبلغ.');
      if (c) Object.assign(c, { name, work: $('#cwork').value.trim(), total });
      else st.clients.push({ id: uid(), name, work: $('#cwork').value.trim(), total, date: today() });
      done('اتحفظ.');
    });
    sh.client = id;
  }

  const moveRows = id => { const m = L.movesOf(st, id).sort((a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.ts - a.ts); return m.length ? '<h2>الحركات</h2><div class="card">' + m.map(x => `<div class="row"><span class="mid"><span>${num(x.amount)}</span><span class="soft">${esc(L.dayLabel(x.date, today()))}</span></span><button class="bad" style="min-height:44px" data-act="delmove" data-v="${esc(x.id)}">شيلها</button></div>`).join('') + '</div>' : ''; };
  const addMove = (ref, amount) => { st.moves.push({ id: uid(), ref, amount, date: today(), ts: Date.now() }); return save(); };
  function loanSheet(id, pre) {
    const l = st.loans.find(x => x.id === id), v = l || Object.assign({ dir: 'lent', name: '', amount: '', note: '', date: today(), cash: true }, pre);
    f = { mode: v.dir };
    let b = '';
    if (l) { const i = L.loanInfo(st, l); b += `<div class="card pad" style="margin-bottom:18px"><div class="between"><span class="soft">${l.dir === 'lent' ? 'فاضل ليك' : 'فاضل عليك'}</span><strong>${num(i.left)}</strong></div>` + (i.left ? `<form data-form="repay" style="display:flex;gap:8px;margin-top:10px"><input id="repay" inputmode="decimal" aria-label="المبلغ" value="${i.left}"><button class="btn">${l.dir === 'lent' ? 'رجّعلي' : 'سدّدت'}</button></form>` : '') + '</div>'; }
    b += '<div class="seg">' + [['lent', 'واخد مني'], ['owed', 'ليه عندي']].map(k => `<button data-act="ldir" data-v="${k[0]}" aria-pressed="${v.dir === k[0]}">${k[1]}</button>`).join('') + '</div>' +
      field('lname', 'مين', v.name, 'مثلًا: أحمد', 'maxlength="80"') + field('lamt', 'المبلغ', v.amount, '0', 'inputmode="decimal"') + field('lnote', 'ملاحظة', v.note, 'مثلًا: هيرجعهم أول الشهر', 'maxlength="200"') +
      `<label for="ldate">التاريخ</label><input id="ldate" type="date" value="${esc(v.date)}"><label for="lcash">تأثر على «معاك دلوقتي»؟</label><select id="lcash"><option value="1" ${v.cash ? 'selected' : ''}>أيوه، الفلوس اتحركت</option><option value="" ${v.cash ? '' : 'selected'}>لأ، سلفة قديمة قبل ما أبدأ أسجل</option></select>`;
    if (l) b += moveRows(l.id) + '<button class="btn del wide" data-act="delloan">امسح السلفة</button>';
    open(l ? esc(l.name) : 'سلفة جديدة', b, () => {
      const name = $('#lname').value.trim(), amount = L.parseAmount($('#lamt').value);
      if (!name || !amount) return toast('اكتب الاسم والمبلغ.');
      const o = { name, amount, dir: f.mode, note: $('#lnote').value.trim(), date: $('#ldate').value || today(), cash: !!$('#lcash').value };
      if (l) Object.assign(l, o); else st.loans.push(Object.assign({ id: uid() }, o));
      ui.tab = 'clients'; ui.track = 'loans'; done('اتحفظ.');
    });
    sh.ref = id; sh.redo = loanSheet;
  }
  function goalSheet(id) {
    const g = st.goals.find(x => x.id === id), t = today(), i = g && L.goalInfo(st, g, t);
    let b = '';
    if (g) {
      const avg = L.avgNet(st, t);
      b += `<div class="card pad" style="margin-bottom:18px"><div class="between"><span>محوّش ${num(i.saved)}</span><span class="soft">من ${num(g.target)}</span></div><div class="meter"><i style="width:${Math.min(100, i.saved / g.target * 100)}%"></i></div><p>${goalLine(i)}</p>` +
        (i.left ? `<p class="soft">محتاج ${num(i.per)} في الشهر، والمعاد ${esc(L.MONTHS[+g.due.slice(5) - 1])} ${num(+g.due.slice(0, 4)).replace(',', '')}.</p>` : '') +
        (i.left && avg !== null && avg < i.per ? `<p class="soft">آخر شهور كان بيفضل معاك حوالي ${num(Math.max(0, avg))} في الشهر، فممكن تحتاج تقلل مصاريفك أو تزوّد المدة.</p>` : '') +
        `<label for="gmove">المبلغ</label><input id="gmove" inputmode="decimal" value="${i.need || ''}" placeholder="0"><div class="two"><button class="btn wide" data-act="gsave">حوّش</button><button class="btn alt wide" data-act="gtake">اسحب</button></div>${i.saved ? '<button class="btn alt wide" data-act="gbuy">اشتريته</button>' : ''}</div>`;
    }
    b += field('gname', 'عايز تجيب إيه', g && g.name, 'مثلًا: لابتوب جديد', 'maxlength="80"') + field('gtarget', 'السعر', g && g.target, '40000', 'inputmode="decimal"') + field('gmonths', 'خلال كام شهر', g ? i.months : 6, '6', 'inputmode="numeric"') + '<p class="hint" id="gcalc"></p>';
    if (g) b += moveRows(g.id) + '<button class="btn del wide" data-act="delgoal">امسح الهدف</button>';
    open(g ? esc(g.name) : 'هدف تحويش', b, () => {
      const name = $('#gname').value.trim(), target = L.parseAmount($('#gtarget').value), n = Math.round(L.parseAmount($('#gmonths').value));
      if (!name || !target) return toast('اكتب الاسم والسعر.');
      if (n < 1 || n > 240) return toast('عدد الشهور لازم يكون من 1 لـ 240.');
      const o = { name, target, due: L.addMonths(today(), n - 1) };
      if (g) Object.assign(g, o); else st.goals.push(Object.assign({ id: uid() }, o));
      done('اتحفظ.');
    });
    sh.ref = id; sh.redo = goalSheet; goalCalc();
  }
  function goalCalc() {
    const target = L.parseAmount($('#gtarget').value), n = Math.round(L.parseAmount($('#gmonths').value)), g = st.goals.find(x => x.id === sh.ref), i = g && L.goalInfo(st, g, today()), left = target - (i ? i.saved - Math.max(0, i.month) : 0);
    $('#gcalc').innerHTML = left > 0 && n > 0 ? 'يعني حوالي ' + num(Math.ceil(left / n)) + ' في الشهر.' : '';
  }
  function moveGoal(k) {
    const g = st.goals.find(x => x.id === sh.ref), a = L.parseAmount($('#gmove').value), i = L.goalInfo(st, g, today());
    if (!a) return toast('اكتب المبلغ.');
    if (k < 0 && a > i.saved) return toast('محوّش ' + L.egp(i.saved) + ' بس.');
    if (addMove(g.id, k * a)) { goalSheet(g.id); toast(k < 0 ? 'رجعوا للي معاك.' : L.goalInfo(st, g, today()).left ? 'حوّشت ' + L.egp(a) + '.' : 'مبروك! الهدف اكتمل.'); }
  }

  /* ---------- ملخص الشهر صورة ---------- */
  let sumBlob = null, sumN = 0;
  function summarySheet(off, hide) {
    sumBlob = null;
    open('ملخص الشهر', `<div class="step" style="margin-top:0"><button class="icon" data-act="summary" data-v="${off - 1}" aria-label="اللي قبله">${I.right}</button><b>${esc(L.rangeLabel('month', off, today()))}</b><button class="icon" data-act="summary" data-v="${off + 1}" aria-label="اللي بعده" ${off >= 0 ? 'disabled' : ''}>${I.left}</button></div><div class="seg"><button data-act="sumhide" data-v="" aria-pressed="${!hide}">بالأرقام</button><button data-act="sumhide" data-v="1" aria-pressed="${!!hide}">نسب بس</button></div><img class="sum" id="sumimg" alt="ملخص الشهر"><p class="hint">«نسب بس» بتخفي المبالغ لو هتشيرها مع حد.</p><button class="btn wide" id="sharesum" data-act="sharesum" disabled>شيّر أو احفظ</button>`, null);
    sh.off = off; sh.hide = hide;
    const n = ++sumN;
    drawSummary(off, hide).then(b => { if (n !== sumN || !$('#sumimg')) return; sumBlob = b; $('#sumimg').src = URL.createObjectURL(b); $('#sumimg').onload = e => URL.revokeObjectURL(e.target.src); $('#sharesum').disabled = false; }, () => toast('الصورة مطلعتش. جرّب تاني.'));
  }
  async function drawSummary(off, hide) {
    const r = L.range('month', off, today()), es = L.inRange(st.entries, r), o = L.outs(es), total = L.sum(o), inc = L.sum(L.ins(es)), net = inc - total;
    const all = L.byCat(o), top = all.length > 5 ? all.slice(0, 4).concat({ id: 'other', name: 'الباقي', total: all.slice(4).reduce((s, x) => s + x.total, 0) }) : all;
    const c = document.createElement('canvas'), W = 1080, H = 1350; c.width = W; c.height = H;
    const x = c.getContext('2d'), F = (s, w) => { x.font = (w || 400) + ' ' + s + 'px -apple-system, "SF Arabic", "Segoe UI", sans-serif'; };
    const T = (s, px, y, col, al) => { x.fillStyle = col; x.textAlign = al || 'right'; x.fillText(s, px, y); };
    const box = (px, y, w, h, rad, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(px, y, w, h, rad); x.fill(); };
    x.direction = 'rtl'; x.fillStyle = '#0A6B65'; x.fillRect(0, 0, W, H);
    x.drawImage(await loadImg('icon-512.png'), 60, 48, 150, 150);
    F(56, 700); T(L.MONTHS[+r.from.slice(5, 7) - 1] + ' ' + r.from.slice(0, 4), W - 70, 125, '#FFF8EA');
    F(34); T('ملخص مصاريفي', W - 70, 178, '#BFE3DE');
    if (hide) { F(74, 700); T(net >= 0 && inc ? 'وفّرت ' + Math.round(net / inc * 100) + '% من دخلي' : 'فلوسي راحت فين؟', W - 70, 330, '#FFC857'); F(34); T(o.length + ' عملية متسجلة', W - 70, 395, '#BFE3DE'); }
    else {
      F(34); T('صرفت', W - 70, 268, '#BFE3DE'); F(118, 700); T(L.fmt(Math.round(total)) + ' جنيه', W - 70, 380, '#FFC857');
      if (inc) { F(36); T('الدخل ' + L.fmt(Math.round(inc)), W - 70, 446, '#FFF8EA'); T((net < 0 ? 'زيادة عن الدخل ' : 'اتوفّر ') + L.fmt(Math.round(Math.abs(net))), 70, 446, '#FFF8EA', 'left'); }
    }
    const y0 = 490, rows = Math.max(top.length, 1), rh = Math.min(142, 690 / rows);
    box(50, y0, W - 100, 60 + rows * rh, 44, '#FFF8EA');
    if (!top.length) { F(40); T('مفيش مصاريف متسجلة', W / 2, y0 + 110, '#566865', 'center'); }
    for (let i = 0; i < top.length; i++) {
      const k = top[i], y = y0 + 30 + i * rh, pc = Math.round(k.total / total * 100);
      try { x.drawImage(await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(catIcon(k.id).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" '))), W - 186, y + (rh - 92) / 2, 92, 92); } catch (e) { /* من غير أيقونة */ }
      const mid = y + rh / 2;
      F(38, 600); T(k.name || L.catOf(st, k.id).name, W - 212, mid - 6, '#10211F');
      F(36, 600); T(hide ? pc + '%' : L.fmt(Math.round(k.total)), 92, mid - 6, '#10211F', 'left');
      const w = W - 212 - 92; box(92, mid + 18, w, 16, 8, '#E3DCCB'); const bw = Math.max(16, w * k.total / top.reduce((m, z) => Math.max(m, z.total), 0)); box(92 + w - bw, mid + 18, bw, 16, 8, '#0A6B65');
    }
    F(30); T('أبلكيشن مصاريفي', W / 2, H - 44, '#BFE3DE', 'center');
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('blob')), 'image/png'));
  }

  function settings() {
    const link = (a, n, v) => `<button class="row" data-act="${a}"><span class="mid">${n}</span><span class="soft">${v || ''}</span></button>`;
    let b = '';
    if (cloud) b += me() ? `<div class="card pad" style="margin-bottom:28px"><b class="n">${esc(me().email)}</b><p class="soft" id="syncline">${esc(syncText())}</p><form data-form="newpw" style="display:flex;gap:8px;margin-top:10px"><input type="text" autocomplete="username" value="${esc(me().email)}" hidden><input id="newpw" type="password" autocomplete="new-password" aria-label="باسورد جديد" placeholder="باسورد جديد" dir="ltr"><button class="btn alt">غيّره</button></form><button class="btn del wide" data-act="signout">خروج من الحساب</button></div>`
      : '<div class="card pad" style="margin-bottom:28px"><b>من غير حساب</b><p class="soft">حساباتك على الموبايل ده بس.</p><button class="btn wide" data-act="tosignin">دخول أو حساب جديد</button></div>';
    b += '<h2 style="margin-top:0">الأساسيات</h2><div class="card pad">' + field('budget', 'ميزانية الشهر', st.budget || '', 'سيبها فاضية لو مش عايز', 'inputmode="decimal"').replace('<label ', '<label style="margin-top:0" ') +
      field('opening', 'كان معاك كام قبل ما تبدأ تسجل', st.opening || '', '0', 'inputmode="decimal"') + '<button class="btn wide" data-act="savebasic">احفظ</button></div>';
    b += '<div class="card">' + link('limits', 'ميزانية لكل بند', st.limits.length ? st.limits.length + ' بنود' : 'مفيش') + '</div>';
    b += '<h2>حاجات ثابتة كل شهر</h2><div class="card">' + st.recurring.map(r => `<button class="row" data-act="rec" data-v="${esc(r.id)}"><span class="mid"><span>${esc(r.name)}</span><span class="soft">${r.type === 'in' ? 'دخل' : 'مصروف'} · يوم ${r.day}</span></span>${num(r.amount)}</button>`).join('') + '<button class="row" data-act="rec" data-v=""><span class="mid" style="color:var(--main)">ضيف حاجة ثابتة</span></button></div>';
    b += '<h2>بنود خاصة بيك</h2><div class="card">' + st.cats.map(c => `<div class="row"><span class="em">${catIcon(c.id)}</span><span class="mid">${esc(c.name)}</span><button class="bad" style="min-height:44px" data-act="delcat" data-v="${esc(c.id)}">شيله</button></div>`).join('') + '<form class="pad" data-form="cat" style="display:flex;gap:8px"><input id="newcat" aria-label="اسم البند" placeholder="اسم البند" maxlength="40"><button class="btn alt">ضيف</button></form></div>';
    b += '<h2>الداتا</h2><div class="card">' + link('csv', 'تصدير لـ Excel') + link('backup', 'نسخة احتياطية', st.lastBackup ? 'آخر واحدة ' + esc(L.dayLabel(st.lastBackup, today())) : 'مفيش') + link('restore', 'استرجاع نسخة') + '</div><p class="hint">' + (me() ? 'حساباتك محفوظة على حسابك. صور الفواتير على الموبايل ده بس، وبتتحفظ مع النسخة الاحتياطية.' : 'كل حاجة متسجلة على الموبايل ده بس. لو مسحت الأبلكيشن هتتمسح، فاعمل نسخة كل شهر واحفظها في Files.') + '</p>';
    open('الإعدادات', b, null);
    prepBackup();
  }
  function limitsSheet() {
    const t = today();
    open('ميزانية لكل بند', '<p class="soft">اكتب أقصى مبلغ في الشهر، وسيب اللي مش عايزه فاضي. هنبهك لما توصل 80%.</p><div class="card" style="margin-top:12px">' + L.outCats(st).map(c => {
      const l = st.limits.find(x => x.id === c.id), sp = L.sum(L.outs(L.inRange(st.entries, L.range('month', 0, t))).filter(e => e.cat === c.id));
      return `<div class="row"><span class="em">${catIcon(c.id)}</span><span class="mid"><span>${esc(c.name)}</span><span class="soft">الشهر ده ${num(sp)}</span></span><input data-lim="${esc(c.id)}" inputmode="decimal" aria-label="ميزانية ${esc(c.name)}" placeholder="0" style="width:112px;text-align:center" value="${l ? l.amount : ''}"></div>`;
    }).join('') + '</div>', () => {
      st.limits = [...document.querySelectorAll('[data-lim]')].map(i => ({ id: i.dataset.lim, amount: L.parseAmount(i.value) })).filter(l => l.amount);
      save(); settings(); toast('اتحفظ.');
    });
  }
  function recSheet(id) {
    const r = st.recurring.find(x => x.id === id);
    f = { mode: r ? r.type : 'out', cat: r ? r.cat : null, rec: id };
    const b = '<div class="seg">' + [['out', 'مصروف'], ['in', 'دخل']].map(k => `<button data-act="recmode" data-v="${k[0]}" aria-pressed="${f.mode === k[0]}">${k[1]}</button>`).join('') + '</div>' + field('rname', 'الاسم', r && r.name, 'مثلًا: النت', 'maxlength="80"') + field('ramt', 'المبلغ', r && r.amount, '0', 'inputmode="decimal"') + field('rday', 'بيتسجل يوم كام في الشهر', r ? r.day : 1, '1', 'inputmode="numeric"') + `<span class="lab">البند</span><div class="chips" id="chips">${chips(f.mode, f.cat)}</div>` + (r ? '<button class="btn del wide" data-act="delrec">امسح</button><p class="hint">المسح مش بيشيل اللي اتسجل قبل كده.</p>' : '<p class="hint">هتتسجل لوحدها لما تفتح الأبلكيشن بعد المعاد.</p>');
    open(r ? 'تعديل' : 'حاجة ثابتة', b, () => {
      const name = $('#rname').value.trim(), amount = L.parseAmount($('#ramt').value), day = Math.round(L.parseAmount($('#rday').value));
      if (!name || !amount) return toast('اكتب الاسم والمبلغ.');
      if (day < 1 || day > 31) return toast('اليوم لازم يكون من 1 لـ 31.');
      const v = { name, amount, day, type: f.mode, cat: f.cat || L.guessCat(name, catsFor(f.mode)) || (f.mode === 'in' ? 'otherin' : 'other') };
      if (r) { if (r.day !== day) { const s = L.recurringStart(day, today()); if (s > r.last) r.last = s; } Object.assign(r, v); }
      else st.recurring.push(Object.assign({ id: uid(), last: L.recurringStart(day, today()) }, v));
      L.applyRecurring(st, today()); save(); close(); settings(); toast('اتحفظ.');
    });
  }

  function searchSheet() {
    open('بحث', '<input id="s" placeholder="كلمة أو مبلغ" aria-label="بحث" autocomplete="off"><div id="res" style="margin-top:12px"></div>', null);
    $('#s').focus();
  }
  function doSearch() {
    const q = L.norm($('#s').value);
    if (!q) { $('#res').innerHTML = ''; return; }
    const r = st.entries.filter(e => L.norm(e.note + ' ' + L.catOf(st, e.cat).name).includes(q) || String(e.amount) === q);
    const recent = r.slice().sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 100);
    $('#res').innerHTML = r.length ? `<p class="soft">${r.length} نتيجة، مصاريفها ${num(L.sum(L.outs(r)))}</p>` + entryList(recent, today(), true) : '<div class="empty"><b>مفيش نتايج</b>جرّب كلمة تانية.</div>';
  }

  /* ---------- ملفات ---------- */
  async function give(name, type, text) {
    const file = new File([text], name, { type }); // نص أو صورة
    if (isIos() && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return true;
  }
  // التجهيز قبل الدوسة، لأن الأيفون بيرفض المشاركة لو استنت
  let bk = null;
  async function prepBackup() {
    bk = null; const ph = {}, src = JSON.stringify(st);
    for (const e of st.entries) if (e.photo) { try { const b = await photos.get(e.photo); if (b) ph[e.photo] = await toData(b); } catch (x) { /* من غيرها */ } }
    bk = { src, text: JSON.stringify(Object.assign(JSON.parse(src), { photos: ph })) };
  }
  async function backup() {
    if (!bk || bk.src !== JSON.stringify(st)) await prepBackup();
    if (await give('masareefi-' + today() + '.json', 'application/json', bk.text)) {
      st.lastBackup = today(); save(); if (sh) settings(); else render(); toast('النسخة جاهزة.');
    }
  }
  let picker;
  function restore() {
    const i = picker = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      let s = null, raw = {};
      try { raw = JSON.parse(await i.files[0].text()); s = L.clean(raw); } catch (e) { /* تحت */ }
      if (!s) return toast('الملف ده مش نسخة احتياطية من مصاريفي.');
      if (!confirm('النسخة فيها ' + s.entries.length + ' عملية، وهتحل محل ' + st.entries.length + ' عملية موجودة دلوقتي. تكمل؟')) return;
      let lost = 0;
      for (const e of s.entries) { const p = e.photo && raw.photos && raw.photos[e.photo]; if (typeof p === 'string' && p.startsWith('data:image/jpeg;base64,')) { try { await photos.put(e.photo, fromData(p)); } catch (x) { lost++; } } }
      st = s; L.applyRecurring(st, today()); save(); close(); toast(lost ? 'رجّعت النسخة، بس ' + lost + ' صورة مرجعتش.' : 'رجّعت النسخة.');
    };
    i.click();
  }

  let tt;
  function toast(msg, undo, ms) {
    const el = $('#toast'); el.textContent = msg;
    if (undo) { const b = document.createElement('button'); b.textContent = 'رجّعها'; b.onclick = () => { undo(); el.classList.remove('on'); }; el.append(b); }
    el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), ms || (undo ? 6000 : 3200));
  }
  function ask(q) {
    q = q.trim(); if (!q) return;
    const ln = !/كام|مين|[؟?]/.test(q) && L.parseLoan(q, st, today());
    if (ln) { ui.chat.push({ me: 1, t: q }); render(); return loanSheet('', ln); }
    const a = L.answer(q, st, today());
    ui.chat.push({ me: 1, t: q });
    if (!a.drafts) ui.chat.push(a);
    render();
    if (a.drafts) review(a.drafts);
    else window.scrollTo(0, document.body.scrollHeight);
  }

  /* ---------- الأوامر ---------- */
  const acts = {
    track(v) { ui.track = v; render(); },
    limits: limitsSheet,
    loan(v) { loanSheet(v); }, goal(v) { goalSheet(v); },
    ldir(v, el) { f.mode = v; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
    gsave() { moveGoal(1); }, gtake() { moveGoal(-1); },
    gbuy() {
      const g = st.goals.find(x => x.id === sh.ref), i = L.goalInfo(st, g, today());
      if (!confirm('هسجل ' + L.egp(i.saved) + ' مصروف «' + g.name + '» وأقفل الهدف. تمام؟')) return;
      const e = { id: uid(), type: 'out', amount: i.saved, cat: L.guessCat(g.name, L.outCats(st)) || 'other', note: g.name, date: today(), ts: Date.now() };
      st.entries.push(e); st.goals = st.goals.filter(x => x !== g); st.moves = st.moves.filter(m => m.ref !== g.id); done('مبروك عليك!', null, [e]);
    },
    delgoal() {
      const g = st.goals.find(x => x.id === sh.ref);
      if (!confirm('تمسح «' + g.name + '»؟ اللي حوّشته هيرجع للي معاك.')) return;
      st.goals = st.goals.filter(x => x !== g); st.moves = st.moves.filter(m => m.ref !== g.id); done('اتمسح.');
    },
    delloan() {
      const l = st.loans.find(x => x.id === sh.ref);
      if (!confirm('تمسح السلفة دي وسدادها؟ لو خلصت، سيبها وهتفضل مكتوبة «خالص».')) return;
      st.loans = st.loans.filter(x => x !== l); st.moves = st.moves.filter(m => m.ref !== l.id); done('اتمسحت.');
    },
    delmove(v) { const m = st.moves.find(x => x.id === v), re = sh.redo, id = sh.ref; st.moves = st.moves.filter(x => x !== m); save(); re(id); toast('اتشالت.', () => { st.moves.push(m); save(); if (sh && sh.ref === id) re(id); else if (!sh) render(); }); },
    pickphoto() { $('#pfile').click(); },
    nophoto() { grab(); f.blob = null; f.photo = null; const y = $('#sheet').scrollTop; drawEntry(); $('#sheet').scrollTop = y; },
    zoom() { $('#pimg').classList.toggle('full'); },
    summary(v) { summarySheet(Math.min(0, +v), sh && sh.hide); }, sumhide(v) { summarySheet(sh.off, !!v); },
    sharesum() { if (sumBlob) give('masareefi-' + L.range('month', sh.off, today()).from.slice(0, 7) + '.png', 'image/png', sumBlob); },
    gate(v) { ui.email = $('#em').value; ui.gate = v; render(); },
    skip() { if (me()) ui.relog = false; else localStorage.setItem('masareefi-skip', '1'); render(); },
    relog() { ui.relog = true; ui.gate = 'in'; render(); },
    tosignin() { localStorage.removeItem('masareefi-skip'); ui.gate = 'in'; close(); window.scrollTo(0, 0); },
    signout() { signOut(); },
    tab(v) { ui.tab = v; render(); window.scrollTo(0, 0); },
    kind(v) { ui.kind = v; ui.off = 0; ui.cat = null; render(); },
    off(v) { ui.off = Math.min(0, ui.off + +v); ui.cat = null; render(); },
    cat(v) { ui.cat = ui.cat === v ? null : v || null; render(); },
    month(v) { ui.month = +v; render(); },
    add(v) { entrySheet({ mode: v }); },
    edit(v) { const e = st.entries.find(x => x.id === v); if (e) entrySheet({ id: e.id, mode: e.type, amount: String(e.amount), cat: e.cat, note: e.note, date: e.date, photo: e.photo }); },
    mode(v) { grab(); if (f.mode !== v) f.cat = null; f.mode = v; drawEntry(); },
    pick(v) { f.cat = f.cat === v ? null : v; f.touched = true; $('#chips').innerHTML = chips(f.mode, f.cat); },
    recmode(v, el) { f.mode = v; f.cat = null; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); $('#chips').innerHTML = chips(v, null); },
    async clip() { try { $('#bank').value = await navigator.clipboard.readText(); readBank(); } catch (e) { $('#bank').focus(); toast('دوس مطوّل في الخانة واختار «لصق».'); } },
    drop(v) { syncDrafts(); drafts.splice(+v, 1); if (drafts.length) review(drafts); else close(); },
    del() {
      const i = st.entries.findIndex(e => e.id === f.id); if (i < 0) return close();
      const e = st.entries.splice(i, 1)[0]; save(); close();
      if (e.photo) dropPhoto(e.photo);
      toast('اتمسحت.', () => { st.entries.push(e); save(); render(); });
    },
    client(v) { clientSheet(v); },
    delclient() {
      const id = sh.client, c = st.clients.find(x => x.id === id);
      if (!c || !confirm('تمسح ' + c.name + '؟ الدفعات اللي دفعها هتفضل في دخلك.')) return;
      st.clients = st.clients.filter(x => x.id !== id); st.entries.forEach(e => { if (e.clientId === id) delete e.clientId; });
      done('اتمسح.');
    },
    settings, backup, restore,
    savebasic() {
      const o = $('#opening').value; st.budget = L.parseAmount($('#budget').value); st.opening = L.parseAmount(o) * (/^\s*[-−]/.test(o) ? -1 : 1);
      if (save()) toast('اتحفظ.');
    },
    rec(v) { recSheet(v); },
    delrec() { st.recurring = st.recurring.filter(r => r.id !== f.rec); save(); close(); settings(); toast('اتمسحت.'); },
    delcat(v) {
      const n = st.entries.filter(e => e.cat === v).length;
      if (n && !confirm(n + ' عملية في البند ده هتتنقل لـ «حاجات تانية». تكمل؟')) return;
      st.entries.concat(st.recurring).forEach(e => { if (e.cat === v) e.cat = 'other'; }); st.cats = st.cats.filter(c => c.id !== v); st.limits = st.limits.filter(l => l.id !== v); save(); settings();
    },
    csv() { give('masareefi-' + today() + '.csv', 'text/csv', L.csv(st)); },
    search: searchSheet,
    askq(v) { ask(v); },
    close, ok() { if (sh && sh.ok) sh.ok(); }
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]');
    if (b && !b.disabled) acts[b.dataset.act](b.dataset.v, b);
  });
  document.addEventListener('submit', ev => {
    ev.preventDefault();
    const k = ev.target.dataset.form;
    if (k === 'auth') auth();
    if (k === 'newpw') {
      const v = $('#newpw').value;
      if (v.length < 8) return toast('الباسورد لازم يكون 8 حروف على الأقل.');
      cloud.setPassword(v).then(() => { if ($('#newpw')) $('#newpw').value = ''; toast('الباسورد اتغير.'); }, e => toast(errText(e)));
    }
    if (k === 'ask') ask($('#q').value);
    if (k === 'quick') quick();
    if (k === 'pay') {
      const c = st.clients.find(x => x.id === sh.client), a = L.parseAmount($('#pay').value);
      if (!a) return toast('اكتب المبلغ اللي دفعه.');
      st.entries.push({ id: uid(), type: 'in', amount: a, cat: 'client', note: c.name + (c.work ? ' · ' + c.work : ''), date: today(), ts: Date.now(), clientId: c.id });
      done('سجلت ' + L.egp(a) + ' من ' + c.name + '.');
    }
    if (k === 'repay') {
      const l = st.loans.find(x => x.id === sh.ref), a = L.parseAmount($('#repay').value), left = L.loanInfo(st, l).left;
      if (!a) return toast('اكتب المبلغ.');
      if (a > left) return toast('الفاضل ' + L.egp(left) + ' بس.');
      if (addMove(l.id, a)) { loanSheet(l.id); toast(a === left ? 'خالص.' : 'فاضل ' + L.egp(left - a) + '.'); }
    }
    if (k === 'cat') {
      const n = $('#newcat').value.trim(); if (!n) return;
      if (L.outCats(st).some(c => L.norm(c.name) === L.norm(n))) return toast('البند ده موجود.');
      st.cats.push({ id: 'c' + uid(), name: n, icon: '🏷️', kw: '' }); save(); settings();
    }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id === 's') doSearch();
    if (/^g(?:target|months)$/.test(ev.target.id)) goalCalc();
    if (ev.target.id === 'note' && !f.touched && !f.id) { f.cat = L.guessCat(ev.target.value, catsFor(f.mode)); $('#chips').innerHTML = chips(f.mode, f.cat); }
  });
  document.addEventListener('change', async ev => {
    if (ev.target.id !== 'pfile' || !ev.target.files[0]) return;
    const cur = f;
    try {
      const b = await shrink(ev.target.files[0]);
      if (f !== cur || !$('#pfile')) return;
      grab(); f.blob = b; const y = $('#sheet').scrollTop; drawEntry(); $('#sheet').scrollTop = y;
    } catch (e) { toast('مقدرتش أفتح الصورة دي. جرّب صورة تانية.'); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sh) close(); });

  function wake() { if (L.applyRecurring(st, today())) save(); if (!sh && ui.tab !== 'ask' && !gate() && !ui.relog) render(); sync(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('online', () => sync());
  setInterval(() => { if (!document.hidden) sync(); }, 60000);
  window.addEventListener('storage', e => {
    if (e.key === 'masareefi-session' && keyFor(me()) !== KEY) return location.reload(); if (e.key === KEY) { st = load(); if (!sh) render(); } });

  if (L.applyRecurring(st, today())) save();
  render(); sync();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
