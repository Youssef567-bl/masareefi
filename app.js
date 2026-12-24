(function () {
  'use strict';
  const L = window.Logic, catIcon = window.catIcon, KEY = 'masareefi-v1';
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
    try { localStorage.setItem(KEY, JSON.stringify(st)); saveOk = true; }
    catch (e) { saveOk = false; toast('الحفظ فشل. اعمل نسخة احتياطية من الإعدادات دلوقتي.'); }
    return saveOk;
  }

  const ui = { tab: 'home', kind: 'day', off: 0, cat: null, month: 0, chat: [] };
  let sh = null; // الشاشة المفتوحة فوق

  /* ---------- الشاشات ---------- */
  function render() {
    const t = today();
    $('#view').innerHTML = { home: vHome, stats: vStats, ask: vAsk, clients: vClients }[ui.tab](t);
    const tab = (id, ic, n) => `<button data-act="tab" data-v="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}>${ic}${n}</button>`;
    $('#tabs').innerHTML = '<div>' + tab('home', I.home, 'الرئيسية') + tab('stats', I.chart, 'المقارنة') +
      `<button class="plus" data-act="add" data-v="out" aria-label="سجّل مصروف"><span>${I.plus}</span></button>` +
      tab('ask', I.ask, 'اسأل') + tab('clients', I.people, 'العملاء') + '</div>';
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
    if (st.entries.length >= 20 && (!st.lastBackup || L.addDays(st.lastBackup, 30) < t)) h += `<div class="card pad between"><span class="soft">بقالك كتير من غير نسخة احتياطية</span><button class="btn alt" data-act="backup">اعمل نسخة</button></div>`;
    if (!es.length) return h + `<div class="empty" style="padding-top:36px"><b>مفيش حاجة متسجلة</b>${ui.off === 0 ? 'دوس على + وسجّل صرفت كام وفي إيه.' : 'جرّب يوم أو شهر تاني.'}</div>`;
    if (cats.length) h += '<h2>صرفتهم في إيه</h2><div class="card">' + cats.map(c => {
      const k = L.catOf(st, c.id);
      return `<button class="row" data-act="cat" data-v="${esc(c.id)}" aria-pressed="${ui.cat === c.id}"><span class="em">${catIcon(k.id)}</span><span class="mid"><span class="between"><span>${esc(k.name)}</span>${num(c.total)}</span><span class="track"><i style="width:${c.total / max * 100}%"></i></span></span></button>`;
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
      return `<button class="row" data-act="edit" data-v="${esc(e.id)}"><span class="em">${catIcon(k.id)}</span><span class="mid"><span>${esc(e.note || k.name)}</span>${e.note ? `<span class="soft">${esc(k.name)}</span>` : ''}</span><span class="${e.type === 'in' ? 'in' : ''}">${e.type === 'in' ? '<bdi class="n">+' + L.fmt(e.amount) + '</bdi>' : num(e.amount)}</span></button>`;
    }).join('') + '</div>').join('');
  }

  function vStats(t) {
    const ms = [-5, -4, -3, -2, -1, 0].map(o => { const r = L.range('month', o, t), es = L.inRange(st.entries, r); return { o, name: L.MONTHS[+r.from.slice(5, 7) - 1], out: L.sum(L.outs(es)), inc: L.sum(L.ins(es)), cats: L.byCat(L.outs(es)) }; });
    let h = head('المقارنة');
    if (!ms.some(m => m.out || m.inc)) return h + '<div class="card empty"><b>لسه بدري على المقارنة</b>سجّل مصاريفك، وهنا هتشوف كل شهر جنب اللي قبله.</div>';
    const max = Math.max(...ms.map(m => m.out), 1), cur = ms.find(m => m.o === ui.month) || ms[5], i = ms.indexOf(cur), prev = i ? ms[i - 1] : null;
    h += '<h2 style="margin-top:0">صرفك في آخر 6 شهور</h2><div class="card chart">' + ms.map(m => `<button data-act="month" data-v="${m.o}" aria-pressed="${m === cur}" aria-label="${m.name} ${L.fmt(m.out)} جنيه">${m.out ? '<bdi class="n">' + (m.out >= 10000 ? L.fmt(Math.round(m.out / 100) / 10) + 'k' : L.fmt(Math.round(m.out))) + '</bdi>' : ''}<i style="height:${m.out / max * 130}px"></i><span>${m.name}</span></button>`).join('') + '</div>';
    const net = cur.inc - cur.out;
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

  function vClients() {
    const cs = st.clients.map(c => ({ c, i: L.clientInfo(st, c) })).sort((a, b) => b.i.left - a.i.left);
    const left = cs.reduce((s, x) => s + x.i.left, 0);
    let h = head('العملاء', `<button class="icon" data-act="client" data-v="" aria-label="ضيف عميل">${I.plus}</button>`);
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
    if (f.id) b += '<button class="btn del wide" data-act="del">امسح</button>';
    open(f.id ? 'تعديل' : inn ? 'إضافة فلوس' : 'مصروف جديد', b, saveEntry);
  }
  function grab() { if ($('#amt')) { f.amount = $('#amt').value; f.note = $('#note').value; f.date = $('#date').value || today(); } }
  function saveEntry() {
    if ($('#quick') && $('#quick').value.trim() && !$('#amt').value.trim()) return quick();
    grab();
    const amount = L.parseAmount(f.amount);
    if (!amount) { toast('اكتب المبلغ الأول.'); $('#amt').focus(); return; }
    const note = f.note.trim(), cat = f.cat || L.guessCat(note, catsFor(f.mode)) || (f.mode === 'in' ? 'otherin' : 'other');
    const e = f.id && st.entries.find(z => z.id === f.id);
    if (e) { Object.assign(e, { type: f.mode, amount, cat, note, date: f.date }); if (e.type === 'out') delete e.clientId; }
    else st.entries.push({ id: uid(), type: f.mode, amount, cat, note, date: f.date, ts: Date.now() });
    done(e ? 'اتعدل.' : f.mode === 'in' ? 'ضفت ' + L.egp(amount) + '.' : 'سجلت ' + L.egp(amount) + '.', f.date);
  }
  function done(msg, date) {
    const ok = save(); close();
    if (!ok) return;
    const r = L.range(ui.kind, ui.off, today());
    toast(msg + (date && ui.tab === 'home' && (date < r.from || date > r.to) ? ' هتلاقيه في ' + L.dayLabel(date, today()) + '.' : ''));
  }
  function quick() {
    const v = $('#quick').value;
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
      done('سجلت ' + (drafts.length === 1 ? L.egp(L.parseAmount(drafts[0].amount)) : drafts.length + ' حاجات') + '.', drafts[0].date);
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

  function settings() {
    const link = (a, n, v) => `<button class="row" data-act="${a}"><span class="mid">${n}</span><span class="soft">${v || ''}</span></button>`;
    let b = '<h2 style="margin-top:0">الأساسيات</h2><div class="card pad">' + field('budget', 'ميزانية الشهر', st.budget || '', 'سيبها فاضية لو مش عايز', 'inputmode="decimal"').replace('<label ', '<label style="margin-top:0" ') +
      field('opening', 'كان معاك كام قبل ما تبدأ تسجل', st.opening || '', '0', 'inputmode="decimal"') + '<button class="btn wide" data-act="savebasic">احفظ</button></div>';
    b += '<h2>حاجات ثابتة كل شهر</h2><div class="card">' + st.recurring.map(r => `<button class="row" data-act="rec" data-v="${esc(r.id)}"><span class="mid"><span>${esc(r.name)}</span><span class="soft">${r.type === 'in' ? 'دخل' : 'مصروف'} · يوم ${r.day}</span></span>${num(r.amount)}</button>`).join('') + '<button class="row" data-act="rec" data-v=""><span class="mid" style="color:var(--main)">ضيف حاجة ثابتة</span></button></div>';
    b += '<h2>بنود خاصة بيك</h2><div class="card">' + st.cats.map(c => `<div class="row"><span class="em">${catIcon(c.id)}</span><span class="mid">${esc(c.name)}</span><button class="bad" style="min-height:44px" data-act="delcat" data-v="${esc(c.id)}">شيله</button></div>`).join('') + '<form class="pad" data-form="cat" style="display:flex;gap:8px"><input id="newcat" aria-label="اسم البند" placeholder="اسم البند" maxlength="40"><button class="btn alt">ضيف</button></form></div>';
    b += '<h2>الداتا</h2><div class="card">' + link('csv', 'تصدير لـ Excel') + link('backup', 'نسخة احتياطية', st.lastBackup ? 'آخر واحدة ' + esc(L.dayLabel(st.lastBackup, today())) : 'مفيش') + link('restore', 'استرجاع نسخة') + '</div><p class="hint">كل حاجة متسجلة على الموبايل ده بس. لو مسحت الأبلكيشن هتتمسح، فاعمل نسخة كل شهر واحفظها في Files.</p>';
    open('الإعدادات', b, null);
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
    const file = new File([text], name, { type });
    if (isIos() && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return true;
  }
  async function backup() {
    if (await give('masareefi-' + today() + '.json', 'application/json', JSON.stringify(st))) {
      st.lastBackup = today(); save(); if (sh) settings(); else render(); toast('النسخة جاهزة.');
    }
  }
  function restore() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      let s = null;
      try { s = L.clean(JSON.parse(await i.files[0].text())); } catch (e) { /* تحت */ }
      if (!s) return toast('الملف ده مش نسخة احتياطية من مصاريفي.');
      if (!confirm('النسخة فيها ' + s.entries.length + ' عملية، وهتحل محل ' + st.entries.length + ' عملية موجودة دلوقتي. تكمل؟')) return;
      st = s; L.applyRecurring(st, today()); save(); close(); toast('رجّعت النسخة.');
    };
    i.click();
  }

  let tt;
  function toast(msg, undo) {
    const el = $('#toast'); el.textContent = msg;
    if (undo) { const b = document.createElement('button'); b.textContent = 'رجّعها'; b.onclick = () => { undo(); el.classList.remove('on'); }; el.append(b); }
    el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), undo ? 6000 : 3200);
  }
  function ask(q) {
    q = q.trim(); if (!q) return;
    const a = L.answer(q, st, today());
    ui.chat.push({ me: 1, t: q });
    if (!a.drafts) ui.chat.push(a);
    render();
    if (a.drafts) review(a.drafts);
    else window.scrollTo(0, document.body.scrollHeight);
  }

  /* ---------- الأوامر ---------- */
  const acts = {
    tab(v) { ui.tab = v; render(); window.scrollTo(0, 0); },
    kind(v) { ui.kind = v; ui.off = 0; ui.cat = null; render(); },
    off(v) { ui.off = Math.min(0, ui.off + +v); ui.cat = null; render(); },
    cat(v) { ui.cat = ui.cat === v ? null : v || null; render(); },
    month(v) { ui.month = +v; render(); },
    add(v) { entrySheet({ mode: v }); },
    edit(v) { const e = st.entries.find(x => x.id === v); if (e) entrySheet({ id: e.id, mode: e.type, amount: String(e.amount), cat: e.cat, note: e.note, date: e.date }); },
    mode(v) { grab(); if (f.mode !== v) f.cat = null; f.mode = v; drawEntry(); },
    pick(v) { f.cat = f.cat === v ? null : v; f.touched = true; $('#chips').innerHTML = chips(f.mode, f.cat); },
    recmode(v, el) { f.mode = v; f.cat = null; el.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); $('#chips').innerHTML = chips(v, null); },
    async clip() { try { $('#bank').value = await navigator.clipboard.readText(); readBank(); } catch (e) { $('#bank').focus(); toast('دوس مطوّل في الخانة واختار «لصق».'); } },
    drop(v) { syncDrafts(); drafts.splice(+v, 1); if (drafts.length) review(drafts); else close(); },
    del() {
      const i = st.entries.findIndex(e => e.id === f.id); if (i < 0) return close();
      const e = st.entries.splice(i, 1)[0]; save(); close();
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
      st.entries.concat(st.recurring).forEach(e => { if (e.cat === v) e.cat = 'other'; }); st.cats = st.cats.filter(c => c.id !== v); save(); settings();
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
    if (k === 'ask') ask($('#q').value);
    if (k === 'quick') quick();
    if (k === 'pay') {
      const c = st.clients.find(x => x.id === sh.client), a = L.parseAmount($('#pay').value);
      if (!a) return toast('اكتب المبلغ اللي دفعه.');
      st.entries.push({ id: uid(), type: 'in', amount: a, cat: 'client', note: c.name + (c.work ? ' · ' + c.work : ''), date: today(), ts: Date.now(), clientId: c.id });
      done('سجلت ' + L.egp(a) + ' من ' + c.name + '.');
    }
    if (k === 'cat') {
      const n = $('#newcat').value.trim(); if (!n) return;
      if (L.outCats(st).some(c => L.norm(c.name) === L.norm(n))) return toast('البند ده موجود.');
      st.cats.push({ id: 'c' + uid(), name: n, icon: '🏷️', kw: '' }); save(); settings();
    }
  });
  document.addEventListener('input', ev => {
    if (ev.target.id === 's') doSearch();
    if (ev.target.id === 'note' && !f.touched && !f.id) { f.cat = L.guessCat(ev.target.value, catsFor(f.mode)); $('#chips').innerHTML = chips(f.mode, f.cat); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && sh) close(); });

  function wake() { if (L.applyRecurring(st, today())) save(); if (!sh && ui.tab !== 'ask') render(); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  window.addEventListener('storage', e => { if (e.key === KEY) { st = load(); if (!sh) render(); } });

  if (L.applyRecurring(st, today())) save();
  render();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
