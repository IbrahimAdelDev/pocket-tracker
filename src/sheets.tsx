import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as L from './logic';
import * as F from './format';
import * as D from './device';
import { commit, get, replace, say, setting } from './store';
import { useTheme } from './theme';
import { Icon } from './icons';
import { Bar, Big, Btn, DateField, Form, Input, Link, Money, Mute, Round, Row, Rows, Seg, T, Tile, Toggle } from './ui';
import type { Owe } from './screens';

export type Sheet = { k: 'tx' | 'debt' | 'plan' | 'debtForm' | 'planForm' | 'settings'; id?: string };
type P = { S: L.State; s: Sheet; open: (s: Sheet) => void; close: () => void; owe: Owe; setOwe: (o: Owe) => void };
const text = (a?: number) => a ? String(a / 1000) : '';
const int = (s: string) => { const v = L.parseAmt(s, 0); return Number.isNaN(v) ? NaN : v / 1000; };
const Err = ({ children }: { children: string }) => children ? <T s={15} w={600} c={useTheme().bad} style={{ textAlign: 'center', marginBottom: 10 }} accessibilityRole="alert" accessibilityLiveRegion="assertive">{children}</T> : null;

// ---------- إطار الشيت: بيتسحب لتحت للإغلاق
export function SheetHost(p: P) {
  const t = useTheme(), i = useSafeAreaInsets(), { height: h } = useWindowDimensions(), y = useSharedValue(h), alive = useRef(true), ms = { duration: 300, easing: Easing.out(Easing.cubic), reduceMotion: ReduceMotion.System };
  const done = () => { if (alive.current) p.close(); };
  const close = () => { Keyboard.dismiss(); y.value = withTiming(h, { ...ms, duration: 220 }, ok => { if (ok) runOnJS(done)(); }); };
  useEffect(() => { alive.current = true; y.value = withTiming(0, ms); const b = BackHandler.addEventListener('hardwareBackPress', () => { close(); return true; }); return () => { alive.current = false; b.remove(); }; }, []);
  const pan = Gesture.Pan().onUpdate(e => { y.value = Math.max(0, e.translationY); }).onEnd(e => { if (e.translationY > 110 || e.velocityY > 900) runOnJS(close)(); else y.value = withTiming(0, ms); });
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] })), dim = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - y.value / h) * .45 }));
  const q = { ...p, close }, k = p.s.k;
  return <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
    <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: '#000' }, dim]}><Pressable style={{ flex: 1 }} onPress={close} accessibilityLabel="إغلاق" /></Animated.View>
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
      <Animated.View style={[{ backgroundColor: t.sheet, borderTopLeftRadius: 34, borderTopRightRadius: 34, maxHeight: h - i.top - 20, flexShrink: 1, width: '100%', maxWidth: 600, alignSelf: 'center', borderTopWidth: 1, borderColor: t.dark ? '#ffffff2e' : '#fff', overflow: 'hidden' }, move]}>
        <GestureDetector gesture={pan}><View style={{ paddingHorizontal: 18, paddingBottom: 12 }} collapsable={false}>
          <View style={{ width: 38, height: 5, borderRadius: 5, backgroundColor: t.mute, opacity: .5, alignSelf: 'center', marginVertical: 9 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}><T s={20} w={700} numberOfLines={1} style={{ flexShrink: 1 }} accessibilityRole="header">{title(p)}</T><Round icon="x" label="إغلاق" onPress={close} /></View>
        </View></GestureDetector>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: i.bottom + 18 }}>
          {k === 'tx' ? <TxForm key={p.s.id} {...q} /> : k === 'debt' ? <DebtView {...q} /> : k === 'plan' ? <PlanView {...q} /> : k === 'debtForm' ? <DebtForm {...q} /> : k === 'planForm' ? <PlanForm {...q} /> : <SettingsView {...q} />}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  </View>;
}
const title = ({ S, s, owe }: P) => ({ tx: s.id ? 'تعديل الحركة' : 'حركة جديدة', debt: S.debts.find(d => d.id === s.id)?.name || '', plan: S.plans.find(x => x.id === s.id)?.name || '', debtForm: s.id ? 'تعديل' : owe === 'lent' ? 'سلفة ليّا' : 'دين عليّا', planForm: s.id ? 'تعديل القسط' : 'قسط جديد', settings: 'الإعدادات' })[s.k];

// ---------- مصروف / دخل
const usable = (S: L.State, type: L.Kind, keep?: string) => F.cats(S, type).filter(c => !['plan', 'debt', 'back'].includes(c[0]) || c[0] === keep);
const lastCat = (S: L.State, type: L.Kind) => { const l = S.tx.filter(t => t.type === type && !t.ref).sort((a, b) => b.ts - a.ts)[0]?.cat, cs = usable(S, type); return cs.some(c => c[0] === l) ? l! : cs[0][0]; };
function TxForm({ S, s, close }: P) {
  const t = useTheme(), old = S.tx.find(x => x.id === s.id), [type, setType] = useState<L.Kind>(old?.type || 'out'), [cat, setCat] = useState(old?.cat || lastCat(S, 'out')), [amt, setAmt] = useState(text(old?.amt)), [note, setNote] = useState(old?.note || ''), [date, setDate] = useState(old?.date || L.today()), [fresh, setFresh] = useState<string | null>(null), [err, setErr] = useState('');
  const save = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح');
    commit(old ? 'اتعدلت' : type === 'in' ? 'الدخل اتسجل' : 'المصروف اتسجل', d => {
      let c = cat; const nc = fresh?.trim(); if (nc) { const e = d.cats.find(x => x.type === type && x.name === nc); c = e?.id || L.uid(); if (!e) d.cats.push({ id: c, type, name: nc }); }
      const o = { type, amt: a, cat: c, note: note.trim(), date }; if (old) Object.assign(d.tx.find(x => x.id === old.id)!, o); else d.tx.push({ id: L.uid(), ts: Date.now(), ...o });
    }); close();
  };
  const chip = (key: string, label: string, icon: ReactNode, on: boolean, press: () => void) => <Pressable key={key} onPress={press} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ width: '25%', padding: 2 }}><View style={{ alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 78, borderRadius: 18, borderWidth: 2, borderColor: on ? t.accent : 'transparent', backgroundColor: on ? t.dark ? '#3a3e48' : '#fff' : 'transparent' }}>{icon}<T s={12.5} w={500} numberOfLines={1} style={{ lineHeight: 18 }}>{label}</T></View></Pressable>;
  return <><Seg opts={[['out', 'مصروف'], ['in', 'دخل']]} value={type} onChange={v => { setType(v); setCat(lastCat(S, v)); setFresh(null); }} /><Money S={S} value={amt} onChange={setAmt} autoFocus={!old} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }} accessibilityRole="radiogroup">{usable(S, type, cat).map(c => chip(c[0], c[1], <Tile c={c} />, fresh === null && c[0] === cat, () => { setCat(c[0]); setFresh(null); }))}{chip('+', 'جديد', <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={20} color={t.ink} /></View>, fresh !== null, () => setFresh(''))}</View>
    {fresh !== null && <Form><Input label="اسم التصنيف" value={fresh} onChangeText={setFresh} maxLength={24} autoFocus placeholder="مثلًا: قهوة" /></Form>}
    <Form><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={120} placeholder="اختياري" /><DateField label="التاريخ" value={date} onChange={setDate} /></Form>
    <Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn>{old && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={() => { commit('اتحذفت', d => { d.tx = d.tx.filter(x => x.id !== old.id); }); close(); }}>حذف</Btn>}</>;
}

// ---------- الديون
const EditDel = ({ edit, del }: { edit: () => void; del: () => void }) => <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}><Btn icon="pencil" style={{ flex: 1 }} onPress={edit}>تعديل</Btn><Btn icon="trash-2" kind="del" style={{ flex: 1 }} onPress={del}>حذف</Btn></View>;
const Top = ({ S, label, a, v, sub, note }: { S: L.State; label: string; a: number; v: number; sub: string; note: string }) => <View style={{ marginBottom: 16 }}><Mute s={16} style={{ textAlign: 'center' }}>{label}</Mute><Big S={S} a={a} size={40} center /><Bar v={v} style={{ marginTop: 8, marginBottom: 8 }} /><Mute style={{ textAlign: 'center' }}>{sub}</Mute>{!!note && <T style={{ textAlign: 'center' }}>{note}</T>}</View>;
const unlink = (d: L.State, id: string) => d.tx.forEach(t => { if (t.ref?.id === id) delete t.ref; });
const dropPay = (d: L.State, pay: string) => { d.tx = d.tx.filter(t => t.ref?.pay !== pay); };
function DebtView({ S, s, open, close }: P) {
  const d = S.debts.find(x => x.id === s.id), left = d ? L.debtLeft(d) : 0, [amt, setAmt] = useState(text(left)), [date, setDate] = useState(L.today()), [log, setLog] = useState(d?.dir === 'owe'), [err, setErr] = useState('');
  if (!d) return null; const owe = d.dir === 'owe';
  const pay = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (a > left) return setErr(`الباقي ${F.money(S, left)} بس`); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح');
    commit(a === left ? 'الدين خلص' : 'اتسجل', n => { const id = L.uid(); n.debts.find(x => x.id === d.id)!.pays.push({ id, amt: a, date }); if (log) n.tx.push({ id: L.uid(), type: owe ? 'out' : 'in', cat: owe ? 'debt' : 'back', amt: a, note: d.name, date, ts: Date.now(), ref: { kind: 'debt', id: d.id, pay: id } }); }); close();
  };
  return <><Top S={S} label={left > 0 ? owe ? 'باقي عليك' : 'باقي ليك' : 'اتسدد بالكامل'} a={left > 0 ? left : d.amt} v={L.debtPaid(d) / d.amt} sub={`${left > 0 ? `اتسدد ${F.money(S, L.debtPaid(d))} من ${F.money(S, d.amt)} · ` : ''}${d.due ? `الميعاد ${F.full(d.due)}` : `من ${F.full(d.date)}`}`} note={d.note} />
    {left > 0 && <><Form><Input label={owe ? 'سددت' : 'استلمت'} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" /><DateField label="التاريخ" value={date} onChange={setDate} /><Toggle label={owe ? 'احسبها في المصروفات' : 'احسبها في الدخل'} value={log} onChange={setLog} /></Form><Err>{err}</Err><Btn kind="go" onPress={pay}>{owe ? 'سجل السداد' : 'سجل الاستلام'}</Btn></>}
    <EditDel edit={() => open({ k: 'debtForm', id: d.id })} del={() => { commit('اتحذف، والمدفوع فضل في الحركات', n => { n.debts = n.debts.filter(x => x.id !== d.id); unlink(n, d.id); }); close(); }} />
    {d.pays.length > 0 && <Rows inset={16}>{[...d.pays].sort((a, b) => a.date < b.date ? 1 : -1).map(p => <Row key={p.id} title={F.money(S, p.amt)} sub={F.dayName(p.date)} end={<Link c={useTheme().bad} onPress={() => { commit('السداد اتلغى', n => { const x = n.debts.find(x => x.id === d.id)!; x.pays = x.pays.filter(y => y.id !== p.id); dropPay(n, p.id); }); close(); }}>إلغاء</Link>} />)}</Rows>}</>;
}
async function wantNotify(has: boolean) { if (has && D.canNotify && !get().set.remind && !get().set.asked) { setting({ asked: true }); if (await D.askNotify().catch(() => false)) setting({ remind: true }); } }
function DebtForm({ S, s, close, owe, setOwe }: P) {
  const d = S.debts.find(x => x.id === s.id), [dir, setDir] = useState<'owe' | 'lent'>(d?.dir || (owe === 'lent' ? 'lent' : 'owe')), [amt, setAmt] = useState(text(d?.amt)), [name, setName] = useState(d?.name || ''), [date, setDate] = useState(d?.date || L.today()), [due, setDue] = useState(d?.due || ''), [note, setNote] = useState(d?.note || ''), [err, setErr] = useState('');
  const save = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!name.trim()) return setErr('اكتب اسم الشخص'); if (!L.okDate(date) || (due && !L.okDate(due))) return setErr('اختار تاريخ صحيح');
    if (d && a < L.debtPaid(d)) return setErr('المبلغ أقل من اللي اتسدد فعلًا'); if (d?.pays.length && dir !== d.dir) return setErr('فيه سداد متسجل، مينفعش تغير عليّا وليّا');
    const o = { dir, name: name.trim(), amt: a, date, due, note: note.trim() }; commit('اتحفظ', n => { if (d) Object.assign(n.debts.find(x => x.id === d.id)!, o); else n.debts.push({ id: L.uid(), pays: [], ...o }); }); setOwe(dir); close(); wantNotify(!!due);
  };
  return <><Seg opts={[['owe', 'عليّا'], ['lent', 'ليّا']]} value={dir} onChange={setDir} /><Money S={S} value={amt} onChange={setAmt} autoFocus={!d} /><Form><Input label="الشخص" value={name} onChangeText={setName} maxLength={60} placeholder="الاسم" /><DateField label="التاريخ" value={date} onChange={setDate} /><DateField label="ميعاد السداد" value={due} onChange={setDue} optional /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={200} placeholder="اختياري" /></Form><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- الأقساط
function PlanView({ S, s, open, close }: P) {
  const t = useTheme(), p = S.plans.find(x => x.id === s.id), [date, setDate] = useState(L.today()), [log, setLog] = useState(true); if (!p) return null; const n = L.planNext(p), now = L.today(), dn = L.planDone(p);
  const pay = () => { commit(n === p.count - 1 ? 'آخر قسط اتدفع' : `قسط ${n + 1} اتسجل`, d => { const id = L.uid(); d.plans.find(x => x.id === p.id)!.pays.push({ id, n, date }); if (log) d.tx.push({ id: L.uid(), type: 'out', cat: 'plan', amt: p.amt, note: `${p.name} · قسط ${n + 1}`, date, ts: Date.now(), ref: { kind: 'plan', id: p.id, pay: id } }); }); close(); };
  return <><Top S={S} label={n < 0 ? 'الأقساط خلصت' : 'الباقي'} a={n < 0 ? p.amt * p.count : L.planLeft(p)} v={dn / p.count} sub={`اتدفع ${dn} من ${p.count} · القسط ${F.money(S, p.amt)}`} note={p.note} />
    {n >= 0 && <><Form><DateField label="تاريخ الدفع" value={date} onChange={setDate} /><Toggle label="احسبه في المصروفات" value={log} onChange={setLog} /></Form><Btn kind="go" onPress={() => { if (L.okDate(date)) pay(); }}>{`دفعت قسط ${n + 1}`}</Btn></>}
    <EditDel edit={() => open({ k: 'planForm', id: p.id })} del={() => { commit('اتحذف، والمدفوع فضل في الحركات', d => { d.plans = d.plans.filter(x => x.id !== p.id); unlink(d, p.id); }); close(); }} />
    <Rows inset={16}>{Array.from({ length: p.count }, (_, i) => { const dt = L.planDate(p, i), done = L.planIsPaid(p, i), late = !done && dt < now, x = p.pays.find(y => y.n === i); return <Row key={i} title={`قسط ${i + 1}`} bad={late} sub={F.full(dt) + (late ? ' · متأخر' : '')} end={<View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>{done && <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Icon n="check" size={19} color={t.in} /><T w={600} c={t.in}>اتدفع</T></View>}{x && <Link c={t.bad} onPress={() => { commit('القسط رجع غير مدفوع', d => { const q = d.plans.find(y => y.id === p.id)!; q.pays = q.pays.filter(y => y.id !== x.id); dropPay(d, x.id); }); close(); }}>إلغاء</Link>}</View>} />; })}</Rows></>;
}
function PlanForm({ S, s, close, setOwe }: P) {
  const p = S.plans.find(x => x.id === s.id), [amt, setAmt] = useState(text(p?.amt)), [name, setName] = useState(p?.name || ''), [count, setCount] = useState(p ? String(p.count) : ''), [before, setBefore] = useState(p?.before ? String(p.before) : ''), [first, setFirst] = useState(p?.first || L.today()), [every, setEvery] = useState(String(p?.every || 1)), [note, setNote] = useState(p?.note || ''), [err, setErr] = useState('');
  const a = L.parseAmt(amt, F.cur(S)[1]), c = int(count), b = before.trim() ? int(before) : 0;
  const save = () => {
    if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!name.trim()) return setErr('اكتب اسم القسط'); if (!(c >= 1 && c <= 600)) return setErr('عدد الأقساط لازم يكون من 1 لـ 600'); if (!(b >= 0 && b <= c)) return setErr('المدفوع قبل كده أكبر من عدد الأقساط'); if (!L.okDate(first)) return setErr('اختار تاريخ صحيح');
    if (p?.pays.length && (a !== p.amt || b !== p.before)) return setErr('فيه أقساط اتسجلت، ألغيها الأول عشان تغير القيمة أو المدفوع قبل كده'); if (p?.pays.some(x => x.n >= c)) return setErr('فيه أقساط مدفوعة بعد العدد ده');
    const o = { name: name.trim(), amt: a, count: c, before: b, first, every: +every, note: note.trim() }; commit('اتحفظ', d => { if (p) Object.assign(d.plans.find(x => x.id === p.id)!, o); else d.plans.push({ id: L.uid(), pays: [], ...o }); }); setOwe('plan'); close(); wantNotify(true);
  };
  return <><Mute s={16} style={{ textAlign: 'center' }}>قيمة القسط الواحد</Mute><Money S={S} value={amt} onChange={setAmt} autoFocus={!p} /><Form><Input label="اسم القسط" value={name} onChangeText={setName} maxLength={60} placeholder="مثلًا: الموبايل" /><Input label="عدد الأقساط" value={count} onChangeText={setCount} keyboardType="number-pad" placeholder="12" /><Input label="اتدفع منهم قبل كده" value={before} onChangeText={setBefore} keyboardType="number-pad" placeholder="0" /><DateField label="ميعاد أول قسط" value={first} onChange={setFirst} /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={200} placeholder="اختياري" /></Form>
    <Mute style={{ marginStart: 6, marginBottom: 6 }}>التكرار</Mute><Seg opts={[['1', 'شهر'], ['3', '3 شهور'], ['6', '6 شهور'], ['12', 'سنة']]} value={every} onChange={setEvery} />{a > 0 && c > 0 && c <= 600 && <Mute style={{ textAlign: 'center', marginBottom: 12 }}>الإجمالي {F.money(S, a * c)}</Mute>}<Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- الإعدادات
function SettingsView({ S, close }: P) {
  const t = useTheme(), s = S.set, [budget, setBudget] = useState(text(s.budget)), [err, setErr] = useState(''), [sure, setSure] = useState(false), curs = Object.keys(L.CUR);
  const saveBudget = () => { const v = budget.trim() ? L.parseAmt(budget, F.cur(S)[1]) : 0; if (Number.isNaN(v)) return setErr('الميزانية لازم تكون رقم'); setErr(''); if (v !== s.budget) setting({ budget: v }); };
  const latest = useRef(saveBudget); latest.current = saveBudget; useEffect(() => () => latest.current(), []);
  const out = (name: string, body: string, mime: string) => D.shareFile(name, body, mime).catch(() => setErr('الملف متحفظش، جرب تاني'));
  const restore = async () => { let j; try { j = await D.pickText(); if (!j) return; const n = L.clean(JSON.parse(j)); setBudget(text(n.set.budget)); replace(n, `رجعت ${n.tx.length} حركة`); close(); } catch { setErr('الملف ده مش نسخة احتياطية سليمة، وبياناتك زي ما هي'); } };
  const H = ({ children }: { children: string }) => <Mute style={{ marginStart: 6, marginBottom: 6 }}>{children}</Mute>, ic = (n: string, c = t.ink) => <Icon n={n} color={c} />;
  return <><H>المظهر</H><Seg opts={[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']]} value={s.theme} onChange={theme => setting({ theme })} />
    <Form><Input label="ميزانية الشهر" value={budget} onChangeText={setBudget} onEndEditing={saveBudget} keyboardType="decimal-pad" placeholder="من غير حد" />{D.canNotify && <Toggle label="تنبيه قبل مواعيد السداد" value={s.remind} onChange={async v => { if (v && !await D.askNotify().catch(() => false)) return setErr('فعّل الإشعارات للتطبيق من إعدادات الموبايل'); setting({ remind: v }); }} />}<Toggle label="إيقاف الشفافية (أخف على الموبايل)" value={s.flat} onChange={flat => setting({ flat })} /></Form>
    <H>العملة</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>{curs.map(k => <Pressable key={k} onPress={() => setting({ cur: k })} accessibilityRole="radio" accessibilityState={{ checked: k === s.cur }} style={{ minHeight: 44, paddingHorizontal: 15, borderRadius: 99, justifyContent: 'center', backgroundColor: k === s.cur ? t.solid : t.fill }}><T s={14.5} w={600} c={k === s.cur ? '#fff' : t.ink}>{L.CUR[k][2]}</T></Pressable>)}</View>
    <Err>{err}</Err><H>بياناتك</H><Rows inset={50}>{[
      <Row key="b" lead={ic('share')} title="نسخة احتياطية" sub="ملف تحفظه وترجعه على أي موبايل" onPress={() => out(`pocket-backup-${L.today()}.json`, JSON.stringify(S), 'application/json')} />,
      <Row key="r" lead={ic('upload')} title="استرجاع نسخة" sub="بتستبدل البيانات الحالية" onPress={restore} />,
      <Row key="c" lead={ic('list')} title="تصدير لـ Excel" sub="ملف CSV بكل الحركات" onPress={() => out(`pocket-${L.today()}.csv`, L.csv(S, c => F.cat(S, c)[1]), 'text/csv')} />,
      <Row key="w" lead={ic('trash-2', t.bad)} title={sure ? 'متأكد؟ دوس تاني للمسح' : 'مسح كل البيانات'} onPress={() => { if (!sure) return setSure(true); setBudget(''); replace({ ...L.fresh(), set: { ...s, budget: 0 } }, 'كل البيانات اتمسحت'); close(); }} />]}</Rows>
    <Mute style={{ margin: 6, marginTop: 14 }}>كل بياناتك على الجهاز ده بس. لو مسحت التطبيق هتتمسح معاه، فخد نسخة احتياطية كل فترة.</Mute>
    <View style={{ marginTop: 18, marginHorizontal: 6, alignItems: 'flex-start' }}><Mute>Project initiated & engineered by</Mute><Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL('https://www.linkedin.com/in/ibrahimadeldev').catch(() => say('مقدرناش نفتح الرابط'))}><T w={600}>Ibrahim Adel Elkerdawy</T></Pressable><Mute s={13.5}>Project Lead · Backend Developer · Web Developer</Mute></View></>;
}
