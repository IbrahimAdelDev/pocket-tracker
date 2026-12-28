import * as L from './logic';
const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const W = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'], WS = ['أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
const p = (s: string) => s.split('-').map(Number);
export const month = (s: string) => M[p(s)[1] - 1];
export const monthYear = (s: string) => `${month(s)} ${p(s)[0]}`;
export const short = (s: string) => `${p(s)[2]} ${month(s)}`;
export const full = (s: string) => `${short(s)} ${p(s)[0]}`;
export const weekday = (s: string) => WS[L.day(s).getDay()];
export const long = (s: string) => `${W[L.day(s).getDay()]} ${short(s)}`;
export const dayName = (s: string) => { const now = L.today(), n = L.diff(now, s); return n === 0 ? 'النهارده' : n === 1 ? 'امبارح' : n === -1 ? 'بكرة' : s.slice(0, 4) === now.slice(0, 4) ? long(s) : full(s); };
const days = (n: number) => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;
export const when = (n: number) => n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n > 0 ? `بعد ${days(n)}` : `متأخر ${days(-n)}`;
export const cur = (S: L.State) => L.CUR[S.set.cur];
export const ltr = (s: string) => `\u2066${s}\u2069`; // الرقم والإشارة يفضلوا بترتيبهم جوه النص العربي
export const money = (S: L.State, a: number, sign = '') => `\u200f${ltr(sign + L.num(a, cur(S)[1]))} ${cur(S)[0]}`;
export type Cat = [string, string, string, string];
export const cats = (S: L.State, t: L.Kind): Cat[] => [...L.CATS[t], ...S.cats.filter(c => c.type === t).map(c => [c.id, c.name, 'tag', '#4b5a78'] as Cat)];
export const cat = (S: L.State, id: string): Cat => [...cats(S, 'out'), ...cats(S, 'in')].find(c => c[0] === id) || [id, 'أخرى', 'tag', '#5f6470'];
