/* الحسابات والفهم: من غير أي واجهة، عشان يتجرب لوحده */
(function (root) {
  'use strict';

  const DEFAULT_CATS = [
    { id: 'food', name: 'أكل وشرب', icon: '🍽️', kw: 'اكل شرب فطار غدا عشا قهوه شاي كافيه مطعم سوبرماركت بقاله خضار فاكهه لحمه فراخ عيش بيتزا كشري شاورما سندوتش سناكس عصير مايه حلويات طلبات فول طعميه' },
    { id: 'transport', name: 'مواصلات', icon: '🚕', kw: 'مواصلات اوبر كريم تاكسي مترو ميكروباص اتوبيس بنزين عربيه توكتوك قطر سويفل اندرايف باركينج جراج' },
    { id: 'home', name: 'بيت وفواتير', icon: '🏠', kw: 'بيت فاتوره فواتير كهربا غاز ايجار نت انترنت رصيد باقه شحن موبايل تليفون منظفات صيانه سباك نجار' },
    { id: 'subs', name: 'اشتراكات وبرامج', icon: '💻', kw: 'اشتراك اشتراكات برنامج برامج كلود claude capcut كابكات adobe ادوبي نتفليكس netflix spotify سبوتيفاي يوتيوب chatgpt higgsfield' },
    { id: 'work', name: 'شغل ومعدات', icon: '🎬', kw: 'شغل معدات كاميرا عدسه مايك اضاءه لابتوب هارد رام شاحن كابل سماعه مونتاج' },
    { id: 'clothes', name: 'لبس وعناية', icon: '👕', kw: 'لبس قميص بنطلون تيشرت جزمه كوتشي جاكت حلاق حلاقه برفان شامبو' },
    { id: 'health', name: 'صحة', icon: '💊', kw: 'صحه دكتور دوا ادويه علاج صيدليه تحاليل اشعه مستشفي جيم اسنان' },
    { id: 'fun', name: 'خروجات', icon: '🎮', kw: 'خروجه خروجات خروج سينما لعب بلايستيشن سفر رحله بلياردو مصيف' },
    { id: 'family', name: 'أهل وهدايا', icon: '🎁', kw: 'اهل ماما بابا اخويا اختي هديه هدايا عيله صدقه عيديه فرح جمعيه' },
    { id: 'other', name: 'حاجات تانية', icon: '📦', kw: '' }
  ];
  const INCOME_CATS = [
    { id: 'client', name: 'شغل عملاء', icon: '🎬', kw: 'عميل عملاء مونتاج فيديو ريل شغل' },
    { id: 'salary', name: 'مرتب', icon: '🏫', kw: 'مرتب راتب مدرسه قبض' },
    { id: 'otherin', name: 'دخل تاني', icon: '💰', kw: '' }
  ];

  const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const DAYS = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];

  /* ---------- نص وأرقام ---------- */
  function latinDigits(s) {
    return String(s)
      .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660)
      .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0)
      .replace(/٫/g, '.').replace(/٬/g, ',');
  }
  function norm(s) {
    return latinDigits(s).toLowerCase()
      .replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, '')
      .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
      .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
      .replace(/[؟?!،,؛;:"'()«»]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function parseAmount(s) {
    let t = latinDigits(s).replace(/[^\d.,]/g, '');
    if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.');
    t = t.replace(/,/g, '');
    if (!/^\d*\.?\d*$/.test(t)) return 0;
    const n = parseFloat(t);
    return isFinite(n) && n > 0 && n < 1e9 ? Math.round(n * 100) / 100 : 0;
  }
  function fmt(n) {
    return (Math.round(n * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  const egp = n => fmt(n) + ' جنيه';

  /* ---------- تواريخ (محلية، من غير UTC) ---------- */
  const p2 = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
  const fromIso = s => { const a = s.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]); };
  const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const monthEnd = (y, m) => new Date(y, m + 1, 0).getDate();
  const daysBetween = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5);

  // الأسبوع بيبدأ السبت
  function range(kind, off, today) {
    const d = fromIso(today);
    if (kind === 'day') { const x = addDays(today, off); return { from: x, to: x }; }
    if (kind === 'week') {
      const from = addDays(today, -((d.getDay() + 1) % 7) + off * 7);
      return { from, to: addDays(from, 6) };
    }
    if (kind === 'year') { const y = d.getFullYear() + off; return { from: y + '-01-01', to: y + '-12-31' }; }
    const m = new Date(d.getFullYear(), d.getMonth() + off, 1);
    return { from: iso(m), to: iso(new Date(m.getFullYear(), m.getMonth() + 1, 0)) };
  }
  function dayLabel(s, today) {
    if (s === today) return 'النهارده';
    if (s === addDays(today, -1)) return 'امبارح';
    const d = fromIso(s);
    const y = d.getFullYear() !== fromIso(today).getFullYear() ? ' ' + d.getFullYear() : '';
    return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + y;
  }
  function rangeLabel(kind, off, today) {
    const r = range(kind, off, today), a = fromIso(r.from), b = fromIso(r.to);
    if (kind === 'day') return dayLabel(r.from, today);
    if (kind === 'month') return off === 0 ? 'الشهر ده' : MONTHS[a.getMonth()] + (a.getFullYear() !== fromIso(today).getFullYear() ? ' ' + a.getFullYear() : '');
    if (kind === 'week') {
      if (off === 0) return 'الأسبوع ده';
      if (off === -1) return 'الأسبوع اللي فات';
      return a.getDate() + ' ' + MONTHS[a.getMonth()] + ' لـ ' + b.getDate() + ' ' + MONTHS[b.getMonth()];
    }
    return String(a.getFullYear());
  }

  /* ---------- تجميع ---------- */
  const sum = a => Math.round(a.reduce((t, e) => t + e.amount, 0) * 100) / 100;
  const inRange = (es, r) => es.filter(e => e.date >= r.from && e.date <= r.to);
  const outs = es => es.filter(e => e.type === 'out');
  const ins = es => es.filter(e => e.type === 'in');
  function byCat(es) {
    const m = {};
    es.forEach(e => { m[e.cat] = (m[e.cat] || 0) + e.amount; });
    return Object.keys(m).map(id => ({ id, total: Math.round(m[id] * 100) / 100 })).sort((a, b) => b.total - a.total);
  }
  function catOf(st, id) {
    return allCats(st).find(c => c.id === id) || { id, name: 'حاجات تانية', icon: '📦', kw: '' };
  }
  function allCats(st) { return DEFAULT_CATS.concat(st.cats || [], INCOME_CATS); }
  const outCats = st => {
    const base = DEFAULT_CATS.slice(0, -1);
    return base.concat(st.cats || [], DEFAULT_CATS.slice(-1));
  };
  function budgetInfo(st, today) {
    if (!st.budget) return null;
    const r = range('month', 0, today);
    const month = outs(inRange(st.entries, r)).filter(e => e.date <= today);
    const spent = sum(month), spentToday = sum(month.filter(e => e.date === today));
    const left = daysBetween(today, r.to) + 1;
    const perDay = Math.max(0, (st.budget - (spent - spentToday)) / left);
    return { budget: st.budget, spent, remaining: st.budget - spent, daysLeft: left, perDay: Math.floor(perDay), today: Math.floor(perDay - spentToday), ratio: spent / st.budget };
  }
  function clientInfo(st, c) {
    const paid = sum(st.entries.filter(e => e.clientId === c.id));
    return { paid, left: Math.max(0, Math.round((c.total - paid) * 100) / 100) };
  }

  /* ---------- المصاريف الثابتة ---------- */
  function applyRecurring(st, today) {
    const now = today.slice(0, 7);
    let added = 0;
    (st.recurring || []).forEach(r => {
      let y = +r.last.slice(0, 4), m = +r.last.slice(5, 7); // m = الشهر اللي بعد last (0-based)
      for (let i = 0; i < 60; i++) {
        if (m > 11) { m = 0; y++; }
        const ym = y + '-' + p2(m + 1);
        if (ym > now) break;
        const date = ym + '-' + p2(Math.min(r.day, monthEnd(y, m)));
        if (date > today) break;
        const id = 'r-' + r.id + '-' + ym;
        if (!st.entries.some(e => e.id === id)) {
          st.entries.push({ id, type: r.type, amount: r.amount, cat: r.cat, note: r.name, date, ts: fromIso(date).getTime() });
          added++;
        }
        r.last = ym; m++;
      }
    });
    return added;
  }
  // أول تسجيل يبقى في المعاد الجاي، مش بأثر رجعي
  function recurringStart(day, today) {
    const d = fromIso(today), eff = Math.min(day, monthEnd(d.getFullYear(), d.getMonth()));
    if (eff < d.getDate()) return today.slice(0, 7);
    return iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7);
  }

  /* ---------- فهم الكلام ---------- */
  const strip = w => w.replace(/^(?:وال|بال|فال|كال|لل|ال)(?=.{2,})/, '');
  function wordHit(w, kw) {
    if (w === kw) return true;
    const a = strip(w), b = strip(kw);
    if (a === b) return true;
    return /^[وبلف]/.test(w) && w.length > 3 && strip(w.slice(1)) === b;
  }
  function guessCat(text, cats) {
    const ws = norm(text).split(' ').filter(Boolean);
    let best = null, score = 0;
    cats.forEach(c => {
      const kws = (norm(c.name) + ' ' + norm(c.kw || '')).split(' ').filter(k => k.length > 1 && k !== 'تانيه' && k !== 'حاجات');
      let s = 0;
      ws.forEach(w => { if (kws.some(k => wordHit(w, k))) s++; });
      if (s > score) { score = s; best = c.id; }
    });
    return best;
  }

  const INCOME_RE = /(?:^|\s)و?(?:قبضت|استلمت|كسبت|جالي|جاتلي|دخلي|دخل|مرتب|راتب|حولي|حولولي)(?=\s|$)/;
  const FILL = /^(?:و|انا|صرفت|دفعت|اشتريت|جبت|حاسبت|علي|في|ع|ب|من|جنيه|جنيها|ج|م|egp|النهارده|انهارده|امبارح|قبضت|استلمت|كسبت|جالي|جاتلي|دخلي|دخل|بتاع|بتاعت|كمان|اول|حولي|حولولي)$/;

  function numWords(t) {
    t = ' ' + t + ' ';
    t = t.replace(/(\d+(?:\.\d+)?) ?(?:الاف|تلاف|الف)(?: و ?(نص|ربع))?(?= )/g, (m, n, f) => String(+n * 1000 + (f === 'نص' ? 500 : f === 'ربع' ? 250 : 0)));
    const w = { 'الفين': 2000, 'الف': 1000, 'ميتين': 200, 'تلتميه': 300, 'ربعميه': 400, 'خمسميه': 500, 'ستميه': 600, 'سبعميه': 700, 'تمنميه': 800, 'تسعميه': 900, 'ميه': 100, 'خمسين': 50, 'عشرين': 20, 'عشره': 10, 'خمسه': 5 };
    // «مية» ممكن تكون مياه: ناخدها رقم بس لو مفيش رقم مكتوب جنبها
    Object.keys(w).forEach(k => {
      t = t.replace(new RegExp(' (و|ب)?' + k + '(?: و ?(نص))?(?= )', 'g'), (m, pre, half, at, whole) => {
        if (k === 'ميه' && /\d/.test(whole)) return m;
        return ' ' + (pre === 'و' ? 'و ' : '') + (w[k] + (half ? w[k] / 2 : 0));
      });
    });
    return t.trim();
  }

  // «150 أكل و40 مواصلات امبارح» => مسودات
  function parseEntries(text, st, today) {
    let t = numWords(norm(text));
    t = t.replace(/(^| )([وب])(?=\d)/g, '$1$2 ').replace(/(\d)(?=[^\d.\s])/g, '$1 ').replace(/ \. |\.$/g, ' ');
    const isIn = INCOME_RE.test(' ' + t);
    let date = today;
    if (/اول امبارح/.test(t)) date = addDays(today, -2);
    else if (/امبارح/.test(t)) date = addDays(today, -1);
    const toks = t.split(' ').filter(Boolean);
    const isNum = w => /^\d+(?:\.\d+)?$/.test(w);
    const nums = toks.map((w, i) => isNum(w) ? i : -1).filter(i => i >= 0);
    if (!nums.length) return [];
    const meaningful = a => a.filter(w => !isNum(w) && !FILL.test(w));
    const amountFirst = !meaningful(toks.slice(0, nums[0])).length;
    const cats = isIn ? INCOME_CATS : outCats(st);
    return nums.map((ix, k) => {
      const seg = amountFirst
        ? toks.slice(ix + 1, k + 1 < nums.length ? nums[k + 1] : toks.length)
        : toks.slice(k ? nums[k - 1] + 1 : 0, k === nums.length - 1 ? toks.length : ix);
      const words = meaningful(seg);
      if (words.length) words[0] = words[0].replace(/^[وب](?=ال)/, '');
      const note = original(words.join(' '), text);
      return {
        type: isIn ? 'in' : 'out', amount: parseAmount(toks[ix]),
        cat: guessCat(note, cats) || (isIn ? 'otherin' : 'other'), note, date
      };
    }).filter(e => e.amount > 0);
  }
  // نرجّع الكلمات بإملاء المستخدم الأصلي
  function original(words, text) {
    const raw = latinDigits(text).replace(/[،,؛;:"'()«».؟?!]/g, ' ').split(/\s+/);
    return words.split(' ').map(w => {
      const o = raw.find(r => norm(r) === w || norm(r.replace(/^[\d.]+/, '')) === w);
      return o ? o.replace(/^[\d.]+/, '') : w;
    }).join(' ').trim();
  }

  function findPeriod(q, today) {
    const d = fromIso(today);
    const past = /اللي فات|الماضي|اللي قبل/.test(q);
    let m;
    if (/اول امبارح/.test(q)) return { r: range('day', -2, today), label: 'أول امبارح' };
    if (/امبارح/.test(q)) return { r: range('day', -1, today), label: 'امبارح' };
    if ((m = q.match(/اخر (\d+) ?(?:يوم|ايام)/))) return { r: { from: addDays(today, -(Math.min(+m[1], 3660) - 1)), to: today }, label: 'آخر ' + m[1] + ' يوم' };
    if (/نهارده|(?:^| )اليوم(?: |$)/.test(q)) return { r: range('day', 0, today), label: 'النهارده' };
    if (/اسبوع/.test(q)) return { r: range('week', past ? -1 : 0, today), label: past ? 'الأسبوع اللي فات' : 'الأسبوع ده' };
    let mi = MONTHS.findIndex(x => q.split(' ').some(w => wordHit(w, norm(x))));
    if (mi < 0 && (m = q.match(/شهر (\d{1,2})(?: |$)/)) && +m[1] >= 1 && +m[1] <= 12) mi = +m[1] - 1;
    if (mi >= 0) {
      const y = mi > d.getMonth() ? d.getFullYear() - 1 : d.getFullYear();
      const x = iso(new Date(y, mi, 1));
      return { r: range('month', 0, x), label: 'شهر ' + MONTHS[mi] + (y !== d.getFullYear() ? ' ' + y : '') };
    }
    if (/شهر/.test(q)) return { r: range('month', past ? -1 : 0, today), label: past ? 'الشهر اللي فات' : 'الشهر ده' };
    if (/سنه|السنادي/.test(q)) return { r: range('year', past ? -1 : 0, today), label: past ? 'السنة اللي فاتت' : 'السنة دي' };
    if (/عموما|من الاول|كل اللي/.test(q)) return { r: { from: '0000-01-01', to: '9999-12-31' }, label: 'من أول ما بدأت' };
    return null;
  }

  const STOP = new Set(('انا هو هي ايه اي كام قد قداه اد صرفت صرف بصرف دفعت اشتريت جبت مصاريف مصروف مصاريفي مصروفي حساب حسابات فلوس فلوسي علي في ع من عن و ب ده دي اللي فات فاتت الماضي قبل كده النهارده انهارده اليوم امبارح اول الاسبوع اسبوع الشهر شهر السنه سنه السنادي اخر يوم ايام قولي قول لي ليا كل حاجه حاجات اكتر اكبر اغلي مبلغ اجمالي الاجمالي مجموع المجموع كانت كان يا طب طيب بس لحد دلوقتي عايز اعرف هات وريني جنيه عموما متوسط بتاع بتاعت بتاعي مره كلهم').split(' ').map(norm));
  MONTHS.forEach(m => STOP.add(norm(m)));

  function answer(question, st, today) {
    const q = norm(question);
    const has = re => re.test(q);
    const per = findPeriod(q, today);
    const month = { r: range('month', 0, today), label: 'الشهر ده' };
    const L = (...a) => ({ lines: a.filter(Boolean) });
    if (!q) return L('اكتب سؤالك وأنا أرد من حساباتك.');

    // «صرفت 50 قهوة» جوه السؤال = تسجيل
    if (!has(/كام|قد ايه|اد ايه|\?/) && !has(/شهر \d|اخر \d/) ) {
      const drafts = parseEntries(question, st, today);
      if (drafts.length) return { drafts, lines: ['دي حاجات عايز تسجلها؟'] };
    }
    if (has(/تحويش|حوشت|احوش|الهدف|اهداف/)) {
      if (!st.goals.length) return L('لسه معملتش هدف تحويش. ضيفه من «المتابعة».');
      const g = st.goals.map(x => [x, goalInfo(st, x, today)]);
      return { lines: ['محوّش ' + egp(sum(g.map(x => ({ amount: x[1].saved })))) + '.'].concat(g.filter(x => x[1].left).map(x => x[0].name + ': فاضل ' + egp(x[1].left) + '، يعني ' + egp(x[1].per) + ' في الشهر.')) };
    }
    if (has(/عليا|مديون|استلفت/)) {
      const o = st.loans.filter(l => l.dir === 'owed').map(l => [l.name, loanInfo(st, l).left]).filter(x => x[1]);
      return o.length ? { lines: ['عليك ' + egp(o.reduce((t, x) => t + x[1], 0)) + '.'], rows: o } : L('مفيش عليك سلف متسجلة.');
    }
    if (!st.entries.length && !(st.clients || []).length && !st.loans.length) return L('لسه مفيش حاجة متسجلة. دوس على زرار + وسجّل أول مصروف.');

    if (has(/مين .*(?:عليه|دفع)|عند العمل|العملا|لسه عليه|ليا (?:فلوس|كام)|مستحق|سلف|واخد من/)) {
      const cs = (st.clients || []).map(c => ({ c, i: clientInfo(st, c) })).filter(x => x.i.left > 0).sort((a, b) => b.i.left - a.i.left);
      const ls = st.loans.filter(l => l.dir === 'lent').map(l => [l.name, loanInfo(st, l).left]).filter(x => x[1]);
      const only = has(/سلف|واخد من/), all = (only ? [] : cs.map(x => [x.c.name, x.i.left])).concat(ls);
      if (!all.length) return L('مفيش حد عليه فلوس ليك.');
      const tot = a => a.reduce((t, x) => t + x[1], 0);
      return { lines: ['ليك ' + egp(tot(all)) + (only ? ' سلف.' : ls.length && cs.length ? ': ' + egp(tot(all) - tot(ls)) + ' عند العملاء و' + egp(tot(ls)) + ' سلف.' : ls.length ? ' سلف.' : ' عند العملاء.')], rows: all };
    }
    if (has(/ميزاني|اقدر اصرف|مسموح/)) {
      const lc = outCats(st).find(c => st.limits.some(l => l.id === c.id) && norm(c.name).split(' ').some(k => q.split(' ').some(w => wordHit(w, k.replace(/^و(?=.{3})/, '')))));
      if (lc) { const i = limitInfo(st, lc.id, today); return L('«' + lc.name + '»: صرفت ' + egp(i.spent) + ' من ' + egp(i.amount) + '، ' + (i.left >= 0 ? 'فاضل ' + egp(i.left) : 'عديتها بـ ' + egp(-i.left)) + '.'); }
      const b = budgetInfo(st, today);
      if (!b) return L('لسه محددتش ميزانية. تقدر تحددها من الإعدادات.');
      return L(b.remaining >= 0 ? 'فاضل ' + egp(b.remaining) + ' من ميزانية الشهر.' : 'عديت ميزانية الشهر بـ ' + egp(-b.remaining) + '.',
        b.remaining > 0 && (b.today >= 0 ? 'تقدر تصرف ' + egp(b.today) + ' كمان النهارده.' : 'النهارده عديت نصيب اليوم بـ ' + egp(-b.today) + '.'));
    }
    if (has(/قارن|مقارن|الفرق/)) {
      const a = sum(outs(inRange(st.entries, range('month', 0, today)))), lr = range('month', -1, today);
      const b = sum(outs(inRange(st.entries, lr)));
      const day = +today.slice(8);
      const same = sum(outs(inRange(st.entries, { from: lr.from, to: addDays(lr.from, Math.min(day, +lr.to.slice(8)) - 1) })));
      return L('الشهر ده ' + egp(a) + '، والشهر اللي فات كله ' + egp(b) + '.',
        'لحد نفس اليوم من الشهر اللي فات كنت صارف ' + egp(same) + (a === same ? '، نفس الرقم.' : a > same ? '، يعني زايد ' + egp(a - same) + '.' : '، يعني موفّر ' + egp(same - a) + '.'));
    }

    const p = per || month;
    const es = inRange(st.entries, p.r), o = outs(es), i = ins(es);

    if (has(/ايه الدنيا|الدنيا|ملخص|ايه الاخبار|الوضع/)) {
      if (per) return summary(p.label, o, i, st);
      const t = sum(outs(inRange(st.entries, range('day', 0, today)))), w = sum(outs(inRange(st.entries, range('week', 0, today))));
      const x = summary('الشهر ده', o, i, st), b = budgetInfo(st, today);
      x.lines = ['النهارده صرفت ' + egp(t) + '، والأسبوع ده ' + egp(w) + '.'].concat(x.lines);
      if (b) x.lines.push(b.remaining >= 0 ? 'فاضل ' + egp(b.remaining) + ' من الميزانية.' : 'عديت الميزانية بـ ' + egp(-b.remaining) + '.');
      return x;
    }
    if (has(/معايا كام|كام معايا|رصيدي/) || (!per && has(/فاضل|باقي/))) {
      return L('معاك دلوقتي ' + egp(balance(st, today)) + '.', 'الشهر ده دخلك ' + egp(sum(i)) + ' وصرفت ' + egp(sum(o)) + '.');
    }
    if (has(/فاضل|باقي|وفرت/)) {
      const n = sum(i) - sum(o);
      return L(p.label + ': دخلك ' + egp(sum(i)) + ' وصرفت ' + egp(sum(o)) + '.', n >= 0 ? 'فاضل معاك ' + egp(n) + '.' : 'صارف أكتر من دخلك بـ ' + egp(-n) + '.');
    }
    if (has(/دخل|كسبت|قبضت|جالي|استلمت|مرتب/)) {
      const only = has(/مرتب/) ? i.filter(e => e.cat === 'salary') : i;
      return { lines: [(has(/مرتب/) ? 'المرتب ' : 'دخلك ') + p.label + ': ' + egp(sum(only)) + '.'], rows: byCat(only).map(c => [catOf(st, c.id).name, c.total]) };
    }
    if (has(/متوسط/)) {
      const end = p.r.to < today ? p.r.to : today;
      const first = o.reduce((m, e) => e.date < m ? e.date : m, end);
      const n = daysBetween(first, end) + 1;
      return L('متوسط صرفك ' + p.label + ': ' + egp(sum(o) / n) + ' في اليوم.');
    }
    if (has(/اغلي|اكبر (?:مبلغ|مصروف|حاجه)/)) {
      if (!o.length) return L('مفيش مصاريف متسجلة ' + p.label + '.');
      const m = o.reduce((a, b) => b.amount > a.amount ? b : a);
      return L('أكبر مصروف ' + p.label + ': ' + egp(m.amount) + ' (' + (m.note || catOf(st, m.cat).name) + ')، ' + dayLabel(m.date, today) + '.');
    }
    if (has(/اكتر|في ايه|علي ايه|فين/)) return summary(p.label, o, i, st);

    // نوع معين، أو كلمة من الملاحظات
    const words = q.split(' ').filter(w => w && !STOP.has(w) && !/^\d/.test(w));
    if (words.length) {
      const cats = outCats(st);
      const named = cats.find(c => norm(c.name).split(' ').some(k => k !== 'تانيه' && k !== 'حاجات' && words.some(w => wordHit(w, k.replace(/^و(?=.{3})/, '')) || wordHit(w, k))));
      const noteHit = o.filter(e => { const n = norm(e.note || '').split(' '); return words.some(w => n.some(k => wordHit(w, k) || wordHit(k, w))); });
      const kwId = named ? named.id : (noteHit.length ? null : guessCat(words.join(' '), cats));
      if (kwId) {
        const f = o.filter(e => e.cat === kwId), c = catOf(st, kwId);
        if (!f.length) return L('مفيش حاجة متسجلة في «' + c.name + '» ' + p.label + '.');
        return { lines: ['صرفت ' + egp(sum(f)) + ' في «' + c.name + '» ' + p.label + '.'], rows: topNotes(f) };
      }
      if (noteHit.length) return { lines: ['صرفت ' + egp(sum(noteHit)) + ' ' + p.label + ' على «' + original(words.join(' '), question) + '».'], rows: noteHit.slice().sort((a, b) => b.date < a.date ? -1 : 1).slice(0, 6).map(e => [(e.note || '') + ' · ' + dayLabel(e.date, today), e.amount]) };
      if (!per && !has(/صرف|دفع|كام|مصاريف|مصروف/)) return L('مش فاهم السؤال ده. جرّب: «صرفت كام النهارده؟» أو «صرفت كام على الأكل الشهر ده؟»');
      return L('ملقتش حاجة متسجلة بـ «' + original(words.join(' '), question) + '» ' + p.label + '.');
    }
    if (!per && !has(/صرف|دفع|كام|مصاريف|مصروف|حساب/)) return L('مش فاهم السؤال ده. جرّب: «صرفت كام النهارده؟» أو «إيه الدنيا؟»');
    return summary(p.label, o, i, st);
  }
  function topNotes(f) {
    const m = {};
    f.forEach(e => { const k = e.note || 'من غير ملاحظة'; m[k] = (m[k] || 0) + e.amount; });
    return Object.keys(m).map(k => [k, m[k]]).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }
  function summary(label, o, i, st) {
    if (!o.length) return { lines: ['مفيش مصاريف متسجلة ' + label + '.', i.length ? 'دخلك ' + egp(sum(i)) + '.' : ''].filter(Boolean) };
    const c = byCat(o);
    return {
      lines: ['صرفت ' + egp(sum(o)) + ' ' + label + '.', c.length > 1 ? 'أكتر حاجة: ' + catOf(st, c[0].id).name + '.' : '', i.length ? 'ودخلك ' + egp(sum(i)) + '.' : ''].filter(Boolean),
      rows: c.slice(0, 6).map(x => [catOf(st, x.id).name, x.total])
    };
  }

  /* ---------- إشعار إنستاباي / البنك ---------- */
  function parseBank(text, today) {
    const raw = latinDigits(text).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/[ \t]+/g, ' ');
    const cur = '(?:EGP|L\\.?E\\.?|جنيه(?:ا)?(?: مصري)?|ج\\.? ?م\\.?)';
    const num = '(\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)';
    const re = new RegExp(cur + ' ?' + num + '|' + num + ' ?' + cur, 'gi');
    let m, amount = 0;
    while ((m = re.exec(raw))) {
      const before = raw.slice(Math.max(0, m.index - 28), m.index);
      // الرصيد والرسوم مش هما مبلغ العملية
      if (/(?:balance|رصيد|الرصيد|المتاح|available|fees?|رسوم|limit|الحد)[^\d]*$/i.test(before)) continue;
      amount = parseAmount(m[1] || m[2]);
      if (amount) break;
    }
    if (!amount && (m = raw.match(new RegExp('(?:amount|مبلغ|بمبلغ|بقيمة)[^\\d]{0,8}' + num, 'i')))) amount = parseAmount(m[1]);
    const inRe = /received|credited|deposit|refund|sent you|استلمت|استلام|وصلك|وصلتك|إيداع|ايداع|إضافة|اضافة|أضيف|اضيف|استرداد|لحسابك|إلى حسابك|الى حسابك|حو[ّ]?ل ?لك|تحويل وارد/i;
    const outRe = /debited|purchase|withdraw|you sent|sent to|paid|payment|transferred to|transfer to|خصم|شراء|سحب|دفعت|أرسلت|ارسلت|من حسابك|تحويل صادر|تم (?:ال)?تحويل/i;
    const type = inRe.test(raw) ? 'in' : outRe.test(raw) ? 'out' : null;
    const stop = '(?= (?:on|at|to|from|via|with|using|ref|your|account|by|for|في|بتاريخ|يوم|الى|إلى|لحسابك|على|عبر|بمبلغ|مبلغ|برقم|رقم|من|عن|الساعة)(?: |:|$)|[\\n.,،؛;:(]| ?\\d|$)';
    const name = (keys) => {
      const r = new RegExp('(?:^|[\\s])(?:' + keys + ') ?:? ?([^\\d\\n.,،:]{2,40}?)' + stop, 'gi');
      let x;
      while ((x = r.exec(raw))) {
        const n = x[1].trim();
        if (n.length > 1 && !/^(?:(?:your|account|the|a|card)\b|حساب|حسابك|حسابكم|بطاقة|بطاقتك|خلال|مبلغ|رقم|instapay|انستا|إنستا)/i.test(n)) return n;
      }
      return '';
    };
    let who = type === 'in' ? name('from|من') : name('to|at|إلى|الى|لدى|عند');
    if (!who && type === 'in' && (m = raw.match(/([A-Za-z\u0600-\u06FF ]{2,40}?) (?:sent you|has sent you)/i))) who = m[1].trim();
    let date = today;
    if ((m = raw.match(/(?:^|[^\d])(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})(?!\d)/))) {
      const y = +m[3] < 100 ? 2000 + +m[3] : +m[3], d = new Date(y, +m[2] - 1, +m[1]);
      if (d.getMonth() === +m[2] - 1 && iso(d) <= today && y > 2015) date = iso(d);
    }
    return { amount, type, who, date };
  }
  const looksBank = s => /instapay|انستا ?باي|إنستا ?باي|EGP|credited|debited|حسابك|بطاقتك|رصيد|تم (?:خصم|تحويل|إضافة|اضافة|استلام)/i.test(s);
  const r2 = n => Math.round(n * 100) / 100;
  /* ---------- التحويش والسلف: بيأثروا على اللي معاك، بس مش مصروف ولا دخل ---------- */
  // move.ref = الهدف أو السلفة. الهدف: + تحويش و - سحب. السلفة: + سداد
  const movesOf = (st, id) => st.moves.filter(m => m.ref === id);
  function balance(st, today) {
    let t = (st.opening || 0) + st.entries.filter(e => e.date <= today).reduce((s, e) => s + (e.type === 'in' ? e.amount : -e.amount), 0);
    st.goals.forEach(g => movesOf(st, g.id).forEach(m => { if (m.date <= today) t -= m.amount; }));
    st.loans.forEach(l => {
      const k = l.dir === 'lent' ? -1 : 1;
      if (l.cash && l.date <= today) t += k * l.amount;
      movesOf(st, l.id).forEach(m => { if (m.date <= today) t -= k * m.amount; });
    });
    return r2(t);
  }
  const ymIndex = s => +s.slice(0, 4) * 12 + +s.slice(5, 7) - 1;
  function addMonths(today, n) { const i = ymIndex(today) + n; return Math.floor(i / 12) + '-' + p2(i % 12 + 1); }
  function goalInfo(st, g, today) {
    const ms = movesOf(st, g.id), saved = Math.max(0, r2(ms.reduce((t, m) => t + m.amount, 0)));
    const month = r2(ms.filter(m => m.date.slice(0, 7) === today.slice(0, 7)).reduce((t, m) => t + m.amount, 0));
    const left = Math.max(0, r2(g.target - saved)), months = Math.max(1, ymIndex(g.due) - ymIndex(today) + 1);
    const per = left ? Math.ceil((left + Math.max(0, month)) / months) : 0;
    return { saved, left, months, month, per, need: Math.min(left, Math.max(0, r2(per - Math.max(0, month)))), late: left > 0 && ymIndex(g.due) < ymIndex(today) };
  }
  function loanInfo(st, l) {
    const paid = r2(movesOf(st, l.id).reduce((t, m) => t + m.amount, 0));
    return { paid, left: Math.max(0, r2(l.amount - paid)) };
  }
  // متوسط اللي بيفضل من الدخل في آخر 3 شهور كاملة
  function avgNet(st, today) {
    const n = [-1, -2, -3].map(o => inRange(st.entries, range('month', o, today))).filter(e => e.length).map(e => sum(ins(e)) - sum(outs(e)));
    return n.length ? r2(n.reduce((a, b) => a + b, 0) / n.length) : null;
  }
  function limitInfo(st, cat, today) {
    const l = st.limits.find(x => x.id === cat); if (!l) return null;
    const spent = sum(outs(inRange(st.entries, range('month', 0, today))).filter(e => e.cat === cat));
    return { amount: l.amount, spent, left: r2(l.amount - spent), ratio: spent / l.amount };
  }
  // «سلفت أحمد 500» / «استلفت 300 من بابا»
  function parseLoan(text, st, today) {
    const q = norm(text), m = q.match(/(?:^| )(استلفت|سلفت|اتسلفت)(?: |$)/); if (!m) return null;
    const e = parseEntries(text, st, today)[0]; if (!e) return null;
    const name = original(numWords(q).split(' ').filter(w => !/\d/.test(w) && !FILL.test(w) && !/^(?:استلفت|سلفت|اتسلفت|لحد|يوم)$/.test(w)).join(' '), text);
    return { dir: m[1] === 'سلفت' ? 'lent' : 'owed', amount: e.amount, name, date: e.date };
  }

  /* ---------- حفظ ونسخ ---------- */
  function blank() { return { v: 1, entries: [], clients: [], recurring: [], cats: [], goals: [], loans: [], moves: [], limits: [], budget: 0, opening: 0, lastBackup: '' }; }
  function clean(x) {
    if (!x || typeof x !== 'object' || !Array.isArray(x.entries)) return null;
    const S = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
    const N = v => { const n = Number(v); return isFinite(n) && n > 0 ? n : 0; };
    const D = v => /^\d{4}-\d{2}-\d{2}$/.test(v);
    const list = v => Array.isArray(v) ? v.filter(o => o && typeof o === 'object') : [];
    const s = blank();
    s.entries = list(x.entries).filter(e => N(e.amount) && D(e.date)).map(e => {
      const r = { id: S(e.id, 60), type: e.type === 'in' ? 'in' : 'out', amount: N(e.amount), cat: S(e.cat, 40), note: S(e.note), date: e.date, ts: N(e.ts) };
      if (e.clientId) r.clientId = S(e.clientId, 60);
      if (e.photo) r.photo = S(e.photo, 60);
      return r;
    });
    s.clients = list(x.clients).filter(c => N(c.total)).map(c => ({ id: S(c.id, 60), name: S(c.name, 80), work: S(c.work), total: N(c.total), date: D(c.date) ? c.date : '' }));
    s.recurring = list(x.recurring).filter(r => N(r.amount) && /^\d{4}-\d{2}$/.test(r.last)).map(r => ({ id: S(r.id, 60), name: S(r.name, 80), amount: N(r.amount), type: r.type === 'in' ? 'in' : 'out', cat: S(r.cat, 40), day: Math.min(31, Math.max(1, Math.round(N(r.day)) || 1)), last: r.last }));
    s.cats = list(x.cats).map(c => ({ id: S(c.id, 40), name: S(c.name, 40), icon: S(c.icon, 8) || '🏷️', kw: S(c.kw) }));
    s.goals = list(x.goals).filter(g => N(g.target) && /^\d{4}-\d{2}$/.test(g.due)).map(g => ({ id: S(g.id, 60), name: S(g.name, 80), target: N(g.target), due: g.due }));
    s.loans = list(x.loans).filter(l => N(l.amount) && D(l.date)).map(l => ({ id: S(l.id, 60), name: S(l.name, 80), dir: l.dir === 'owed' ? 'owed' : 'lent', amount: N(l.amount), note: S(l.note), date: l.date, cash: l.cash !== false }));
    s.moves = list(x.moves).filter(m => isFinite(m.amount) && +m.amount && D(m.date)).map(m => ({ id: S(m.id, 60), ref: S(m.ref, 60), amount: +m.amount, date: m.date, ts: N(m.ts) }));
    s.limits = list(x.limits).filter(l => N(l.amount)).map(l => ({ id: S(l.id, 40), amount: N(l.amount) }));
    s.budget = N(x.budget); s.opening = isFinite(+x.opening) ? +x.opening : 0; s.lastBackup = D(x.lastBackup) ? x.lastBackup : '';
    return s;
  }
  function csv(st) {
    // المعادلات اللي بتبدأ بـ = + - @ بتتأمّن عشان Excel
    const q = v => { let t = String(v); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
    const rows = st.entries.slice().sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ts - b.ts)
      .map(e => [q(e.date), q(e.type === 'in' ? 'دخل' : 'مصروف'), e.amount, q(catOf(st, e.cat).name), q(e.note)].join(','));
    return '\ufeff' + ['التاريخ,النوع,المبلغ,البند,الملاحظة'].concat(rows).join('\r\n');
  }

  root.Logic = { DEFAULT_CATS, INCOME_CATS, MONTHS, norm, parseAmount, fmt, egp, iso, fromIso, addDays, range, rangeLabel, dayLabel, sum, inRange, outs, ins, byCat, catOf, outCats, budgetInfo, clientInfo, applyRecurring, recurringStart, guessCat, parseEntries, answer, parseBank, looksBank, balance, movesOf, addMonths, goalInfo, loanInfo, avgNet, limitInfo, parseLoan, blank, clean, csv };
})(typeof module !== 'undefined' ? module.exports : window);
