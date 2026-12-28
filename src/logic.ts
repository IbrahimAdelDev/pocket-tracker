export type Kind = 'out' | 'in';
export type Tx = { id: string; type: Kind; amt: number; cat: string; note: string; date: string; ts: number; w: string; ref?: { kind: 'debt' | 'plan'; id: string; pay: string } };
export type Debt = { id: string; dir: 'owe' | 'lent'; name: string; amt: number; date: string; due: string; note: string; pays: { id: string; amt: number; date: string }[] };
export type Plan = { id: string; name: string; amt: number; count: number; first: string; every: number; before: number; note: string; pays: { id: string; n: number; date: string }[] };
export type Settings = { theme: 'auto' | 'light' | 'dark'; cur: string; budget: number; remind: boolean; flat: boolean; asked?: boolean; lock: boolean; hide: boolean; caps: Record<string, number> };
export type State = { v: 1; set: Settings; tx: Tx[]; debts: Debt[]; plans: Plan[]; cats: { id: string; type: Kind; name: string }[]; wallets: Wallet[]; moves: Move[]; recs: Rec[]; goals: Goal[] };
export type Wallet = { id: string; name: string; icon: string; color: string; start: number }; // start رصيد البداية، والباقي بيتحسب من الحركات
export type Move = { id: string; from: string; to: string; amt: number; date: string; ts: number; note: string };
export type Rec = { id: string; type: Kind; amt: number; cat: string; note: string; w: string; anchor: string; every: number; n: number; off: boolean }; // every: عدد الشهور، و0 = كل أسبوع. n: المرة الجاية
export type Goal = { id: string; name: string; target: number; due: string; adds: { id: string; amt: number; date: string }[] };
export type Due = { kind: 'plan' | 'debt'; id: string; title: string; sub: string; dir?: 'owe' | 'lent'; date: string; amt: number; days: number; late: number };
export type Period = 'week' | 'month' | 'year';

// كل الحسابات هنا، منفصلة عن الواجهة. المبالغ أعداد صحيحة (المبلغ × 1000) عشان مفيش أخطاء كسور.
export const CUR: Record<string, [string, number, string]> = {
  EGP: ['ج.م', 2, 'جنيه مصري'], SAR: ['ر.س', 2, 'ريال سعودي'], AED: ['د.إ', 2, 'درهم إماراتي'],
  OMR: ['ر.ع', 3, 'ريال عماني'], KWD: ['د.ك', 3, 'دينار كويتي'], QAR: ['ر.ق', 2, 'ريال قطري'],
  USD: ['$', 2, 'دولار أمريكي'], EUR: ['€', 2, 'يورو']
};
export const CATS: Record<Kind, [string, string, string, string][]> = {
  out: [
    ['food', 'أكل وشرب', 'utensils', '#c2410c'], ['market', 'سوبر ماركت', 'shopping-cart', '#0b7a75'],
    ['move', 'مواصلات', 'car', '#1d5fe0'], ['bills', 'فواتير', 'zap', '#9a5b00'],
    ['home', 'البيت', 'house', '#85572b'], ['phone', 'موبايل ونت', 'smartphone', '#0b7285'],
    ['health', 'صحة', 'heart-pulse', '#cf2447'], ['wear', 'لبس', 'shirt', '#a82d79'],
    ['fun', 'خروج وترفيه', 'gamepad-2', '#6741d9'], ['edu', 'تعليم', 'graduation-cap', '#2a5fa8'],
    ['gift', 'هدايا', 'gift', '#b8235a'], ['plan', 'أقساط', 'calendar-check', '#3d4a9e'],
    ['debt', 'سداد ديون', 'handshake', '#55596b'], ['other', 'أخرى', 'ellipsis', '#5f6470']],
  in: [
    ['salary', 'مرتب', 'wallet', '#0b7a75'], ['work', 'شغل حر', 'laptop', '#1d5fe0'],
    ['sales', 'مبيعات', 'store', '#9a5b00'], ['giftin', 'هدية', 'gift', '#b8235a'],
    ['back', 'دين رجعلي', 'handshake', '#55596b'], ['otherin', 'أخرى', 'ellipsis', '#5f6470']]
};
export const WALLETS = (): Wallet[] => [{ id: 'cash', name: 'كاش', icon: 'wallet', color: '#0b7a75', start: 0 }, { id: 'bank', name: 'البنك', icon: 'landmark', color: '#1d5fe0', start: 0 }, { id: 'vcash', name: 'فودافون كاش', icon: 'smartphone', color: '#c2283a', start: 0 }];
export const fresh = (): State => ({ v: 1, set: { theme: 'auto', cur: 'EGP', budget: 0, remind: false, flat: false, lock: false, hide: false, caps: {} }, tx: [], debts: [], plans: [], cats: [], wallets: WALLETS(), moves: [], recs: [], goals: [] });
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const p2 = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const day = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const today = () => iso(new Date());
export const addDays = (s: string, n: number) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export function addMonths(s: string, n: number) { // 31 يناير + شهر = آخر يوم في فبراير
  const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1 + n, 1);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  return iso(new Date(t.getFullYear(), t.getMonth(), Math.min(d, last)));
}
export const diff = (a: string, b: string) => Math.round((Date.UTC(...ymd(a)) - Date.UTC(...ymd(b))) / 864e5);
const ymd = (s: string): [number, number, number] => { const [y, m, d] = s.split('-').map(Number); return [y, m - 1, d]; };
export const okDate = (s: any) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(day(s)) === s;

export function parseAmt(str: any, dec = 2): number {
  let s = String(str ?? '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776))
    .replace(/٫/g, '.').replace(/[٬\s]/g, '');
  if (!s.includes('.') && /^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); // 12,5
  s = s.replace(/,/g, '');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
  const f = 10 ** dec, v = Math.round(Number(s) * f + 1e-6) / f;
  return v > 1e10 ? NaN : Math.round(v * 1000);
}
export const num = (a: number, dec = 2) => { // من غير Intl عشان النتيجة واحدة على كل الأجهزة
  const n = Math.abs(a), whole = n % 1000 === 0, [i, f] = (n / 1000).toFixed(whole ? 0 : dec).split('.');
  return (a < 0 ? '-' : '') + i.replace(/\B(?=(\d{3})+$)/g, ',') + (f ? '.' + f : '');
};
export const sum = <T,>(l: T[], f: (x: T) => number = (x: any) => x.amt) => l.reduce((a, x) => a + f(x), 0);

// ---- ديون وأقساط
export const debtPaid = (d: Debt) => sum(d.pays);
export const debtLeft = (d: Debt) => d.amt - debtPaid(d);
export const planDate = (p: Plan, n: number) => addMonths(p.first, n * p.every);
export const planIsPaid = (p: Plan, n: number) => n < p.before || p.pays.some(x => x.n === n);
export const planDone = (p: Plan) => p.before + p.pays.length;
export const planNext = (p: Plan) => { for (let n = 0; n < p.count; n++) if (!planIsPaid(p, n)) return n; return -1; };
export const planLeft = (p: Plan) => (p.count - planDone(p)) * p.amt;
export function dues(S: Pick<State, 'plans' | 'debts'>, now = today()) {
  const r: Due[] = [];
  for (const p of S.plans) {
    const n = planNext(p); if (n < 0) continue;
    let late = 0; for (let i = n; i < p.count; i++) if (!planIsPaid(p, i) && planDate(p, i) < now) late++;
    const date = planDate(p, n);
    r.push({ kind: 'plan', id: p.id, title: p.name, sub: `قسط ${n + 1} من ${p.count}`, date, amt: p.amt, days: diff(date, now), late });
  }
  for (const d of S.debts) if (d.due && debtLeft(d) > 0)
    r.push({ kind: 'debt', id: d.id, title: d.name, sub: d.dir === 'owe' ? 'عليك' : 'ليك', dir: d.dir, date: d.due, amt: debtLeft(d), days: diff(d.due, now), late: 0 });
  return r.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
}

// ---- تقارير
export function range(kind: Period, off = 0, now = today()): [string, string] {
  const d = day(now); let a: string, b: string;
  if (kind === 'week') { a = addDays(now, -((d.getDay() + 1) % 7) + off * 7); b = addDays(a, 6); } // الأسبوع يبدأ السبت
  else if (kind === 'year') { const y = d.getFullYear() + off; a = `${y}-01-01`; b = `${y}-12-31`; }
  else { a = addMonths(now.slice(0, 8) + '01', off); b = addDays(addMonths(a, 1), -1); }
  return [a, b];
}
export const within = (tx: Tx[], a: string, b: string) => tx.filter(t => t.date >= a && t.date <= b);
export function report(S: State, kind: Period, off: number, now = today()) {
  const [a, b] = range(kind, off, now), list = within(S.tx, a, b), out = list.filter(t => t.type === 'out');
  const spent = sum(out), income = sum(list.filter(t => t.type === 'in'));
  const [pa, pb] = range(kind, off - 1, now);
  // الفترة الجارية تتقارن بنفس عدد الأيام من اللي قبلها، مش بالفترة كلها
  const running = now >= a && now < b, cut = running ? addDays(pa, diff(now, a)) : pb;
  const prev = sum(within(S.tx, pa, cut < pb ? cut : pb).filter(t => t.type === 'out'));
  const cur = running ? sum(out.filter(t => t.date <= now)) : spent;
  const bars: { key: string; amt: number }[] = [];
  if (kind === 'year') for (let m = 1; m <= 12; m++) { const k = a.slice(0, 5) + p2(m); bars.push({ key: k, amt: sum(out.filter(t => t.date.startsWith(k))) }); }
  else { const by: Record<string, number> = {}; for (const t of out) by[t.date] = (by[t.date] || 0) + t.amt; for (let x = a; x <= b; x = addDays(x, 1)) bars.push({ key: x, amt: by[x] || 0 }); }
  const c: Record<string, number> = {}; for (const t of out) c[t.cat] = (c[t.cat] || 0) + t.amt;
  const cats = Object.entries(c).map(([cat, amt]) => ({ cat, amt, share: amt / spent })).sort((x, y) => y.amt - x.amt);
  const days = running ? diff(now, a) + 1 : diff(b, a) + 1;
  return { a, b, spent, income, prev, cur, running, bars, cats, avg: Math.round(cur / days), count: out.length };
}
export function months(S: State, n = 6, now = today()) {
  return Array.from({ length: n }, (_, i) => {
    const [a, b] = range('month', i - n + 1, now), l = within(S.tx, a, b);
    return { key: a.slice(0, 7), out: sum(l.filter(t => t.type === 'out')), in: sum(l.filter(t => t.type === 'in')) };
  });
}

// ---- استيراد نسخة احتياطية: بناخد الحقول المعروفة السليمة بس
export function clean(o: any): State {
  if (!o || o.v !== 1 || !Array.isArray(o.tx)) throw new Error('bad');
  const id = (x: any) => /^[a-z0-9]{1,40}$/i.test(x) ? x : uid(), str = (x: any, n = 120) => String(x ?? '').slice(0, n);
  const amt = (x: any): number => { if (!Number.isSafeInteger(x) || x <= 0) throw new Error('bad'); return x; };
  const date = (x: any): string => { if (!okDate(x)) throw new Error('bad'); return x; };
  const int = (x: any, a: number, b: number): number => { if (!Number.isInteger(x) || x < a || x > b) throw new Error('bad'); return x; };
  const s = fresh(), q = o.set || {};
  s.set = { theme: ['auto', 'light', 'dark'].includes(q.theme) ? q.theme : 'auto', cur: Object.hasOwn(CUR, q.cur) ? q.cur : 'EGP', budget: Number.isSafeInteger(q.budget) && q.budget > 0 ? q.budget : 0, remind: !!q.remind, flat: !!q.flat, lock: !!q.lock, hide: !!q.hide, caps: Object.fromEntries(Object.entries(q.caps || {}).filter(([k, v]) => /^[a-z0-9]{1,40}$/i.test(k) && Number.isSafeInteger(v) && (v as number) > 0)) as Record<string, number>, ...(q.asked ? { asked: true } : {}) };
  s.cats = (o.cats || []).map((c: any) => ({ id: id(c.id), type: c.type === 'in' ? 'in' : 'out', name: str(c.name, 24) }));
  const list = (o.wallets || []).map((w: any) => ({ id: id(w.id), name: str(w.name, 40) || 'محفظة', icon: str(w.icon, 30), color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '#4b5a78', start: Number.isSafeInteger(w.start) ? w.start : 0 }));
  if (list.length) s.wallets = list; // نسخة قديمة من غير محافظ: كل حركاتها تتحسب على الكاش
  const has = (x: any) => s.wallets.some(w => w.id === x), wal = (x: any): string => has(x) ? x : s.wallets[0].id;
  s.moves = (o.moves || []).filter((m: any) => has(m.from) && has(m.to) && m.from !== m.to).map((m: any) => ({ id: id(m.id), from: m.from, to: m.to, amt: amt(m.amt), date: date(m.date), ts: Number(m.ts) || 0, note: str(m.note) }));
  s.recs = (o.recs || []).map((r: any) => ({ id: id(r.id), type: r.type === 'in' ? 'in' : 'out', amt: amt(r.amt), cat: id(r.cat), note: str(r.note), w: wal(r.w), anchor: date(r.anchor), every: [0, 1, 3, 6, 12].includes(r.every) ? r.every : 1, n: int(r.n, 0, 1e5), off: !!r.off }));
  s.goals = (o.goals || []).map((g: any) => ({ id: id(g.id), name: str(g.name), target: amt(g.target), due: g.due ? date(g.due) : '', adds: (g.adds || []).map((a: any) => { if (!Number.isSafeInteger(a.amt) || !a.amt) throw new Error('bad'); return { id: id(a.id), amt: a.amt, date: date(a.date) }; }) }));
  s.debts = (o.debts || []).map((d: any) => ({ id: id(d.id), dir: d.dir === 'lent' ? 'lent' : 'owe', name: str(d.name), amt: amt(d.amt), date: date(d.date), due: d.due ? date(d.due) : '', note: str(d.note, 300), pays: (d.pays || []).map((p: any) => ({ id: id(p.id), amt: amt(p.amt), date: date(p.date) })) }));
  s.plans = (o.plans || []).map((p: any) => { const count = int(p.count, 1, 600); return { id: id(p.id), name: str(p.name), amt: amt(p.amt), count, first: date(p.first), every: [1, 3, 6, 12].includes(p.every) ? p.every : 1, before: int(p.before, 0, count), note: str(p.note, 300), pays: (p.pays || []).map((x: any) => ({ id: id(x.id), n: int(x.n, 0, count - 1), date: date(x.date) })) }; });
  s.tx = o.tx.map((t: any) => {
    const r: Tx = { id: id(t.id), type: t.type === 'in' ? 'in' : 'out', amt: amt(t.amt), cat: id(t.cat), note: str(t.note), date: date(t.date), ts: Number(t.ts) || 0, w: wal(t.w) };
    if (t.ref && ['debt', 'plan'].includes(t.ref.kind)) r.ref = { kind: t.ref.kind, id: id(t.ref.id), pay: id(t.ref.pay) };
    return r;
  });
  return s;
}
export function csv(S: State, catName: (id: string) => string) {
  const q = (s: any) => { s = String(s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  return '\ufeff' + [['التاريخ', 'النوع', 'التصنيف', 'المبلغ', 'العملة', 'المحفظة', 'ملاحظة'].map(q).join(','),
    ...[...S.tx].sort((a, b) => a.date < b.date ? -1 : 1).map(t => [q(t.date), q(t.type === 'in' ? 'دخل' : 'مصروف'), q(catName(t.cat)), t.amt / 1000, S.set.cur, q(S.wallets.find(w => w.id === t.w)?.name || ''), q(t.note)].join(','))].join('\r\n');
}

export function sample(now = today()) {
  const s = fresh(); s.set.budget = 9000e3;
  const add = (n: number, type: Kind, cat: string, a: number, note = '') => { const t: Tx = { id: uid(), type, cat, amt: a * 1000, note, date: addDays(now, -n), ts: Date.now() - n * 864e5, w: cat === 'salary' || cat === 'bills' ? 'bank' : cat === 'phone' ? 'vcash' : 'cash' }; s.tx.push(t); return t; };
  const pat: [string, number, string][] = [['food', 85, 'غدا'], ['move', 40, 'مترو وميكروباص'], ['market', 310, 'طلبات البيت'], ['food', 55, 'قهوة وساندوتش'], ['move', 95, 'أوبر'], ['fun', 180, 'سينما'], ['food', 140, 'عشا مع الصحاب']];
  for (let i = 0; i < 175; i++) { const x = pat[(i * 5 + (i >> 3)) % 7]; if (i % 9 !== 4) add(i, 'out', x[0], x[1] + (i * 37) % 60, x[2]); if (i % 6 === 2) add(i, 'out', 'market', 220 + (i * 53) % 190, 'خضار وفاكهة'); }
  for (let m = 0; m < 6; m++) {
    const f = addMonths(now.slice(0, 8) + '01', -m), k = diff(now, f);
    add(k, 'in', 'salary', 11500, 'مرتب الشهر'); if (m % 2 === 0 && k > 0) add(k - 1, 'in', 'work', 2200 + m * 300, 'مشروع صغير');
    if (k >= 4) { add(k - 4, 'out', 'bills', 420 + m * 35, 'كهربا وغاز'); add(k - 3, 'out', 'phone', 350, 'باقة النت'); }
    if (m % 2 && k > 8) add(k - 8, 'out', 'wear', 750, 'جاكيت');
  }
  const p: Plan = { id: uid(), name: 'لاب توب', amt: 1250e3, count: 12, first: addMonths(addDays(now, 3), -5), every: 1, before: 4, note: '', pays: [] };
  const pay = { id: uid(), n: 4, date: addMonths(now, -1) }; p.pays.push(pay);
  s.tx.push({ id: uid(), type: 'out', cat: 'plan', amt: p.amt, note: 'لاب توب · قسط 5', date: pay.date, ts: 0, w: 'bank', ref: { kind: 'plan', id: p.id, pay: pay.id } });
  s.plans.push(p, { id: uid(), name: 'جمعية', amt: 1000e3, count: 10, first: addMonths(addDays(now, 11), -7), every: 1, before: 7, note: '', pays: [] });
  s.debts.push({ id: uid(), dir: 'owe', name: 'أحمد', amt: 2000e3, date: addDays(now, -40), due: addDays(now, 6), note: 'تصليح الموبايل', pays: [{ id: uid(), amt: 750e3, date: addDays(now, -12) }] },
    { id: uid(), dir: 'lent', name: 'كريم', amt: 600e3, date: addDays(now, -20), due: addDays(now, -2), note: '', pays: [] });
  for (let m = 0; m < 6; m++) { const f = addMonths(now.slice(0, 8) + '01', -m); s.moves.push({ id: uid(), from: 'bank', to: 'cash', amt: 6500e3, date: f, ts: 1, note: '' }, { id: uid(), from: 'bank', to: 'vcash', amt: 400e3, date: f, ts: 2, note: '' }); }
  s.wallets[0].start = 9000e3; s.wallets[1].start = 4000e3; s.wallets[2].start = 300e3;
  s.set.caps = { food: 1200e3, fun: 1500e3, market: 2800e3 };
  s.recs.push({ id: uid(), type: 'in', amt: 11500e3, cat: 'salary', note: 'المرتب', w: 'bank', anchor: addMonths(now.slice(0, 8) + '01', 1), every: 1, n: 0, off: false }, { id: uid(), type: 'out', amt: 350e3, cat: 'phone', note: 'باقة النت', w: 'vcash', anchor: addDays(now, 5), every: 1, n: 0, off: false });
  s.goals.push({ id: uid(), name: 'عمرة', target: 45000e3, due: addMonths(now, 10), adds: [{ id: uid(), amt: 12000e3, date: addMonths(now, -2) }, { id: uid(), amt: 3500e3, date: addDays(now, -6) }] });
  return s;
}

// كل المواعيد الجاية لـ 6 شهور (للتنبيهات)
export function ahead(S: State, now = today()) {
  const end = addMonths(now, 6), r: { title: string; sub: string; amt: number; date: string }[] = dues(S, now).filter(d => d.kind === 'debt' && d.date >= now && d.date <= end);
  for (const p of S.plans) for (let n = 0; n < p.count; n++) { const date = planDate(p, n); if (!planIsPaid(p, n) && date >= now && date <= end) r.push({ title: p.name, sub: `قسط ${n + 1} من ${p.count}`, amt: p.amt, date }); }
  return r;
}

// ---- محافظ
export const walletBalance = (S: State, id: string) => S.wallets.find(w => w.id === id)!.start + sum(S.tx.filter(t => t.w === id), t => t.type === 'in' ? t.amt : -t.amt) + sum(S.moves, m => m.to === id ? m.amt : m.from === id ? -m.amt : 0);

// ---- حركات متكررة
export const recDate = (r: Rec, n = r.n) => r.every ? addMonths(r.anchor, n * r.every) : addDays(r.anchor, n * 7);
export function runRecurring(S: State, now = today()): { next: State; added: Tx[] } | null { // بيسجل كل اللي ميعاده جه، مرة واحدة بس لكل ميعاد
  const added: Tx[] = [], recs = S.recs.map(r => {
    if (r.off) return r; let n = r.n;
    while (recDate(r, n) <= now && added.length < 400) { added.push({ id: `${r.id}n${n}`, type: r.type, amt: r.amt, cat: r.cat, note: r.note, date: recDate(r, n), ts: Date.now() + added.length, w: r.w }); n++; }
    return n === r.n ? r : { ...r, n };
  });
  const seen = new Set(S.tx.map(t => t.id)), fresh = added.filter(t => !seen.has(t.id));
  return added.length ? { next: { ...S, recs, tx: [...S.tx, ...fresh] }, added: fresh } : null;
}
// رجوع حركة متوقفة: تكمل من الميعاد الجاي، من غير ما تسجل اللي فات
export const recResume = (r: Rec, now = today()): Rec => { let n = r.n; while (recDate(r, n) < now) n++; return { ...r, n, off: false }; };

// ---- ميزانية كل تصنيف
export function capStatus(S: State, now = today()) {
  const [a, b] = range('month', 0, now), by: Record<string, number> = {}; for (const t of within(S.tx, a, b)) if (t.type === 'out') by[t.cat] = (by[t.cat] || 0) + t.amt;
  return Object.entries(S.set.caps).map(([cat, cap]) => ({ cat, cap, spent: by[cat] || 0, v: (by[cat] || 0) / cap })).sort((x, y) => y.v - x.v);
}
export function capCrossed(old: State, next: State, now = today()) { // أول ما يعدّي 80% أو 100%
  const was = Object.fromEntries(capStatus({ ...old, set: next.set }, now).map(c => [c.cat, c.v]));
  return capStatus(next, now).find(c => (c.v > 1 && was[c.cat] <= 1) || (c.v >= .8 && was[c.cat] < .8)) || null;
}

// ---- أهداف ادخار
export const goalSaved = (g: Goal) => sum(g.adds);
export const goalNeed = (g: Goal, now = today()) => { // المطلوب كل شهر عشان تلحق الميعاد
  const left = g.target - goalSaved(g); if (!g.due || left <= 0) return 0;
  let m = 0; while (addMonths(now, m + 1) <= g.due) m++; return Math.ceil(left / Math.max(1, m) / 1000) * 1000;
};

// ---- الويدجت: نص جاهز لكل يوم جاي، عشان يفضل صح من غير ما التطبيق يتفتح
export type WidgetDay = { date: string; label: string; amount: string; sub: string; v: number; over: boolean };
export function widgetDays(S: State, now = today(), count = 35): WidgetDay[] {
  const [c, dec] = CUR[S.set.cur], m = (a: number) => `\u200f\u2066${num(a, dec)}\u2069 ${c}`, b = S.set.budget;
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(now, i), [a, z] = range('month', 0, date), spent = sum(within(S.tx, a, z).filter(t => t.type === 'out')), left = b - spent, days = diff(z, date) + 1;
    const label = !b ? 'صرفت الشهر ده' : left >= 0 ? 'فاضل من ميزانية الشهر' : 'عدّيت ميزانية الشهر بـ';
    return { date, label, amount: S.set.hide ? '••••' : m(b ? Math.abs(left) : spent), sub: S.set.hide ? 'المبلغ مخفي' : b && left > 0 ? `${m(Math.floor(left / days / 1000) * 1000)} في اليوم` : b ? `الميزانية ${m(b)}` : 'دوس + وسجل بسرعة', v: b ? Math.min(1, spent / b) : 0, over: !!b && left < 0 };
  });
}
export const isEmpty = (S: State) => !S.tx.length && !S.debts.length && !S.plans.length && !S.goals.length && !S.recs.length && !S.moves.length;
