// الحالة كلها في مكان واحد: أي تعديل بيتحفظ فورًا على الجهاز، وليه تراجع.
import { useSyncExternalStore } from 'react';
import * as L from './logic';
import { read, write } from './storage';
import { schedule, tap } from './device';
import { updateWidget } from './widget';
import { cat } from './format';

export type Toast = { id: number; msg: string; undo?: () => void };
type Snap = { S: L.State; toast: Toast | null; quote: L.Quote | null; loading: boolean; goldError: string };
let S: L.State = L.fresh(), toast = null as Toast | null, quote = null as L.Quote | null, loading = false, goldError = '', snap: Snap = { S, toast, quote, loading, goldError }, n = 0;
const subs = new Set<() => void>();
const emit = () => { snap = { S, toast, quote, loading, goldError }; subs.forEach(f => f()); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => snap, () => snap);
export const get = () => S;

// حالة تالفة مبتتمسحش: التطبيق بيبدأ فاضي وبيعرض رسالة، والأصل بيفضل لحد أول حفظ
export function boot() {
  try { const j = read(); if (j) S = L.clean(JSON.parse(j)); } catch { say('مقدرناش نقرأ بياناتك المحفوظة. استرجع آخر نسخة احتياطية من الإعدادات'); }
  try { const q = JSON.parse(read('quote') || 'null'); if (q && q.oz > 0) quote = q; } catch {}
  emit(); schedule(S); updateWidget(S); runAuto(); refreshGold();
}
// سعر الدهب: بيتطلب بس لو عندك دهب أو فاتح شاشته. الطلب مفيهوش أي بيانات عنك
function xhr(url: string): Promise<any> {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('GET', url); x.timeout = 10000; x.setRequestHeader('Accept', 'application/json');
    x.onload = () => { if (x.status !== 200) return no(new Error(String(x.status))); try { ok(JSON.parse(x.responseText)); } catch { no(new Error('رد غير مفهوم')); } };
    x.onerror = () => no(new Error('مفيش اتصال')); x.ontimeout = () => no(new Error('وقت الاتصال خلص')); x.send();
  });
}
async function viaFetch(url: string) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 10000);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error(String(r.status)); return await r.json(); } finally { clearTimeout(t); }
}
// كل مصدر بيتجرب بطريقتين اتصال، والأخطاء بتتجمع عشان تظهر للمستخدم لو كله فشل
async function pull(name: string, urls: string[], errs: string[]) {
  let why = ''; for (const u of urls) for (const get of [xhr, viaFetch]) try { return await get(u); } catch (e: any) { why ||= String(e?.message || e).slice(0, 60); }
  errs.push(`${name}: ${why}`); return null;
}
export async function refreshGold(force = false) {
  const cur = S.set.cur; if (!S.set.net || loading || (!force && !S.gold.length)) return; if (quote?.cur === cur && Date.now() - quote.at < (force ? 60_000 : 6 * 3600_000)) return;
  loading = true; goldError = ''; emit(); const errs: string[] = [], path = 'v1/currencies/xau.min.json';
  try {
    const [xaus, live, daily] = await Promise.all([pull('xaus', ['https://xaus.com/api/v1/spot'], errs), pull('gold-api', ['https://api.gold-api.com/price/XAU'], errs), pull('currency-api', [`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/${path}`, `https://latest.currency-api.pages.dev/${path}`], errs)]);
    const q = L.readQuote({ xaus, live, daily }, cur);
    if (q) { quote = q; try { write(JSON.stringify(q), 'quote'); } catch {} if (S.set.gold21 && !S.set.goldRaw) setting({ goldRaw: L.raw21(S, q) }); }
    else goldError = errs.join('، ') || 'الأسعار رجعت ناقصة';
  } finally { loading = false; emit(); }
}
export function runAuto() { // الحركات المتكررة اللي ميعادها جه
  const r = L.runRecurring(S); if (r && put(r.next) && r.added.length) say(r.added.length === 1 ? `اتسجل تلقائي: ${r.added[0].note || cat(S, r.added[0].cat)[1]}` : `اتسجلت ${r.added.length} حركات في ميعادها`);
  else updateWidget(S);
}
export function say(msg: string, undo?: () => void) { toast = { id: ++n, msg, undo }; emit(); }
export function hideToast(id: number) { if (toast?.id === id) { toast = null; emit(); } }
export function put(next: L.State) {
  S = next; emit();
  try { write(JSON.stringify(S)); } catch { say('التخزين فيه مشكلة، آخر تعديل متحفظش'); return false; }
  schedule(S); updateWidget(S); return true;
}
const copy = (): L.State => JSON.parse(JSON.stringify(S));
export function commit(msg: string, change: (s: L.State) => void) {
  const old = S, next = copy(); change(next); tap();
  const c = L.capCrossed(old, next), extra = c ? ` · ${cat(next, c.cat)[1]} ${c.v > 1 ? 'عدّى ميزانيته' : `وصل ${Math.round(c.v * 100)}% من ميزانيته`}` : '';
  if (put(next)) say(msg + extra, () => { put(old); });
}
export function setting(p: Partial<L.Settings>) { put({ ...S, set: { ...S.set, ...p } }); }
export function replace(next: L.State, msg: string) { const old = S; if (put(next)) say(msg, () => { put(old); }); }
