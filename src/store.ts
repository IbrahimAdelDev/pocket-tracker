// الحالة كلها في مكان واحد: أي تعديل بيتحفظ فورًا على الجهاز، وليه تراجع.
import { useSyncExternalStore } from 'react';
import * as L from './logic';
import { read, write } from './storage';
import { schedule, tap } from './device';
import { updateWidget } from './widget';
import { cat } from './format';

export type Toast = { id: number; msg: string; undo?: () => void };
let S: L.State = L.fresh(), toast = null as Toast | null, snap: { S: L.State; toast: Toast | null } = { S, toast }, n = 0;
const subs = new Set<() => void>();
const emit = () => { snap = { S, toast }; subs.forEach(f => f()); };
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => { subs.delete(f); }; }, () => snap, () => snap);
export const get = () => S;

// حالة تالفة مبتتمسحش: التطبيق بيبدأ فاضي وبيعرض رسالة، والأصل بيفضل لحد أول حفظ
export function boot() {
  try { const j = read(); if (j) S = L.clean(JSON.parse(j)); } catch { say('مقدرناش نقرأ بياناتك المحفوظة. استرجع آخر نسخة احتياطية من الإعدادات'); }
  emit(); schedule(S); updateWidget(S); runAuto();
}
export function runAuto() { // الحركات المتكررة اللي ميعادها جه
  const r = L.runRecurring(S); if (r && put(r.next) && r.added.length) say(r.added.length === 1 ? `اتسجل تلقائي: ${r.added[0].note || cat(S, r.added[0].cat)[1]}` : `اتسجلت ${r.added.length} حركات متكررة`);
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
