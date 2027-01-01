export type Kind = 'out' | 'in';
// w فاضي = مش بيغيّر أي رصيد (اتخصم قبل كده). x = بيغيّر الرصيد بس، ومش بيتحسب مصروف ولا دخل (سلف وسداد)
export type Tx = { id: string; type: Kind; amt: number; cat: string; note: string; date: string; ts: number; w: string; x?: boolean; rec?: boolean; ref?: { kind: 'debt' | 'plan'; id: string; pay: string } };
export type Debt = { id: string; dir: 'owe' | 'lent'; name: string; amt: number; date: string; due: string; note: string; pays: { id: string; amt: number; date: string }[] };
export type Plan = { id: string; name: string; amt: number; count: number; first: string; every: number; before: number; note: string; auto?: boolean; w?: string; pays: { id: string; n: number; date: string }[] };
export type Settings = { theme: 'auto' | 'light' | 'dark'; cur: string; budget: number; remind: boolean; flat: boolean; asked?: boolean; lock: boolean; hide: boolean; caps: Record<string, number>; net: boolean; till: Till; gold21: number; goldRaw: number };
export type State = { v: 1; set: Settings; tx: Tx[]; debts: Debt[]; plans: Plan[]; cats: { id: string; type: Kind; name: string }[]; wallets: Wallet[]; moves: Move[]; recs: Rec[]; goals: Goal[]; gold: Gold[]; assets: Asset[] };
export type Till = 'income' | 'month' | '30' | '60' | '90';
export type Gold = { id: string; kind: string; karat: number; count: number; mg: number; paid: number; date: string; note: string }; // mg: وزن القطعة الواحدة بالملليجرام، paid: إجمالي اللي اتدفع (0 = مش معروف)
export type Asset = { id: string; kind: string; name: string; value: number; paid: number; date: string; note: string }; // date: آخر مرة القيمة اتحدثت
export type Quote = { cur: string; oz: number; at: number; from?: string; day?: string }; // day: لو السعر يومي مش لحظي // سعر الأوقية عيار 24 بعملة المستخدم
export type Wallet = { id: string; name: string; icon: string; color: string; start: number; save?: boolean; at?: string }; // start رصيد البداية، والباقي بيتحسب من الحركات
export type Move = { id: string; from: string; to: string; amt: number; date: string; ts: number; note: string };
export type Rec = { id: string; type: Kind; amt: number; cat: string; note: string; w: string; anchor: string; every: number; n: number; off: boolean; times: number; auto: boolean }; // every: عدد الشهور، و0 = كل أسبوع. n: المرة الجاية
export type Goal = { id: string; name: string; target: number; due: string; adds: { id: string; amt: number; date: string }[] };
export type Due = { kind: 'plan' | 'debt' | 'rec'; id: string; title: string; sub: string; dir?: 'owe' | 'lent'; date: string; amt: number; days: number; late: number };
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
    ['debt', 'سداد ديون', 'handshake', '#55596b'], ['lend', 'سلفة لحد', 'handshake', '#55596b'], ['other', 'أخرى', 'ellipsis', '#5f6470']],
  in: [
    ['salary', 'مرتب', 'wallet', '#0b7a75'], ['work', 'شغل حر', 'laptop', '#1d5fe0'],
    ['sales', 'مبيعات', 'store', '#9a5b00'], ['giftin', 'هدية', 'gift', '#b8235a'],
    ['back', 'دين رجعلي', 'handshake', '#55596b'], ['loan', 'سلفة أخدتها', 'handshake', '#55596b'], ['otherin', 'أخرى', 'ellipsis', '#5f6470']]
};
export const WALLETS = (): Wallet[] => [{ id: 'cash', name: 'كاش', icon: 'wallet', color: '#0b7a75', start: 0 }, { id: 'bank', name: 'البنك', icon: 'landmark', color: '#1d5fe0', start: 0 }, { id: 'vcash', name: 'فودافون كاش', icon: 'smartphone', color: '#c2283a', start: 0 }];
// أنواع محافظ جاهزة: ألوان وأيقونات مختلفة عشان تتميز بسرعة
export const WALLET_KINDS: { name: string; icon: string; color: string; save?: boolean }[] = [
  { name: 'كاش', icon: 'wallet', color: '#0b7a75' }, { name: 'البنك', icon: 'landmark', color: '#1d5fe0' }, { name: 'فودافون كاش', icon: 'smartphone', color: '#c2283a' }, { name: 'أورنج كاش', icon: 'smartphone-nfc', color: '#c2500a' },
  { name: 'اتصالات كاش', icon: 'signal', color: '#3d7a1f' }, { name: 'وي باي', icon: 'wifi', color: '#6b2fa0' }, { name: 'إنستاباي', icon: 'zap', color: '#4a3aa8' }, { name: 'فيزا', icon: 'credit-card', color: '#334a7d' }, { name: 'تحويش', icon: 'piggy-bank', color: '#9a5b00', save: true }];
export const fresh = (): State => ({ v: 1, set: { theme: 'auto', cur: 'EGP', budget: 0, remind: false, flat: false, lock: false, hide: false, caps: {}, net: true, till: '30', gold21: 0, goldRaw: 0 }, tx: [], debts: [], plans: [], cats: [], wallets: WALLETS(), moves: [], recs: [], goals: [], gold: [], assets: [] });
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
export const isOut = (t: Tx) => t.type === 'out' && !t.x, isIn = (t: Tx) => t.type === 'in' && !t.x; // المصروف والدخل الفعلي
export const sum = <T,>(l: T[], f: (x: T) => number = (x: any) => x.amt) => l.reduce((a, x) => a + f(x), 0);

// ---- ديون وأقساط
export const debtPaid = (d: Debt) => sum(d.pays);
export const debtLeft = (d: Debt) => d.amt - debtPaid(d);
// التكرار: رقم موجب = عدد شهور، 0 = أسبوع، سالب = عدد أيام
export const EVERY = [-1, 0, -14, 1, 3, 6, 12];
export const stepDate = (from: string, every: number, n: number) => every > 0 ? addMonths(from, n * every) : addDays(from, n * (every ? -every : 7));
export const planDate = (p: Plan, n: number) => stepDate(p.first, p.every, n);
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
  for (const x of (S as Partial<State>).recs || []) if (!x.off) { const date = recDate(x); r.push({ kind: 'rec', id: x.id, title: x.note, sub: x.type === 'in' ? 'دخل متوقع' : 'مصروف متوقع', dir: x.type === 'in' ? 'lent' : 'owe', date, amt: x.amt, days: diff(date, now), late: 0 }); }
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
  const [a, b] = range(kind, off, now), list = within(S.tx, a, b), out = list.filter(isOut);
  const spent = sum(out), income = sum(list.filter(isIn));
  const [pa, pb] = range(kind, off - 1, now);
  // الفترة الجارية تتقارن بنفس عدد الأيام من اللي قبلها، مش بالفترة كلها
  const running = now >= a && now < b, cut = running ? addDays(pa, diff(now, a)) : pb;
  const prev = sum(within(S.tx, pa, cut < pb ? cut : pb).filter(isOut));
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
    return { key: a.slice(0, 7), out: sum(l.filter(isOut)), in: sum(l.filter(isIn)) };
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
  s.set = { theme: ['auto', 'light', 'dark'].includes(q.theme) ? q.theme : 'auto', cur: Object.hasOwn(CUR, q.cur) ? q.cur : 'EGP', budget: Number.isSafeInteger(q.budget) && q.budget > 0 ? q.budget : 0, remind: !!q.remind, flat: !!q.flat, lock: !!q.lock, hide: !!q.hide, net: q.net !== false, till: ['income', 'month', '30', '60', '90'].includes(q.till) ? q.till : '30', gold21: Number.isSafeInteger(q.gold21) && q.gold21 > 0 ? q.gold21 : 0, goldRaw: Number.isSafeInteger(q.goldRaw) && q.goldRaw > 0 ? q.goldRaw : 0, caps: Object.fromEntries(Object.entries(q.caps || {}).filter(([k, v]) => /^[a-z0-9]{1,40}$/i.test(k) && Number.isSafeInteger(v) && (v as number) > 0)) as Record<string, number>, ...(q.asked ? { asked: true } : {}) };
  s.cats = (o.cats || []).map((c: any) => ({ id: id(c.id), type: c.type === 'in' ? 'in' : 'out', name: str(c.name, 24) }));
  const list = (o.wallets || []).map((w: any) => ({ id: id(w.id), name: str(w.name, 40) || 'محفظة', icon: str(w.icon, 30), color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '#4b5a78', start: Number.isSafeInteger(w.start) ? w.start : 0, ...(w.save ? { save: true } : {}), ...(okDate(w.at) ? { at: w.at } : {}) }));
  if (list.length) s.wallets = list; // نسخة قديمة من غير محافظ: كل حركاتها تتحسب على الكاش
  const has = (x: any) => s.wallets.some(w => w.id === x), wal = (x: any): string => x === '' || has(x) ? x : s.wallets[0].id;
  s.moves = (o.moves || []).filter((m: any) => has(m.from) && has(m.to) && m.from !== m.to).map((m: any) => ({ id: id(m.id), from: m.from, to: m.to, amt: amt(m.amt), date: date(m.date), ts: Number(m.ts) || 0, note: str(m.note) }));
  s.recs = (o.recs || []).map((r: any) => ({ id: id(r.id), type: r.type === 'in' ? 'in' : 'out', amt: amt(r.amt), cat: id(r.cat), note: str(r.note), w: wal(r.w), anchor: date(r.anchor), every: EVERY.includes(r.every) ? r.every : 1, n: int(r.n, 0, 1e5), off: !!r.off, times: Number.isInteger(r.times) && r.times > 0 ? r.times : 0, auto: r.auto !== false }));
  const pos = (x: any) => Number.isSafeInteger(x) && x > 0 ? x : 0;
  s.gold = (o.gold || []).map((g: any) => ({ id: id(g.id), kind: Object.hasOwn(GOLD, g.kind) ? g.kind : 'gram', karat: KARATS.includes(g.karat) ? g.karat : 21, count: int(g.count, 1, 1e5), mg: amt(g.mg), paid: pos(g.paid), date: date(g.date), note: str(g.note) }));
  s.assets = (o.assets || []).map((a: any) => ({ id: id(a.id), kind: Object.hasOwn(ASSETS, a.kind) ? a.kind : 'other', name: str(a.name), value: amt(a.value), paid: pos(a.paid), date: date(a.date), note: str(a.note) }));
  s.goals = (o.goals || []).map((g: any) => ({ id: id(g.id), name: str(g.name), target: amt(g.target), due: g.due ? date(g.due) : '', adds: (g.adds || []).map((a: any) => { if (!Number.isSafeInteger(a.amt) || !a.amt) throw new Error('bad'); return { id: id(a.id), amt: a.amt, date: date(a.date) }; }) }));
  s.debts = (o.debts || []).map((d: any) => ({ id: id(d.id), dir: d.dir === 'lent' ? 'lent' : 'owe', name: str(d.name), amt: amt(d.amt), date: date(d.date), due: d.due ? date(d.due) : '', note: str(d.note, 300), pays: (d.pays || []).map((p: any) => ({ id: id(p.id), amt: amt(p.amt), date: date(p.date) })) }));
  s.plans = (o.plans || []).map((p: any) => { const count = int(p.count, 1, 600); return { id: id(p.id), name: str(p.name), amt: amt(p.amt), count, first: date(p.first), every: EVERY.includes(p.every) ? p.every : 1, ...(p.auto ? { auto: true, w: p.w } : {}), before: int(p.before, 0, count), note: str(p.note, 300), pays: (p.pays || []).map((x: any) => ({ id: id(x.id), n: int(x.n, 0, count - 1), date: date(x.date) })) }; });
  s.tx = o.tx.map((t: any) => {
    const r: Tx = { id: id(t.id), type: t.type === 'in' ? 'in' : 'out', amt: amt(t.amt), cat: id(t.cat), note: str(t.note), date: date(t.date), ts: Number(t.ts) || 0, w: wal(t.w) };
    if (t.ref && ['debt', 'plan'].includes(t.ref.kind)) r.ref = { kind: t.ref.kind, id: id(t.ref.id), pay: id(t.ref.pay) };
    if (t.x ?? (r.ref?.kind === 'debt' || ['debt', 'back'].includes(r.cat))) r.x = true; else if (t.x === false) r.x = false; // الإصدارات القديمة كانت بتحسب سداد الديون مصروف
    if (t.rec) r.rec = true;
    return r;
  });
  return s;
}
export function csv(S: State, catName: (id: string) => string) {
  const q = (s: any) => { s = String(s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  return '\ufeff' + [['التاريخ', 'النوع', 'التصنيف', 'المبلغ', 'العملة', 'المحفظة', 'محسوبة في المصروف والدخل', 'ملاحظة'].map(q).join(','),
    ...[...S.tx].sort((a, b) => a.date < b.date ? -1 : 1).map(t => [q(t.date), q(t.type === 'in' ? 'دخل' : 'مصروف'), q(catName(t.cat)), t.amt / 1000, S.set.cur, q(S.wallets.find(w => w.id === t.w)?.name || ''), q(t.x ? 'لا' : 'أيوه'), q(t.note)].join(','))].join('\r\n');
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
  s.recs.push({ id: uid(), type: 'in', amt: 11500e3, cat: 'salary', note: 'المرتب', w: 'bank', anchor: addMonths(now.slice(0, 8) + '01', 1), every: 1, n: 0, off: false, times: 0, auto: true }, { id: uid(), type: 'out', amt: 350e3, cat: 'phone', note: 'باقة النت', w: 'vcash', anchor: addDays(now, 5), every: 1, n: 0, off: false, times: 0, auto: true });
  s.recs.push({ id: uid(), type: 'in', amt: 2200e3, cat: 'work', note: 'دفعة مشروع', w: 'vcash', anchor: now, every: 1, n: 0, off: false, times: 1, auto: false }, { id: uid(), type: 'out', amt: 3000e3, cat: 'home', note: 'الإيجار', w: 'cash', anchor: addDays(now, 2), every: 1, n: 0, off: false, times: 12, auto: true });
  s.wallets.push({ id: 'save', ...WALLET_KINDS[8], start: 18000e3 }, { id: 'orange', ...WALLET_KINDS[3], start: 450e3 });
  s.gold.push({ id: uid(), kind: 'pound', karat: 21, count: 2, mg: 8000, paid: 78000e3, date: addMonths(now, -7), note: '' }, { id: uid(), kind: 'half', karat: 21, count: 1, mg: 4000, paid: 0, date: now, note: '' }, { id: uid(), kind: 'gram', karat: 18, count: 1, mg: 12500, paid: 52000e3, date: addMonths(now, -4), note: 'سلسلة' });
  s.assets.push({ id: uid(), kind: 'car', name: 'لانسر 2012', value: 310000e3, paid: 240000e3, date: addMonths(now, -2), note: '' });
  s.goals.push({ id: uid(), name: 'عمرة', target: 45000e3, due: addMonths(now, 10), adds: [{ id: uid(), amt: 12000e3, date: addMonths(now, -2) }, { id: uid(), amt: 3500e3, date: addDays(now, -6) }] });
  return s;
}

// كل المواعيد الجاية لـ 6 شهور (للتنبيهات)
export function ahead(S: State, now = today()) {
  const end = addMonths(now, 6), r: { title: string; sub: string; amt: number; date: string }[] = dues(S, now).filter(d => d.kind !== 'plan' && !(d.kind === 'rec' && S.recs.find(r => r.id === d.id)!.auto) && d.date >= now && d.date <= end);
  for (const p of S.plans) for (let n = 0; n < p.count; n++) { const date = planDate(p, n); if (!planIsPaid(p, n) && date >= now && date <= end) r.push({ title: p.name, sub: `قسط ${n + 1} من ${p.count}`, amt: p.amt, date }); }
  return r;
}

// ---- محافظ
export const walletBalance = (S: State, id: string, now = today()) => S.wallets.find(w => w.id === id)!.start + sum(S.tx.filter(t => t.w === id && t.date <= now), t => t.type === 'in' ? t.amt : -t.amt) + sum(S.moves.filter(m => m.date <= now), m => m.to === id ? m.amt : m.from === id ? -m.amt : 0);

export const inHand = (S: State, now = today()) => sum(S.wallets.filter(w => !w.save), w => walletBalance(S, w.id, now)); // اللي معاك للصرف
// الرصيد الفعلي دلوقتي زي ما هو، من غير ما يتسجل مصروف ولا دخل
export function setBalance(S: State, id: string, amt: number, now = today()) { const w = S.wallets.find(x => x.id === id)!; w.start += amt - walletBalance(S, id, now); w.at = now; }
// أصل الدين نفسه: السلفة بتزود رصيدك، واللي تسلفه لحد بيقلله. مش دخل ولا مصروف
export function setDebtCash(S: State, id: string, w: string) {
  const d = S.debts.find(x => x.id === id)!, pay = `${id}s`; S.tx = S.tx.filter(t => t.ref?.pay !== pay);
  if (w) S.tx.push({ id: pay, type: d.dir === 'owe' ? 'in' : 'out', cat: d.dir === 'owe' ? 'loan' : 'lend', amt: d.amt, note: d.name, date: d.date, ts: Date.now(), w, x: true, ref: { kind: 'debt', id, pay } });
}
export const debtCash = (S: State, id: string) => S.tx.find(t => t.ref?.pay === `${id}s`)?.w || '';
export function dropDebt(S: State, id: string) { // دين اتسجل غلط (من غير سداد): يرجع الرصيد زي ما كان. غير كده الحركات بتفضل
  const d = S.debts.find(x => x.id === id)!; if (!d.pays.length) S.tx = S.tx.filter(t => t.ref?.pay !== `${id}s`);
  S.debts = S.debts.filter(x => x.id !== id); for (const t of S.tx) if (t.ref?.id === id) delete t.ref;
}

// ---- حركات متكررة
export const recDate = (r: Rec, n = r.n) => stepDate(r.anchor, r.every, n);
export const recDone = (r: Rec, n = r.n) => r.times > 0 && n >= r.times;
const recTx = (r: Rec, date: string, i = 0): Tx => ({ id: `${r.id}n${r.n}`, type: r.type, amt: r.amt, cat: r.cat, note: r.note, date, ts: Date.now() + i, w: r.w, rec: true });
// بيسجل كل تلقائي ميعاده جه (حركات وأقساط)، مرة واحدة بس لكل ميعاد. اللي مش تلقائي بيستنى تأكيد
export function runRecurring(S: State, now = today()): { next: State; added: Tx[] } | null {
  const added: Tx[] = []; let moved = false;
  const recs = S.recs.map(r => {
    if (r.off || !r.auto) return r; let c = r;
    while (!recDone(c) && recDate(c) <= now && added.length < 400) { added.push(recTx(c, recDate(c), added.length)); c = { ...c, n: c.n + 1 }; moved = true; }
    return c;
  }).filter(r => !recDone(r));
  const plans = S.plans.map(p => {
    if (!p.auto) return p; let c = p;
    for (let n = planNext(c); n >= 0 && planDate(c, n) <= now && added.length < 400; n = planNext(c)) {
      const pay = `${p.id}p${n}`, date = planDate(c, n); c = { ...c, pays: [...c.pays, { id: pay, n, date }] }; moved = true;
      added.push({ id: `${pay}t`, type: 'out', cat: 'plan', amt: p.amt, note: `${p.name} · قسط ${n + 1}`, date, ts: Date.now() + added.length, w: S.wallets.some(w => w.id === p.w) ? p.w! : S.wallets[0].id, ref: { kind: 'plan', id: p.id, pay } });
    }
    return c;
  });
  if (!moved) return null;
  const seen = new Set(S.tx.map(t => t.id)), fresh = added.filter(t => !seen.has(t.id));
  return { next: { ...S, recs, plans, tx: [...S.tx, ...fresh] }, added: fresh };
}
export const recWaiting = (S: State, now = today()) => S.recs.filter(r => !r.off && !r.auto && !recDone(r) && recDate(r) <= now).sort((a, b) => recDate(a) < recDate(b) ? -1 : 1);
// رد المستخدم على ميعاد: حصل (بتاريخ النهارده) أو محصلش
export function recAnswer(S: State, id: string, happened: boolean, now = today()) {
  const r = S.recs.find(x => x.id === id); if (!r) return;
  if (happened) S.tx.push(recTx(r, now)); r.n++; S.recs = S.recs.filter(x => !recDone(x));
}
// رجوع حركة متوقفة: تكمل من الميعاد الجاي، من غير ما تسجل اللي فات
export const recResume = (r: Rec, now = today()): Rec => { let n = r.n; while (recDate(r, n) < now && !(r.times && n >= r.times - 1)) n++; return { ...r, n, off: false }; };

// ---- تصرف كام في اليوم: رصيدك دلوقتي + الداخل − الخارج، بترتيب المواعيد
export type Event = { date: string; amt: number; title: string; kind: 'rec' | 'plan' | 'debt' | 'tx'; id: string; cat: string; late: boolean };
export function events(S: State, to: string, now = today()): Event[] {
  const r: Event[] = [], put = (date: string, amt: number, title: string, kind: Event['kind'], id: string, cat: string) => { if (date <= to) r.push({ date: date < now ? now : date, amt, title, kind, id, cat, late: date < now }); };
  for (const x of S.recs) if (!x.off && S.wallets.find(w => w.id === x.w && !w.save)) for (let n = x.n; !recDone(x, n) && recDate(x, n) <= to; n++) { const d = recDate(x, n); if (x.type === 'in' && !x.auto && d <= now) continue; put(d, x.type === 'in' ? x.amt : -x.amt, x.note, 'rec', x.id, x.cat); } // دخل ميعاده جه ولسه متأكدش: مش بنعتمد عليه
  for (const p of S.plans) for (let n = 0; n < p.count; n++) { const d = planDate(p, n); if (d > to) break; if (!planIsPaid(p, n)) put(d, -p.amt, `${p.name} · قسط ${n + 1}`, 'plan', p.id, 'plan'); }
  for (const d of S.debts) if (d.dir === 'owe' && d.due && debtLeft(d) > 0) put(d.due, -debtLeft(d), `سداد ${d.name}`, 'debt', d.id, 'debt');
  for (const t of S.tx) if (t.date > now && S.wallets.find(w => w.id === t.w && !w.save)) put(t.date, t.type === 'in' ? t.amt : -t.amt, t.note, 'tx', t.id, t.cat);
  return r.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : b.amt - a.amt);
}
export function flow(S: State, now = today()) {
  const far = addDays(now, 92), all = events(S, far, now), start = sum(S.wallets.filter(w => !w.save), w => walletBalance(S, w.id, now)), pay = all.find(e => e.amt > 0 && e.date > now);
  const till = S.set.till, end = till === 'income' ? pay ? addDays(pay.date, -1) : addDays(now, 29) : till === 'month' ? range('month', 0, now)[1] : addDays(now, +till - 1);
  const by: Record<string, number> = {}; for (const e of all) by[e.date] = (by[e.date] || 0) + e.amt;
  // اللي اتصرف النهارده بيرجع للحساب الأول، وبعدين يتخصم من نصيب النهارده بس
  const spentToday = sum(S.tx.filter(t => t.date === now && isOut(t) && !t.ref && !t.rec && S.wallets.find(w => w.id === t.w && !w.save)));
  const days = diff(end, now) + 1; let c = start, perDay = Infinity, tight = '', short: { date: string; amt: number } | null = null, left = start;
  for (let i = 0, d = now; d <= far; i++, d = addDays(d, 1)) {
    c += by[d] || 0; if (d === end) left = c;
    if (i < days && (c + spentToday) / (i + 1) < perDay) { perDay = (c + spentToday) / (i + 1); tight = d; }
    if (i >= days && (c + spentToday) / days < perDay) { perDay = (c + spentToday) / days; tight = d; } // التزامات بعد المدة لازم يفضل ليها فلوس
    if (c < 0 && !short) short = { date: d, amt: -c };
  }
  const span = all.filter(e => e.date <= end), rate = Math.max(0, Math.floor(perDay / 1000) * 1000), undated = sum(S.debts.filter(d => d.dir === 'owe' && !d.due), debtLeft);
  return { start, end, days, left, perDay: rate, spentToday, today: rate - spentToday, undated, tight: tight === end ? '' : tight, short, income: till === 'income' && pay ? pay : null, ins: sum(span.filter(e => e.amt > 0)), outs: -sum(span.filter(e => e.amt < 0)), all };
}

// ---- دهب وأملاك
export const KARATS = [24, 22, 21, 18, 14];
export const GOLD: Record<string, [string, number, number]> = { // الاسم، الوزن بالملليجرام (0 = المستخدم بيكتبه)، العيار (0 = المستخدم بيختاره)
  gram: ['مشغولات بالجرام', 0, 0], pound: ['جنيه دهب', 8000, 21], half: ['نص جنيه', 4000, 21], quarter: ['ربع جنيه', 2000, 21], five: ['خمسة جنيه', 40000, 21], bar: ['سبيكة', 0, 24] };
export const ASSETS: Record<string, [string, string, string]> = { home: ['عقار', 'building-2', '#85572b'], car: ['عربية', 'car', '#1d5fe0'], land: ['أرض', 'map', '#3d7a1f'], shop: ['محل أو مشروع', 'store', '#9a5b00'], device: ['أجهزة', 'laptop', '#55596b'], other: ['حاجة تانية', 'gem', '#6741d9'] };
export const OZ = 31.1034768;
export const raw21 = (S: State, q: Quote | null) => q && q.cur === S.set.cur ? Math.round(q.oz / OZ * 21 / 24 * 1000) : 0;
// سعر جرام 21: العالمي محوّل لعملتك، ومظبوط بنسبة فرق السوق المحلي لو المستخدم كتب سعر محلي
export function gold21(S: State, q: Quote | null) { const r = raw21(S, q), g = S.set; return r && g.net ? g.gold21 ? g.goldRaw ? Math.round(r * g.gold21 / g.goldRaw) : g.gold21 : r : g.gold21; }
export const goldGrams = (S: State) => sum(S.gold, g => g.mg * g.count) / 1000;
export const goldValue = (g: Gold, p21: number) => Math.round(g.mg * g.count / 1e6 * p21 * g.karat / 21) * 1000;
export function worth(S: State, q: Quote | null, now = today()) {
  const p = gold21(S, q), cash = sum(S.wallets, w => walletBalance(S, w.id, now)), gold = sum(S.gold, g => goldValue(g, p)), assets = sum(S.assets, a => a.value), lent = sum(S.debts.filter(d => d.dir === 'lent'), debtLeft), owe = sum(S.debts.filter(d => d.dir === 'owe'), debtLeft), plans = sum(S.plans, planLeft);
  return { cash, gold, assets, lent, owe, plans, total: cash + gold + assets + lent - owe - plans };
}
// بيختار أحدث سعر سليم من اللي رد. أي رد شكله غلط بيتساب بدل ما يعرض رقم غلط
export function readQuote(r: { xaus?: any; live?: any; daily?: any }, cur: string, at = Date.now()): Quote | null {
  const sane = (usd: any) => { const n = Number(usd); return n > 300 && n < 100000 ? n : 0; }, day = r.daily?.xau, k = cur.toLowerCase(), dayUsd = sane(day?.usd), dayCur = Number(day?.[k]);
  const usd1 = sane(r.xaus?.spot_usd_oz), fx = cur === 'USD' ? 1 : Number(r.xaus?.fx_rates?.[cur]);
  if (usd1 && fx > 0) return { cur, oz: usd1 * fx, at, from: 'xaus.com' };
  const usd2 = r.live?.symbol === 'XAU' && r.live?.currency === 'USD' ? sane(r.live.price) : 0;
  if (usd2 && (cur === 'USD' || (dayUsd && dayCur > 0))) return { cur, oz: usd2 * (cur === 'USD' ? 1 : dayCur / dayUsd), at, from: 'gold-api.com' };
  return dayUsd && dayCur > 0 ? { cur, oz: dayCur, at, from: 'currency-api', ...(okDate(r.daily.date) ? { day: r.daily.date } : {}) } : null;
}

// ---- ميزانية كل تصنيف
export function capStatus(S: State, now = today()) {
  const [a, b] = range('month', 0, now), by: Record<string, number> = {}; for (const t of within(S.tx, a, b)) if (isOut(t)) by[t.cat] = (by[t.cat] || 0) + t.amt;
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
    const date = addDays(now, i), [a, z] = range('month', 0, date), spent = sum(within(S.tx, a, z).filter(isOut)), left = b - spent, days = diff(z, date) + 1;
    const label = !b ? 'صرفت الشهر ده' : left >= 0 ? 'فاضل من ميزانية الشهر' : 'عدّيت ميزانية الشهر بـ';
    return { date, label, amount: S.set.hide ? '••••' : m(b ? Math.abs(left) : spent), sub: S.set.hide ? 'المبلغ مخفي' : b && left > 0 ? `${m(Math.floor(left / days / 1000) * 1000)} في اليوم` : b ? `الميزانية ${m(b)}` : 'دوس + وسجل بسرعة', v: b ? Math.min(1, spent / b) : 0, over: !!b && left < 0 };
  });
}
export const isEmpty = (S: State) => !S.tx.length && !S.debts.length && !S.plans.length && !S.goals.length && !S.recs.length && !S.moves.length && !S.gold.length && !S.assets.length;
