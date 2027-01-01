import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Keyboard, KeyboardAvoidingView, Linking, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, ReduceMotion, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as L from './logic';
import * as F from './format';
import * as D from './device';
import { commit, get, refreshGold, replace, say, setting } from './store';
import { backupInfo, canBackup, disableBackup, enableBackup } from './backup';
import { useTheme } from './theme';
import { Icon } from './icons';
import { Bar, Big, Btn, Card, Chips, DateField, Form, Input, Link, Money, Mute, Round, Row, Rows, Seg, T, Tile, Toggle } from './ui';
import type { Owe } from './screens';

export type Sheet = { k: 'tx' | 'debt' | 'plan' | 'debtForm' | 'planForm' | 'settings' | 'rec' | 'recs' | 'caps' | 'wallet' | 'walletForm' | 'move' | 'goal' | 'goalForm' | 'flow' | 'gold' | 'goldForm' | 'assets' | 'assetForm' | 'worth' | 'now'; id?: string };
type P = { S: L.State; quote: L.Quote | null; loading: boolean; goldError: string; s: Sheet; open: (s: Sheet) => void; close: () => void; owe: Owe; setOwe: (o: Owe) => void };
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
        <ScrollView key={k + (p.s.id || '')} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: i.bottom + 18 }}>
          {k === 'tx' || k === 'rec' ? <TxForm {...q} /> : k === 'now' ? <NowForm {...q} /> : k === 'flow' ? <FlowView {...q} /> : k === 'gold' ? <GoldView {...q} /> : k === 'goldForm' ? <GoldForm {...q} /> : k === 'assets' ? <AssetsView {...q} /> : k === 'assetForm' ? <AssetForm {...q} /> : k === 'worth' ? <WorthView {...q} /> : k === 'recs' ? <RecsView {...q} /> : k === 'caps' ? <CapsView {...q} /> : k === 'wallet' ? <WalletView {...q} /> : k === 'walletForm' ? <WalletForm {...q} /> : k === 'move' ? <MoveForm {...q} /> : k === 'goal' ? <GoalView {...q} /> : k === 'goalForm' ? <GoalForm {...q} /> : k === 'debt' ? <DebtView {...q} /> : k === 'plan' ? <PlanView {...q} /> : k === 'debtForm' ? <DebtForm {...q} /> : k === 'planForm' ? <PlanForm {...q} /> : <SettingsView {...q} />}
        </ScrollView>
      </Animated.View>
    </KeyboardAvoidingView>
  </View>;
}
const title = ({ S, s, owe }: P) => ({ tx: s.id ? 'تعديل الحركة' : 'حركة جديدة', debt: S.debts.find(d => d.id === s.id)?.name || '', plan: S.plans.find(x => x.id === s.id)?.name || '', debtForm: s.id ? 'تعديل' : owe === 'lent' ? 'سلفة ليّا' : 'دين عليّا', planForm: s.id ? 'تعديل القسط' : 'قسط جديد', settings: 'الإعدادات', rec: s.id ? 'تعديل الميعاد' : 'دخل أو مصروف متوقع', now: 'معاك كام دلوقتي؟', flow: 'تصرف كام في اليوم', gold: 'الدهب', goldForm: s.id ? 'تعديل الدهب' : 'ضيف دهب', assets: 'الأملاك', assetForm: s.id ? 'تعديل' : 'ضيف من أملاكك', worth: 'صافي اللي تملكه', recs: 'المواعيد', caps: 'ميزانية التصنيفات', wallet: S.wallets.find(w => w.id === s.id)?.name || '', walletForm: s.id ? 'تعديل المحفظة' : 'محفظة جديدة', move: s.id ? 'تعديل التحويل' : 'تحويل بين المحافظ', goal: S.goals.find(g => g.id === s.id)?.name || '', goalForm: s.id ? 'تعديل الهدف' : 'هدف جديد' })[s.k];

// ---------- مصروف / دخل
const usable = (S: L.State, type: L.Kind, keep?: string) => F.cats(S, type).filter(c => !['plan', 'debt', 'back', 'loan', 'lend'].includes(c[0]) || c[0] === keep);
const lastCat = (S: L.State, type: L.Kind) => { const l = S.tx.filter(t => t.type === type && !t.ref).sort((a, b) => b.ts - a.ts)[0]?.cat, cs = usable(S, type); return cs.some(c => c[0] === l) ? l! : cs[0][0]; };
const lastWallet = (S: L.State) => [...S.tx].filter(t => S.wallets.some(w => w.id === t.w)).sort((a, b) => b.ts - a.ts)[0]?.w || S.wallets[0].id;
const EVERY = L.EVERY.map(n => [String(n), F.every(n)] as [string, string]);
export function WalletPick({ S, value, onChange, label = 'المحفظة', none, hint }: { S: L.State; value?: string; onChange: (id: string) => void; label?: string; none?: string; hint?: string }) {
  const t = useTheme(); if (S.wallets.length < 2 && !none) return null; const all = [...S.wallets, ...(none ? [{ id: '', name: none, icon: 'check' }] : [])];
  return <View style={{ marginBottom: 14 }}><Mute style={{ marginStart: 6, marginBottom: 5 }}>{label}</Mute><View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{all.map(w => { const on = w.id === value; return <Pressable key={w.id || 'none'} onPress={() => onChange(w.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ minHeight: 44, flexDirection: 'row', gap: 7, alignItems: 'center', borderRadius: 99, paddingHorizontal: 14, backgroundColor: on ? t.solid : t.fill }}><Icon n={w.icon} size={18} color={on ? '#fff' : t.ink} /><T s={14.5} w={600} c={on ? '#fff' : t.ink}>{w.name}</T></Pressable>; })}</View>{value === '' && !!hint && <Mute style={{ marginTop: 7, marginHorizontal: 6 }}>{hint}</Mute>}</View>;
}
function TxForm({ S, s, close }: P) {
  const rec = s.k === 'rec' ? S.recs.find(r => r.id === s.id) : undefined, isRec = s.k === 'rec', tx = isRec ? undefined : S.tx.find(x => x.id === s.id), old = tx || (rec && { ...rec, date: L.recDate(rec) });
  const [picked, setPicked] = useState<string | undefined>(old?.w), [rep, setRep] = useState(rec ? rec.times !== 1 : isRec), [times, setTimes] = useState(rec && rec.times > 1 ? String(rec.times - rec.n) : ''), [auto, setAuto] = useState(rec?.auto ?? true), [every, setEvery] = useState(String(rec?.every ?? 1));
  const t = useTheme(), [type, setType] = useState<L.Kind>(old?.type || 'out'), [cat, setCat] = useState(old?.cat || lastCat(S, 'out')), [amt, setAmt] = useState(text(old?.amt)), [note, setNote] = useState(old?.note || ''), [date, setDate] = useState(old?.date || L.today()), [fresh, setFresh] = useState<string | null>(null), [err, setErr] = useState('');
  const base = lastWallet(S), known = S.wallets.find(x => x.id === base)?.at, w = picked ?? (known && date < known ? '' : base); // رصيد اتكتب بعد تاريخ الحركة = الحركة محسوبة فيه خلاص
  const save = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح');
    const later = isRec || rep || (!tx && date > L.today()), left = rep ? times.trim() ? int(times) : 0 : 1; if (later && !(left >= 0 && left <= 1000)) return setErr('عدد المرات لازم يكون رقم'); // تاريخ جاي = ميعاد متوقع، مش حركة حصلت
    if (later && date < L.addDays(L.today(), -31)) return setErr('أول ميعاد للتكرار لازم يكون في آخر 31 يوم أو بعد كده');
    commit(old ? 'اتعدلت' : later && (date > L.today() || !auto) ? auto ? 'هتتسجل لوحدها في ميعادها' : 'هنسألك عليها في ميعادها' : type === 'in' ? 'الدخل اتسجل' : 'المصروف اتسجل', d => {
      let c = cat; const nc = fresh?.trim(); if (nc) { const e = d.cats.find(x => x.type === type && x.name === nc); c = e?.id || L.uid(); if (!e) d.cats.push({ id: c, type, name: nc }); }
      const o = { type, amt: a, cat: c, note: note.trim(), w };
      if (later) {
        const same = rec && L.recDate(rec) === date && rec.every === +every, r = { ...o, every: +every, auto, times: left && same ? rec!.n + left : left, ...(same ? {} : { anchor: date, n: 0 }) };
        if (rec) Object.assign(d.recs.find(x => x.id === rec.id)!, r); else d.recs.push({ id: L.uid(), off: false, anchor: date, n: 0, ...r });
        const go = L.runRecurring(d); if (go) { d.recs = go.next.recs; d.tx = go.next.tx; d.plans = go.next.plans; }
      } else if (tx) Object.assign(d.tx.find(x => x.id === tx.id)!, o, { date }); else d.tx.push({ id: L.uid(), ts: Date.now(), ...o, date });
    }); close();
  };
  const chip = (key: string, label: string, icon: ReactNode, on: boolean, press: () => void) => <Pressable key={key} onPress={press} accessibilityRole="radio" accessibilityState={{ checked: on }} style={{ width: '25%', padding: 2 }}><View style={{ alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 78, borderRadius: 18, borderWidth: 2, borderColor: on ? t.accent : 'transparent', backgroundColor: on ? t.dark ? '#3a3e48' : '#fff' : 'transparent' }}>{icon}<T s={12.5} w={500} numberOfLines={1} style={{ lineHeight: 18 }}>{label}</T></View></Pressable>;
  return <><Seg opts={[['out', 'مصروف'], ['in', 'دخل']]} value={type} onChange={v => { setType(v); setCat(lastCat(S, v)); setFresh(null); }} /><Money S={S} value={amt} onChange={setAmt} autoFocus={!old} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }} accessibilityRole="radiogroup">{usable(S, type, cat).map(c => chip(c[0], c[1], <Tile c={c} />, fresh === null && c[0] === cat, () => { setCat(c[0]); setFresh(null); }))}{chip('+', 'جديد', <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center' }}><Icon n="plus" size={20} color={t.ink} /></View>, fresh !== null, () => setFresh(''))}</View>
    {fresh !== null && <Form><Input label="اسم التصنيف" value={fresh} onChangeText={setFresh} maxLength={24} autoFocus placeholder="مثلًا: قهوة" /></Form>}
    <Form><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={120} placeholder="اختياري" /><DateField label={isRec ? 'الميعاد الجاي' : 'التاريخ'} value={date} onChange={setDate} />{!tx && <Toggle label="تتكرر" value={rep} onChange={setRep} />}{rep && <Input label="كام مرة" value={times} onChangeText={setTimes} keyboardType="number-pad" placeholder="على طول" />}{!tx && (rep || isRec || date > L.today()) && <Toggle label="تتسجل لوحدها في ميعادها" value={auto} onChange={setAuto} />}</Form>
    {rep && <Chips opts={EVERY} value={every} onChange={setEvery} label="التكرار" />}{!tx && !auto && (rep || isRec || date > L.today()) && <Mute style={{ textAlign: 'center', marginBottom: 12 }}>لما ييجي الميعاد هنسألك: حصل ولا لسه؟</Mute>}<WalletPick S={S} value={w} onChange={setPicked} label={type === 'out' ? 'تتخصم من' : 'تتضاف على'} none={type === 'out' ? 'مخصومة قبل كده' : 'محسوبة قبل كده'} hint="هتظهر في تقارير الشهر، ورصيدك هيفضل زي ما هو." />
    <Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn>{rec && <Btn style={{ marginTop: 10 }} onPress={() => { commit(rec.off ? 'رجعت تشتغل' : 'اتوقفت', d => { d.recs = d.recs.map(r => r.id !== rec.id ? r : r.off ? L.recResume(r) : { ...r, off: true }); }); close(); }}>{rec.off ? 'شغّلها تاني' : 'وقّفها مؤقتًا'}</Btn>}{old && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={() => { commit('اتحذفت', d => { if (rec) d.recs = d.recs.filter(x => x.id !== rec.id); else d.tx = d.tx.filter(x => x.id !== old.id); }); close(); }}>حذف</Btn>}</>;
}

// ---------- الديون
const EditDel = ({ edit, del }: { edit: () => void; del: () => void }) => <View style={{ flexDirection: 'row', gap: 10, marginVertical: 14 }}><Btn icon="pencil" style={{ flex: 1 }} onPress={edit}>تعديل</Btn><Btn icon="trash-2" kind="del" style={{ flex: 1 }} onPress={del}>حذف</Btn></View>;
const Top = ({ S, label, a, v, sub, note }: { S: L.State; label: string; a: number; v: number; sub: string; note: string }) => <View style={{ marginBottom: 16 }}><Mute s={16} style={{ textAlign: 'center' }}>{label}</Mute><Big S={S} a={a} size={40} center /><Bar v={v} style={{ marginTop: 8, marginBottom: 8 }} /><Mute style={{ textAlign: 'center' }}>{sub}</Mute>{!!note && <T style={{ textAlign: 'center' }}>{note}</T>}</View>;
const unlink = (d: L.State, id: string) => d.tx.forEach(t => { if (t.ref?.id === id) delete t.ref; });
const dropPay = (d: L.State, pay: string) => { d.tx = d.tx.filter(t => t.ref?.pay !== pay); };
function DebtView({ S, s, open, close }: P) {
  const d = S.debts.find(x => x.id === s.id), left = d ? L.debtLeft(d) : 0, [amt, setAmt] = useState(text(left)), [date, setDate] = useState(L.today()), [log, setLog] = useState(false), [w, setW] = useState(lastWallet(S)), [err, setErr] = useState('');
  if (!d) return null; const owe = d.dir === 'owe';
  const pay = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (a > left) return setErr(`الباقي ${F.money(S, left)} بس`); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح');
    commit(a === left ? 'الدين خلص' : 'اتسجل', n => { const id = L.uid(); n.debts.find(x => x.id === d.id)!.pays.push({ id, amt: a, date }); if (w || log) n.tx.push({ id: L.uid(), type: owe ? 'out' : 'in', cat: owe ? 'debt' : 'back', amt: a, note: d.name, date, ts: Date.now(), w, x: !log, ref: { kind: 'debt', id: d.id, pay: id } }); }); close();
  };
  return <><Top S={S} label={left > 0 ? owe ? 'باقي عليك' : 'باقي ليك' : 'اتسدد بالكامل'} a={left > 0 ? left : d.amt} v={L.debtPaid(d) / d.amt} sub={`${left > 0 ? `اتسدد ${F.money(S, L.debtPaid(d))} من ${F.money(S, d.amt)} · ` : ''}${d.due ? `الميعاد ${F.full(d.due)}` : `من ${F.full(d.date)}`}`} note={d.note} />
    {left > 0 && <><Form><Input label={owe ? 'سددت' : 'استلمت'} value={amt} onChangeText={setAmt} keyboardType="decimal-pad" /><DateField label="التاريخ" value={date} onChange={setDate} /></Form><WalletPick S={S} value={w} onChange={setW} label={owe ? 'اتدفع من' : 'دخل في'} none={owe ? 'مخصوم قبل كده' : 'محسوب قبل كده'} hint="الدين هيقل، ورصيدك هيفضل زي ما هو." /><Form><Toggle label={owe ? 'احسبه كمان في المصروف' : 'احسبه كمان في الدخل'} value={log} onChange={setLog} /></Form><Mute style={{ textAlign: 'center', marginBottom: 12 }}>{owe ? 'سداد الدين مش مصروف جديد، فسيبها مقفولة لو سجلت اللي صرفته من السلفة.' : 'دي فلوسك ورجعتلك، مش دخل جديد.'}</Mute><Err>{err}</Err><Btn kind="go" onPress={pay}>{owe ? 'سجل السداد' : 'سجل الاستلام'}</Btn></>}
    <EditDel edit={() => open({ k: 'debtForm', id: d.id })} del={() => { commit(d.pays.length ? 'اتحذف، والمدفوع فضل في الحركات' : 'الدين اتحذف', n => L.dropDebt(n, d.id)); close(); }} />
    {d.pays.length > 0 && <Rows inset={16}>{[...d.pays].sort((a, b) => a.date < b.date ? 1 : -1).map(p => <Row key={p.id} title={F.money(S, p.amt)} sub={F.dayName(p.date)} end={<Link c={useTheme().bad} onPress={() => { commit('السداد اتلغى', n => { const x = n.debts.find(x => x.id === d.id)!; x.pays = x.pays.filter(y => y.id !== p.id); dropPay(n, p.id); }); close(); }}>إلغاء</Link>} />)}</Rows>}</>;
}
async function wantNotify(has: boolean) { if (has && D.canNotify && !get().set.remind && !get().set.asked) { setting({ asked: true }); if (await D.askNotify().catch(() => false)) setting({ remind: true }); } }
function DebtForm({ S, s, close, owe, setOwe }: P) {
  const d = S.debts.find(x => x.id === s.id), [dir, setDir] = useState<'owe' | 'lent'>(d?.dir || (owe === 'lent' ? 'lent' : 'owe')), [amt, setAmt] = useState(text(d?.amt)), [name, setName] = useState(d?.name || ''), [date, setDate] = useState(d?.date || L.today()), [due, setDue] = useState(d?.due || ''), [note, setNote] = useState(d?.note || ''), [w, setW] = useState<string | undefined>(d ? L.debtCash(S, d.id) : undefined), [err, setErr] = useState('');
  const save = () => {
    const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (w === undefined) return setErr(dir === 'owe' ? 'اختار الفلوس دخلت فين، أو إنها محسوبة في رصيدك خلاص' : 'اختار الفلوس خرجت منين، أو إنها مخصومة من رصيدك خلاص'); if (!name.trim()) return setErr('اكتب اسم الشخص'); if (!L.okDate(date) || (due && !L.okDate(due))) return setErr('اختار تاريخ صحيح');
    if (d && a < L.debtPaid(d)) return setErr('المبلغ أقل من اللي اتسدد فعلًا'); if (d?.pays.length && dir !== d.dir) return setErr('فيه سداد متسجل، مينفعش تغير عليّا وليّا');
    const o = { dir, name: name.trim(), amt: a, date, due, note: note.trim() }; commit('اتحفظ', n => { const id = d?.id || L.uid(); if (d) Object.assign(n.debts.find(x => x.id === id)!, o); else n.debts.push({ id, pays: [], ...o }); L.setDebtCash(n, id, w); }); setOwe(dir); close(); wantNotify(!!due);
  };
  return <><Seg opts={[['owe', 'عليّا'], ['lent', 'ليّا']]} value={dir} onChange={setDir} /><Money S={S} value={amt} onChange={setAmt} autoFocus={!d} /><Form><Input label="الشخص" value={name} onChangeText={setName} maxLength={60} placeholder="الاسم" /><DateField label="التاريخ" value={date} onChange={setDate} /><DateField label="ميعاد السداد" value={due} onChange={setDue} optional /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={200} placeholder="اختياري" /></Form>
    <WalletPick S={S} value={w} onChange={setW} label={dir === 'owe' ? 'الفلوس دخلت في' : 'الفلوس خرجت من'} none={dir === 'owe' ? 'محسوبة في رصيدي خلاص' : 'مخصومة من رصيدي خلاص'} hint="الدين هيتسجل، ورصيدك هيفضل زي ما هو." /><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- الأقساط
function PlanView({ S, s, open, close }: P) {
  const t = useTheme(), p = S.plans.find(x => x.id === s.id), [date, setDate] = useState(L.today()), [log, setLog] = useState(true), [w, setW] = useState(lastWallet(S)); if (!p) return null; const n = L.planNext(p), now = L.today(), dn = L.planDone(p);
  const pay = () => { commit(n === p.count - 1 ? 'آخر قسط اتدفع' : `قسط ${n + 1} اتسجل`, d => { const id = L.uid(); d.plans.find(x => x.id === p.id)!.pays.push({ id, n, date }); if (w || log) d.tx.push({ id: L.uid(), type: 'out', cat: 'plan', amt: p.amt, note: `${p.name} · قسط ${n + 1}`, date, ts: Date.now(), w, x: !log, ref: { kind: 'plan', id: p.id, pay: id } }); }); close(); };
  return <><Top S={S} label={n < 0 ? 'الأقساط خلصت' : 'الباقي'} a={n < 0 ? p.amt * p.count : L.planLeft(p)} v={dn / p.count} sub={`اتدفع ${dn} من ${p.count} · القسط ${F.money(S, p.amt)}`} note={p.note} />
    {n >= 0 && <><Form><DateField label="تاريخ الدفع" value={date} onChange={setDate} /><Toggle label="احسبه في المصروفات" value={log} onChange={setLog} /></Form><WalletPick S={S} value={w} onChange={setW} label="اتدفع من" none="مخصوم قبل كده" hint="القسط هيتعلّم مدفوع، ورصيدك هيفضل زي ما هو." /><Btn kind="go" onPress={() => { if (L.okDate(date)) pay(); }}>{`دفعت قسط ${n + 1}`}</Btn></>}
    <EditDel edit={() => open({ k: 'planForm', id: p.id })} del={() => { commit('اتحذف، والمدفوع فضل في الحركات', d => { d.plans = d.plans.filter(x => x.id !== p.id); unlink(d, p.id); }); close(); }} />
    <Rows inset={16}>{Array.from({ length: p.count }, (_, i) => { const dt = L.planDate(p, i), done = L.planIsPaid(p, i), late = !done && dt < now, x = p.pays.find(y => y.n === i); return <Row key={i} title={`قسط ${i + 1}`} bad={late} sub={F.full(dt) + (late ? ' · متأخر' : '')} end={<View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>{done && <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Icon n="check" size={19} color={t.in} /><T w={600} c={t.in}>اتدفع</T></View>}{x && <Link c={t.bad} onPress={() => { commit('القسط رجع غير مدفوع', d => { const q = d.plans.find(y => y.id === p.id)!; q.pays = q.pays.filter(y => y.id !== x.id); dropPay(d, x.id); }); close(); }}>إلغاء</Link>}</View>} />; })}</Rows></>;
}
function PlanForm({ S, s, close, setOwe }: P) {
  const p = S.plans.find(x => x.id === s.id), [amt, setAmt] = useState(text(p?.amt)), [name, setName] = useState(p?.name || ''), [count, setCount] = useState(p ? String(p.count) : ''), [before, setBefore] = useState(p?.before ? String(p.before) : ''), [first, setFirst] = useState(p?.first || L.today()), [every, setEvery] = useState(String(p?.every ?? 1)), [auto, setAuto] = useState(!!p?.auto), [w, setW] = useState(p?.w || lastWallet(S)), [note, setNote] = useState(p?.note || ''), [err, setErr] = useState('');
  const a = L.parseAmt(amt, F.cur(S)[1]), c = int(count), b = before.trim() ? int(before) : 0;
  const save = () => {
    if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!name.trim()) return setErr('اكتب اسم القسط'); if (!(c >= 1 && c <= 600)) return setErr('عدد الأقساط لازم يكون من 1 لـ 600'); if (!(b >= 0 && b <= c)) return setErr('المدفوع قبل كده أكبر من عدد الأقساط'); if (!L.okDate(first)) return setErr('اختار تاريخ صحيح');
    if (p?.pays.length && (a !== p.amt || b !== p.before)) return setErr('فيه أقساط اتسجلت، ألغيها الأول عشان تغير القيمة أو المدفوع قبل كده'); if (p?.pays.some(x => x.n >= c)) return setErr('فيه أقساط مدفوعة بعد العدد ده');
    const o = { name: name.trim(), amt: a, count: c, before: b, first, every: +every, note: note.trim(), auto, w }; if (auto && L.stepDate(first, +every, b) < L.addDays(L.today(), -31)) return setErr('فيه أقساط قديمة لسه متسجلتش. اكتب عددها في «اتدفع منهم قبل كده» الأول');
    commit('اتحفظ', d => { if (p) Object.assign(d.plans.find(x => x.id === p.id)!, o); else d.plans.push({ id: L.uid(), pays: [], ...o }); const go = L.runRecurring(d); if (go) { d.recs = go.next.recs; d.tx = go.next.tx; d.plans = go.next.plans; } }); setOwe('plan'); close(); wantNotify(true);
  };
  return <><Mute s={16} style={{ textAlign: 'center' }}>قيمة القسط الواحد</Mute><Money S={S} value={amt} onChange={setAmt} autoFocus={!p} /><Form><Input label="اسم القسط" value={name} onChangeText={setName} maxLength={60} placeholder="مثلًا: الموبايل" /><Input label="عدد الأقساط" value={count} onChangeText={setCount} keyboardType="number-pad" placeholder="12" /><Input label="اتدفع منهم قبل كده" value={before} onChangeText={setBefore} keyboardType="number-pad" placeholder="0" /><DateField label="ميعاد أول قسط" value={first} onChange={setFirst} /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={200} placeholder="اختياري" /><Toggle label="يتخصم لوحده في ميعاده" value={auto} onChange={setAuto} /></Form>
    <Chips opts={EVERY} value={every} onChange={setEvery} label="التكرار" />{auto && <WalletPick S={S} value={w} onChange={setW} label="يتخصم من" />}{a > 0 && c > 0 && c <= 600 && <Mute style={{ textAlign: 'center', marginBottom: 12 }}>الإجمالي {F.money(S, a * c)}</Mute>}<Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- الإعدادات
function SettingsView({ S, close, open }: P) {
  const [bk, setBk] = useState(backupInfo()), auto = async () => { setErr(''); if (bk) { disableBackup(); return setBk(null); } try { if (await enableBackup()) setBk(backupInfo()); } catch { setErr('النسخة متعملتش، جرب مكان تاني'); } };
  const t = useTheme(), s = S.set, [budget, setBudget] = useState(text(s.budget)), [err, setErr] = useState(''), [sure, setSure] = useState(false), curs = Object.keys(L.CUR);
  const saveBudget = () => { const v = budget.trim() ? L.parseAmt(budget, F.cur(S)[1]) : 0; if (Number.isNaN(v)) return setErr('الميزانية لازم تكون رقم'); setErr(''); if (v !== s.budget) setting({ budget: v }); };
  const latest = useRef(saveBudget); latest.current = saveBudget; useEffect(() => () => latest.current(), []);
  const out = (name: string, body: string, mime: string) => D.shareFile(name, body, mime).catch(() => setErr('الملف متحفظش، جرب تاني'));
  const restore = async () => { let j; try { j = await D.pickText(); if (!j) return; const n = L.clean(JSON.parse(j)); setBudget(text(n.set.budget)); replace({ ...n, set: { ...n.set, lock: s.lock, remind: s.remind } }, `رجعت ${n.tx.length} حركة`); close(); } catch { setErr('الملف ده مش نسخة احتياطية سليمة، وبياناتك زي ما هي'); } };
  const H = ({ children }: { children: string }) => <Mute style={{ marginStart: 6, marginBottom: 6 }}>{children}</Mute>, ic = (n: string, c = t.ink) => <Icon n={n} color={c} />;
  return <><H>المظهر</H><Seg opts={[['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']]} value={s.theme} onChange={theme => setting({ theme })} />
    <Form><Input label="ميزانية الشهر" value={budget} onChangeText={setBudget} onEndEditing={saveBudget} keyboardType="decimal-pad" placeholder="من غير حد" />{D.canNotify && <Toggle label="تنبيه قبل مواعيد السداد" value={s.remind} onChange={async v => { if (v && !await D.askNotify().catch(() => false)) return setErr('فعّل الإشعارات للتطبيق من إعدادات الموبايل'); setting({ remind: v }); }} />}<Toggle label="إيقاف الشفافية (أخف على الموبايل)" value={s.flat} onChange={flat => setting({ flat })} /></Form>
    <Rows inset={50}>{[<Row key="c" lead={ic('gauge')} title="ميزانية التصنيفات" sub={Object.keys(s.caps).length ? `محدد لـ ${Object.keys(s.caps).length}` : 'حد لكل تصنيف وتنبيه لما يقرب'} onPress={() => { saveBudget(); open({ k: 'caps' }); }} />, <Row key="r" lead={ic('repeat')} title="المواعيد" sub={S.recs.length ? `${S.recs.length} دخل ومصروف متوقع` : 'المرتب والإيجار وأي حاجة ليها ميعاد'} onPress={() => { saveBudget(); open({ k: 'recs' }); }} />]}</Rows><View style={{ height: 14 }} />
    <H>الخصوصية</H><Form><Toggle label="قفل بالبصمة" value={s.lock} onChange={async v => { setErr(''); if (!await D.canLock().catch(() => false)) return setErr('فعّل بصمة أو رمز قفل على الموبايل الأول'); if (await D.unlock().catch(() => false)) setting({ lock: v }); }} /><Toggle label="اخفي المبلغ في الويدجت" value={s.hide} onChange={hide => setting({ hide })} /><Toggle label="سعر الدهب من النت" value={s.net} onChange={net => { setting({ net }); refreshGold(); }} /></Form>
    <H>العملة</H><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>{curs.map(k => <Pressable key={k} onPress={() => { if (k !== s.cur) { setting({ cur: k, gold21: 0, goldRaw: 0 }); refreshGold(); } }} accessibilityRole="radio" accessibilityState={{ checked: k === s.cur }} style={{ minHeight: 44, paddingHorizontal: 15, borderRadius: 99, justifyContent: 'center', backgroundColor: k === s.cur ? t.solid : t.fill }}><T s={14.5} w={600} c={k === s.cur ? '#fff' : t.ink}>{L.CUR[k][2]}</T></Pressable>)}</View>
    <Err>{err}</Err><H>بياناتك</H><Rows inset={50}>{[
      ...(canBackup ? [<Row key="a" lead={ic('cloud-upload')} title={bk ? 'النسخ التلقائي شغال' : 'نسخ تلقائي على Google Drive'} bad={bk?.bad} sub={!bk ? 'اختار Drive مرة واحدة، والباقي لوحده' : bk.bad ? 'آخر نسخة فشلت، وقّفه وشغّله تاني' : `آخر نسخة ${F.dayName(L.iso(new Date(bk.at)))}`} onPress={auto} end={bk ? <Link onPress={auto}>إيقاف</Link> : undefined} />] : []),
      <Row key="b" lead={ic('share')} title="نسخة احتياطية" sub="ملف تحفظه وترجعه على أي موبايل" onPress={() => out(`pocket-backup-${L.today()}.json`, JSON.stringify(S), 'application/json')} />,
      <Row key="r" lead={ic('upload')} title="استرجاع نسخة" sub="بتستبدل البيانات الحالية" onPress={restore} />,
      <Row key="c" lead={ic('list')} title="تصدير لـ Excel" sub="ملف CSV بكل الحركات" onPress={() => out(`pocket-${L.today()}.csv`, L.csv(S, c => F.cat(S, c)[1]), 'text/csv')} />,
      <Row key="w" lead={ic('trash-2', t.bad)} title={sure ? 'متأكد؟ دوس تاني للمسح' : 'مسح كل البيانات'} onPress={() => { if (!sure) return setSure(true); setBudget(''); replace({ ...L.fresh(), set: { ...s, budget: 0, caps: {} } }, 'كل البيانات اتمسحت'); close(); }} />]}</Rows>
    <Mute style={{ margin: 6, marginTop: 14 }}>كل بياناتك على الجهاز ده بس. لو مسحت التطبيق هتتمسح معاه، فخد نسخة احتياطية كل فترة.</Mute>
    <View style={{ marginTop: 18, marginHorizontal: 6, alignItems: 'flex-start' }}><Mute>Project initiated & engineered by</Mute><Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL('https://www.linkedin.com/in/ibrahimadeldev').catch(() => say('مقدرناش نفتح الرابط'))}><T w={600}>Ibrahim Adel Elkerdawy</T></Pressable><Mute s={13.5}>Project Lead · Backend Developer · Web Developer</Mute></View></>;
}

// ---------- الحركات المتكررة
function RecsView({ S, open }: P) {
  const t = useTheme(), l = [...S.recs].sort((a, b) => Number(a.off) - Number(b.off) || (L.recDate(a) < L.recDate(b) ? -1 : 1));
  return <>{l.length ? <Rows>{l.map(r => { const c = F.cat(S, r.cat); return <Row key={r.id} lead={<Tile c={c} />} title={r.note || c[1]} sub={r.off ? 'متوقفة' : `${r.times === 1 ? 'مرة واحدة' : F.every(r.every) + (r.times ? ` · فاضل ${r.times - r.n}` : '')} · ${F.short(L.recDate(r))}`} end={<T w={600} c={r.type === 'in' ? t.in : undefined}>{F.money(S, r.amt, r.type === 'in' ? '+' : '')}</T>} onPress={() => open({ k: 'rec', id: r.id })} />; })}</Rows> : <Mute s={15.5} style={{ textAlign: 'center' }}>ضيف دخل أو مصروف متوقع وميعاده، مرة واحدة أو متكرر، وهيدخل في حساب تصرف كام في اليوم.</Mute>}<Btn icon="plus" style={{ marginTop: 14 }} onPress={() => open({ k: 'rec' })}>ميعاد جديد</Btn></>;
}

// ---------- ميزانية كل تصنيف
function CapsView({ S, close }: P) {
  const t = useTheme(), cs = F.cats(S, 'out').filter(c => !['debt', 'lend'].includes(c[0])), [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(cs.map(c => [c[0], text(S.set.caps[c[0]])]))), [err, setErr] = useState(''), used = Object.fromEntries(L.capStatus({ ...S, set: { ...S.set, caps: Object.fromEntries(cs.map(c => [c[0], 1])) } }).map(x => [x.cat, x.spent]));
  const save = () => { const caps: Record<string, number> = {}; for (const c of cs) { const s = v[c[0]].trim(); if (!s) continue; const a = L.parseAmt(s, F.cur(S)[1]); if (Number.isNaN(a)) return setErr(`المبلغ في «${c[1]}» مش رقم`); if (a > 0) caps[c[0]] = a; } commit('الميزانيات اتحفظت', d => { d.set.caps = caps; }); close(); };
  return <><Mute style={{ textAlign: 'center', marginBottom: 12 }}>حد شهري لكل تصنيف. هننبهك عند 80% ولما يعدّي. سيبه فاضي لو مش عايز حد.</Mute>
    <Form>{cs.map(c => { const cap = L.parseAmt(v[c[0]], F.cur(S)[1]), u = used[c[0]] || 0; return <View key={c[0]}><Input label={c[1]} value={v[c[0]]} onChangeText={x => setV({ ...v, [c[0]]: x })} keyboardType="decimal-pad" placeholder="من غير حد" />{cap > 0 && <View style={{ paddingHorizontal: 16, paddingBottom: 10, marginTop: -4 }}><Bar v={u / cap} over={u > cap} /><T s={13.5} c={u > cap ? t.bad : t.mute}>{`صرفت ${F.money(S, u)}`}</T></View>}</View>; })}</Form><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- المحافظ
function WalletView({ S, s, open }: P) {
  const t = useTheme(), w = S.wallets.find(x => x.id === s.id); if (!w) return null;
  const rows = [...S.tx.filter(x => x.w === w.id).map(x => ({ date: x.date, ts: x.ts, tx: x, mv: null as L.Move | null })), ...S.moves.filter(m => m.from === w.id || m.to === w.id).map(m => ({ date: m.date, ts: m.ts, tx: null as L.Tx | null, mv: m }))].sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts).slice(0, 40), nm = (id: string) => S.wallets.find(x => x.id === id)?.name;
  return <><View style={{ alignItems: 'center', marginBottom: 14 }}><Mute s={16}>الرصيد</Mute><Big S={S} a={L.walletBalance(S, w.id)} size={40} center /></View>
    <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>{S.wallets.length > 1 && <Btn icon="arrow-left-right" style={{ flex: 1 }} onPress={() => open({ k: 'move' })}>تحويل</Btn>}<Btn icon="pencil" style={{ flex: 1 }} onPress={() => open({ k: 'walletForm', id: w.id })}>تعديل</Btn></View>
    {rows.length ? <Rows>{rows.map(({ tx: x, mv: m }) => { if (m) { const out = m.from === w.id; return <Row key={m.id} lead={<Tile c={['m', '', 'arrow-left-right', '#4b5a78']} />} title={out ? `تحويل لـ ${nm(m.to)}` : `تحويل من ${nm(m.from)}`} sub={F.dayName(m.date)} end={<T w={600} c={out ? undefined : t.in}>{F.money(S, m.amt, out ? '−' : '+')}</T>} onPress={() => open({ k: 'move', id: m.id })} />; } const c = F.cat(S, x!.cat); return <Row key={x!.id} lead={<Tile c={c} />} title={x!.note || c[1]} sub={F.dayName(x!.date)} end={<T w={600} c={x!.type === 'in' ? t.in : undefined}>{F.money(S, x!.amt, x!.type === 'in' ? '+' : '−')}</T>} onPress={() => open(x!.ref ? { k: x!.ref.kind, id: x!.ref.id } : { k: 'tx', id: x!.id })} />; })}</Rows> : <Mute s={15.5} style={{ textAlign: 'center' }}>مفيش حركات على المحفظة دي لسه.</Mute>}</>;
}
function WalletForm({ S, s, close }: P) {
  const t = useTheme(), w = S.wallets.find(x => x.id === s.id), bal = w ? L.walletBalance(S, w.id) : 0, [name, setName] = useState(w?.name || ''), [amt, setAmt] = useState(w ? String(bal / 1000) : ''), [look, setLook] = useState<{ icon: string; color: string }>(w || L.WALLET_KINDS[0]), [spare, setSpare] = useState(!!w?.save), [err, setErr] = useState('');
  const save = () => {
    if (!name.trim()) return setErr('اختار نوع المحفظة أو اكتب اسمها'); const neg = /^\s*[-−]/.test(amt), a = amt.trim() ? L.parseAmt(amt.replace(/[-−]/, ''), F.cur(S)[1]) : 0; if (Number.isNaN(a)) return setErr('الرصيد لازم يكون رقم'); const now = neg ? -a : a, { icon, color } = look;
    commit('المحفظة اتحفظت', d => { if (w) { const x = d.wallets.find(x => x.id === w.id)!; Object.assign(x, { name: name.trim(), icon, color, save: spare }); if (now !== bal) L.setBalance(d, w.id, now); } else d.wallets.push({ id: L.uid(), name: name.trim(), icon, color, start: now, at: L.today(), ...(spare ? { save: true } : {}) }); }); close();
  };
  const del = () => { if (S.wallets.length < 2) return setErr('لازم تفضل محفظة واحدة على الأقل'); if (S.tx.some(x => x.w === w!.id) || S.moves.some(m => m.from === w!.id || m.to === w!.id) || S.recs.some(r => r.w === w!.id)) return setErr('المحفظة عليها حركات، فمينفعش تتحذف'); commit('المحفظة اتحذفت', d => { d.wallets = d.wallets.filter(x => x.id !== w!.id); }); close(); };
  return <><Form><Input label="الاسم" value={name} onChangeText={setName} maxLength={30} placeholder="مثلًا: إنستاباي" /><Input label="الرصيد الحالي" value={amt} onChangeText={setAmt} keyboardType="numbers-and-punctuation" placeholder="0" /><Toggle label="تحويش: متتحسبش في مصروفي" value={spare} onChange={setSpare} /></Form>
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>{L.WALLET_KINDS.map(k => { const on = k.icon === look.icon; return <Pressable key={k.name} accessibilityRole="radio" accessibilityLabel={k.name} accessibilityState={{ checked: on }} onPress={() => { setLook(k); if (!w) { setSpare(!!k.save); if (!name.trim() || L.WALLET_KINDS.some(x => x.name === name)) setName(k.name); } }} style={{ width: '33.33%', padding: 3 }}><View style={{ alignItems: 'center', gap: 5, paddingVertical: 9, borderRadius: 18, borderWidth: 2, borderColor: on ? t.accent : 'transparent', backgroundColor: on ? t.dark ? '#3a3e48' : '#fff' : 'transparent' }}><Tile c={['', '', k.icon, k.color]} /><T s={13} w={500} numberOfLines={1} style={{ lineHeight: 18 }}>{k.name}</T></View></Pressable>; })}</View>
    <Mute style={{ textAlign: 'center', marginBottom: 12 }}>لو الرقم مختلف عن اللي معاك فعلًا، اكتب الصح هنا وهيتظبط من غير ما يتحسب مصروف.</Mute><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn>{w && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={del}>حذف</Btn>}</>;
}
function MoveForm({ S, s, close }: P) {
  const m = S.moves.find(x => x.id === s.id), [from, setFrom] = useState(m?.from || S.wallets[1]?.id || S.wallets[0].id), [to, setTo] = useState(m?.to || S.wallets[0].id), [amt, setAmt] = useState(text(m?.amt)), [date, setDate] = useState(m?.date || L.today()), [err, setErr] = useState('');
  const save = () => { const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (from === to) return setErr('اختار محفظتين مختلفتين'); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح'); const o = { from, to, amt: a, date, note: '' }; commit('التحويل اتسجل', d => { if (m) Object.assign(d.moves.find(x => x.id === m.id)!, o); else d.moves.push({ id: L.uid(), ts: Date.now(), ...o }); }); close(); };
  return <><Money S={S} value={amt} onChange={setAmt} autoFocus={!m} /><WalletPick S={S} value={from} onChange={setFrom} label="من" /><WalletPick S={S} value={to} onChange={setTo} label="إلى" /><Form><DateField label="التاريخ" value={date} onChange={setDate} /></Form><Mute style={{ textAlign: 'center', marginBottom: 12 }}>التحويل مش بيتحسب مصروف ولا دخل.</Mute><Err>{err}</Err><Btn kind="go" onPress={save}>حوّل</Btn>{m && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={() => { commit('التحويل اتحذف', d => { d.moves = d.moves.filter(x => x.id !== m.id); }); close(); }}>حذف</Btn>}</>;
}

// ---------- أهداف الادخار
function GoalView({ S, s, open, close }: P) {
  const t = useTheme(), g = S.goals.find(x => x.id === s.id), [amt, setAmt] = useState(''), [dir, setDir] = useState<'add' | 'take'>('add'), [err, setErr] = useState(''); if (!g) return null; const saved = L.goalSaved(g), left = g.target - saved, need = L.goalNeed(g);
  const save = () => { const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (dir === 'take' && a > saved) return setErr(`اللي ادخرته ${F.money(S, saved)} بس`); commit(dir === 'add' ? a >= left && left > 0 ? 'وصلت لهدفك' : 'اتضاف للهدف' : 'اتسحب من الهدف', d => { d.goals.find(x => x.id === g.id)!.adds.push({ id: L.uid(), amt: dir === 'add' ? a : -a, date: L.today() }); }); close(); };
  return <><Top S={S} label={left > 0 ? 'ادخرت' : 'وصلت لهدفك'} a={saved} v={saved / g.target} sub={`من ${F.money(S, g.target)}${left > 0 ? ` · فاضل ${F.money(S, left)}` : ''}`} note={need ? `محتاج ${F.money(S, need)} في الشهر لحد ${F.monthYear(g.due)}` : ''} />
    <Seg opts={[['add', 'إضافة'], ['take', 'سحب']]} value={dir} onChange={setDir} /><Form><Input label="المبلغ" value={amt} onChangeText={setAmt} keyboardType="decimal-pad" placeholder="0" /></Form><Mute style={{ textAlign: 'center', marginBottom: 12 }}>الهدف للمتابعة بس، ومش بيتخصم من محافظك.</Mute><Err>{err}</Err><Btn kind="go" onPress={save}>{dir === 'add' ? 'ضيف' : 'اسحب'}</Btn>
    <EditDel edit={() => open({ k: 'goalForm', id: g.id })} del={() => { commit('الهدف اتحذف', d => { d.goals = d.goals.filter(x => x.id !== g.id); }); close(); }} />
    {g.adds.length > 0 && <Rows inset={16}>{[...g.adds].reverse().map(a => <Row key={a.id} title={F.money(S, Math.abs(a.amt), a.amt < 0 ? '−' : '+')} sub={F.dayName(a.date)} end={<Link c={t.bad} onPress={() => { if (a.amt > 0 && saved - a.amt < 0) return setErr('فيه سحب بعدها، ألغي السحب الأول'); commit('اتلغت', d => { const x = d.goals.find(x => x.id === g.id)!; x.adds = x.adds.filter(y => y.id !== a.id); }); close(); }}>إلغاء</Link>} />)}</Rows>}</>;
}
function GoalForm({ S, s, close, setOwe }: P) {
  const g = S.goals.find(x => x.id === s.id), [amt, setAmt] = useState(text(g?.target)), [name, setName] = useState(g?.name || ''), [due, setDue] = useState(g?.due || ''), [err, setErr] = useState('');
  const save = () => { const a = L.parseAmt(amt, F.cur(S)[1]); if (!(a > 0)) return setErr('اكتب مبلغ أكبر من صفر'); if (!name.trim()) return setErr('اكتب اسم الهدف'); if (due && !L.okDate(due)) return setErr('اختار تاريخ صحيح'); const o = { name: name.trim(), target: a, due }; commit('الهدف اتحفظ', d => { if (g) Object.assign(d.goals.find(x => x.id === g.id)!, o); else d.goals.push({ id: L.uid(), adds: [], ...o }); }); setOwe('goal'); close(); };
  return <><Mute s={16} style={{ textAlign: 'center' }}>عايز توصل لكام؟</Mute><Money S={S} value={amt} onChange={setAmt} autoFocus={!g} /><Form><Input label="الهدف" value={name} onChangeText={setName} maxLength={60} placeholder="مثلًا: عمرة" /><DateField label="لحد إمتى" value={due} onChange={setDue} optional /></Form><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}

// ---------- تصرف كام في اليوم
function FlowView({ S, open }: P) {
  const t = useTheme(), f = L.flow(S), upto = L.addDays(L.today(), 45), rows = f.all.filter(e => e.date <= upto).slice(0, 40); let run = f.start;
  const line = (l: string, a: number, sign = '', c?: string) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', minHeight: 44, alignItems: 'center', paddingHorizontal: 16 }}><T>{l}</T><T w={600} c={c}>{F.money(S, Math.abs(a), a < 0 && !sign ? '−' : sign)}</T></View>;
  return <><View style={{ alignItems: 'center', marginBottom: 12 }}><Mute s={16}>{f.today < 0 ? 'عدّيت مصروف النهارده بـ' : 'تقدر تصرف النهارده'}</Mute><Big S={S} a={Math.abs(f.today)} size={42} center /><Mute s={15.5} style={{ textAlign: 'center' }}>{`المعدل ${F.money(S, f.perDay)} `}{f.income ? `في اليوم، لحد ${F.short(f.income.date)} لما ييجي ${f.income.title || F.cat(S, f.income.cat)[1]}` : `في اليوم، لحد ${F.short(f.end)}`}</Mute></View>
    {f.short ? <T s={15} w={600} c={t.bad} style={{ textAlign: 'center', marginBottom: 12 }}>{`انتبه: حتى من غير مصروف يومي، هتقصّر ${F.money(S, f.short.amt)} يوم ${F.short(f.short.date)}`}</T> : !!f.tight && <Mute style={{ textAlign: 'center', marginBottom: 12 }}>{`الرقم محسوب عشان فلوسك تكفي لحد ${F.short(f.tight)} باللي عليك.`}</Mute>}
    <Chips<L.Till> opts={[['income', 'لحد الدخل الجاي'], ['month', 'لآخر الشهر'], ['30', '30 يوم'], ['60', '60 يوم'], ['90', '90 يوم']]} value={S.set.till} onChange={till => setting({ till })} />
    <Form>{[line('معاك دلوقتي', f.start), f.spentToday > 0 && line('صرفته النهارده', f.spentToday, '+'), line('داخل في المدة دي', f.ins, '+', t.in), line('خارج في المدة دي', f.outs, '−'), line(`الباقي على ${f.days} يوم`, f.left + f.spentToday, '', f.left < 0 ? t.bad : undefined)]}</Form>
    <Mute style={{ textAlign: 'center', marginBottom: 14 }}>محافظ التحويش والدهب والأملاك مش محسوبين. والفلوس اللي ليك عند ناس كمان، لحد ما ترجع.</Mute>
    {f.undated > 0 && <T s={14.5} c={t.bad} style={{ textAlign: 'center', marginBottom: 14 }}>{`عليك ${F.money(S, f.undated)} ديون من غير ميعاد، ومش محسوبة هنا. حدد ليها ميعاد عشان تتحسب.`}</T>}
    <Btn icon="plus" kind="go" onPress={() => open({ k: 'rec' })}>دخل أو مصروف متوقع</Btn>
    <T s={18} w={700} style={{ marginTop: 20, marginBottom: 8 }}>اللي جاي ورصيدك بعده</T>
    {rows.length ? <Rows>{rows.map((e, i) => { run += e.amt; const c = F.cat(S, e.cat); return <Row key={i} lead={<Tile c={c} />} title={e.title || c[1]} bad={e.late || run < 0} sub={`${e.late ? 'متأخر' : F.short(e.date)} · يفضل ${F.ltr((run < 0 ? '−' : '') + L.num(Math.abs(run), F.cur(S)[1]))}`} end={<T w={600} c={e.amt > 0 ? t.in : undefined}>{F.money(S, Math.abs(e.amt), e.amt > 0 ? '+' : '−')}</T>} onPress={() => open({ k: e.kind, id: e.id })} />; })}</Rows> : <Mute s={15.5} style={{ textAlign: 'center' }}>مفيش مواعيد لسه. ضيف المرتب والإيجار وأي حاجة ليها ميعاد.</Mute>}
    {S.recs.length > 0 && <Btn style={{ marginTop: 14 }} onPress={() => open({ k: 'recs' })}>كل المواعيد</Btn>}</>;
}

// ---------- الدهب
const gain = (S: L.State, v: number, paid: number) => paid && v ? `${v >= paid ? 'كسبان' : 'خسران'} ${F.money(S, Math.abs(v - paid))}` : '';
function GoldView({ S, quote, loading, goldError, open }: P) {
  const t = useTheme(), p = L.gold21(S, quote), raw = L.raw21(S, quote), live = !!raw && S.set.net, total = L.sum(S.gold, g => L.goldValue(g, p)), known = S.gold.filter(g => g.paid), [edit, setEdit] = useState(false), [v, setV] = useState(p ? String(Math.round(p / 1000)) : ''), [err, setErr] = useState('');
  useEffect(() => { refreshGold(true); }, []);
  const save = () => { const a = v.trim() ? L.parseAmt(v, F.cur(S)[1]) : 0; if (Number.isNaN(a)) return setErr('السعر لازم يكون رقم'); if (a && raw && (a < raw * .5 || a > raw * 2)) return setErr(`السعر بعيد أوي عن العالمي (${F.money(S, raw)}). اتأكد إنه لجرام عيار 21`); setErr(''); setting({ gold21: a, goldRaw: a ? raw : 0 }); setEdit(false); };
  return <><View style={{ alignItems: 'center', marginBottom: 14 }}><Mute s={16}>قيمة دهبك بسعر اليوم</Mute><Big S={S} a={total} size={40} center /><Mute>{[F.grams(L.goldGrams(S)), gain(S, L.sum(known, g => L.goldValue(g, p)), L.sum(known, g => g.paid))].filter(Boolean).join(' · ')}</Mute></View>
    <Card style={{ padding: 16, marginBottom: 14 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><T w={600}>جرام عيار 21</T><T s={18} w={700}>{p ? F.money(S, Math.round(p / 1000) * 1000) : 'مش معروف'}</T></View>
      {p > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>{[24, 18].map(k => <Mute key={k}>{`عيار ${k}: ${F.ltr(L.num(Math.round(p * k / 21 / 1000) * 1000))}`}</Mute>)}<Mute>{`الجنيه: ${F.ltr(L.num(Math.round(p * 8 / 1000) * 1000))}`}</Mute></View>}
      <Mute s={13.5} style={{ marginTop: 6 }}>{loading ? 'بنجيب السعر...' : live ? `${quote!.day ? `سعر يوم ${F.short(quote!.day)}` : `آخر تحديث ${F.dayName(L.iso(new Date(quote!.at)))} ${F.time(quote!.at)}`}. ${S.set.goldRaw ? 'سعر عالمي مظبوط على سعر السوق اللي كتبته.' : 'سعر عالمي محوّل، وممكن يقل عن محلات الصاغة شوية.'}` : S.set.gold21 ? 'السعر اللي كتبته بإيدك.' : S.set.net ? `مقدرناش نجيب السعر دلوقتي. جرب «حدّث» أو اكتبه بإيدك.${goldError ? ` (${goldError})` : ''}` : 'السعر من النت مقفول من الإعدادات. اكتبه بإيدك.'}</Mute>
      {edit ? <View style={{ marginTop: 10 }}><Form><Input label="سعر جرام 21 في السوق" value={v} onChangeText={setV} keyboardType="decimal-pad" autoFocus placeholder="سيبه فاضي للعالمي" /></Form><Err>{err}</Err><Btn small kind="go" onPress={save}>حفظ السعر</Btn></View> : <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}><Link onPress={() => setEdit(true)}>اظبطه على سعر السوق</Link>{S.set.net && <Link onPress={() => refreshGold(true)}>حدّث</Link>}</View>}</Card>
    {S.gold.length > 0 && <Rows>{S.gold.map(g => { const x = L.goldValue(g, p); return <Row key={g.id} lead={<Tile c={['', '', g.kind === 'gram' ? 'gem' : g.kind === 'bar' ? 'landmark' : 'coins', '#a37200']} />} title={`${g.count > 1 ? g.count + ' × ' : ''}${g.note || L.GOLD[g.kind][0]}`} sub={`عيار ${g.karat} · ${F.grams(g.mg * g.count / 1000)}`} end={<View style={{ alignItems: 'flex-end' }}><T w={600}>{p ? F.money(S, x) : ''}</T>{!!gain(S, x, g.paid) && <T s={12.5} c={x >= g.paid ? t.in : t.bad} style={{ lineHeight: 18 }}>{gain(S, x, g.paid)}</T>}</View>} onPress={() => open({ k: 'goldForm', id: g.id })} />; })}</Rows>}
    <Btn icon="plus" kind="go" style={{ marginTop: 14 }} onPress={() => open({ k: 'goldForm' })}>ضيف دهب</Btn><Mute s={13.5} style={{ textAlign: 'center', marginTop: 12 }}>القيمة من غير مصنعية ولا دمغة، وسعر البيع عند الصايغ بيختلف شوية.</Mute>
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL(({ 'gold-api.com': 'https://gold-api.com', 'currency-api': 'https://github.com/fawazahmed0/exchange-api' } as Record<string, string>)[quote?.from || ''] || 'https://xaus.com').catch(() => {})}><Mute s={12.5} style={{ textAlign: 'center', marginTop: 4 }}>{`السعر العالمي من ${quote?.from || 'xaus.com'}`}</Mute></Pressable></>;
}
function GoldForm({ S, s, quote, open }: P) {
  const g = S.gold.find(x => x.id === s.id), [kind, setKind] = useState(g?.kind || 'gram'), [karat, setKarat] = useState(String(g?.karat || 21)), [count, setCount] = useState(String(g?.count || 1)), [wt, setWt] = useState(g ? String(g.mg / 1000) : ''), [paid, setPaid] = useState(text(g?.paid)), [date, setDate] = useState(g?.date || L.today()), [note, setNote] = useState(g?.note || ''), [err, setErr] = useState('');
  const [, unit, fixed] = L.GOLD[kind], k = fixed || +karat, n = int(count), mg = unit || L.parseAmt(wt, 3), p = L.gold21(S, quote), v = mg > 0 && n > 0 && p ? L.goldValue({ mg, count: n, karat: k } as L.Gold, p) : 0;
  const save = () => { if (!(mg > 0)) return setErr('اكتب الوزن بالجرام'); if (!(n >= 1 && n <= 1e5)) return setErr('اكتب العدد'); const a = paid.trim() ? L.parseAmt(paid, F.cur(S)[1]) : 0; if (Number.isNaN(a)) return setErr('المبلغ المدفوع لازم يكون رقم'); if (!L.okDate(date)) return setErr('اختار تاريخ صحيح'); const o = { kind, karat: k, count: n, mg, paid: a, date, note: note.trim() }; commit('الدهب اتحفظ', d => { if (g) Object.assign(d.gold.find(x => x.id === g.id)!, o); else d.gold.push({ id: L.uid(), ...o }); }); refreshGold(); open({ k: 'gold' }); };
  return <><Chips opts={Object.entries(L.GOLD).map(([a, b]) => [a, b[0]] as [string, string])} value={kind} onChange={setKind} label="النوع" />{!fixed && <Chips opts={L.KARATS.map(x => [String(x), `عيار ${x}`] as [string, string])} value={karat} onChange={setKarat} label="العيار" />}
    <Form>{!unit && <Input label={kind === 'bar' ? 'وزن السبيكة بالجرام' : 'الوزن بالجرام'} value={wt} onChangeText={setWt} keyboardType="decimal-pad" placeholder="0" />}{kind !== 'gram' && <Input label="العدد" value={count} onChangeText={setCount} keyboardType="number-pad" />}<Input label="اشتريته بكام (الإجمالي)" value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder="اختياري" /><DateField label="تاريخ الشرا" value={date} onChange={setDate} /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={60} placeholder="مثلًا: سلسلة" /></Form>
    {v > 0 && <T w={600} style={{ textAlign: 'center', marginBottom: 12 }}>{`${unit ? `عيار ${k} · ${F.grams(mg * n / 1000)} · ` : ''}قيمته النهارده ${F.money(S, v)}`}</T>}<Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn>{g && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={() => { commit('اتحذف', d => { d.gold = d.gold.filter(x => x.id !== g.id); }); open({ k: 'gold' }); }}>حذف</Btn>}</>;
}

// ---------- الأملاك
function AssetsView({ S, open }: P) {
  const old = L.addMonths(L.today(), -6);
  return <><View style={{ alignItems: 'center', marginBottom: 14 }}><Mute s={16}>قيمة أملاكك</Mute><Big S={S} a={L.sum(S.assets, a => a.value)} size={40} center /></View>
    {S.assets.length ? <Rows>{S.assets.map(a => { const k = L.ASSETS[a.kind]; return <Row key={a.id} lead={<Tile c={['', '', k[1], k[2]]} />} title={a.name} bad={a.date < old} sub={a.date < old ? `حدّث القيمة، آخرها ${F.monthYear(a.date)}` : [k[0], gain(S, a.value, a.paid)].filter(Boolean).join(' · ')} end={<T w={600}>{F.money(S, a.value)}</T>} onPress={() => open({ k: 'assetForm', id: a.id })} />; })}</Rows> : <Mute s={15.5} style={{ textAlign: 'center' }}>عربية، شقة، أرض، محل. اكتب قيمتها التقريبية وحدّثها كل فترة.</Mute>}<Btn icon="plus" kind="go" style={{ marginTop: 14 }} onPress={() => open({ k: 'assetForm' })}>ضيف</Btn></>;
}
function AssetForm({ S, s, open }: P) {
  const a = S.assets.find(x => x.id === s.id), [kind, setKind] = useState(a?.kind || 'home'), [name, setName] = useState(a?.name || ''), [amt, setAmt] = useState(text(a?.value)), [paid, setPaid] = useState(text(a?.paid)), [note, setNote] = useState(a?.note || ''), [err, setErr] = useState('');
  const save = () => { const v = L.parseAmt(amt, F.cur(S)[1]), p = paid.trim() ? L.parseAmt(paid, F.cur(S)[1]) : 0; if (!(v > 0)) return setErr('اكتب القيمة الحالية'); if (Number.isNaN(p)) return setErr('سعر الشرا لازم يكون رقم'); const o = { kind, name: name.trim() || L.ASSETS[kind][0], value: v, paid: p, date: L.today(), note: note.trim() }; commit('اتحفظ', d => { if (a) Object.assign(d.assets.find(x => x.id === a.id)!, o); else d.assets.push({ id: L.uid(), ...o }); }); open({ k: 'assets' }); };
  return <><Mute s={16} style={{ textAlign: 'center' }}>قيمتها دلوقتي تقريبًا</Mute><Money S={S} value={amt} onChange={setAmt} autoFocus={!a} /><Chips opts={Object.entries(L.ASSETS).map(([x, y]) => [x, y[0]] as [string, string])} value={kind} onChange={setKind} /><Form><Input label="الاسم" value={name} onChangeText={setName} maxLength={60} placeholder="مثلًا: شقة المعادي" /><Input label="اشتريتها بكام" value={paid} onChangeText={setPaid} keyboardType="decimal-pad" placeholder="اختياري" /><Input label="ملاحظة" value={note} onChangeText={setNote} maxLength={200} placeholder="اختياري" /></Form><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn>{a && <Btn kind="del" icon="trash-2" style={{ marginTop: 10 }} onPress={() => { commit('اتحذف', d => { d.assets = d.assets.filter(x => x.id !== a.id); }); open({ k: 'assets' }); }}>حذف</Btn>}</>;
}
function WorthView({ S, quote, open, close }: P) {
  const t = useTheme(), w = L.worth(S, quote), row = (icon: string, color: string, title: string, a: number, neg: boolean, press?: () => void) => <Row key={title} lead={<Tile c={['', '', icon, color]} />} title={title} end={<T w={600} c={neg && a ? t.bad : undefined}>{F.money(S, Math.abs(a), (neg && a) || a < 0 ? '−' : '')}</T>} onPress={press} />;
  return <><View style={{ alignItems: 'center', marginBottom: 14 }}><Mute s={16}>كل اللي ليك ناقص كل اللي عليك</Mute><T s={38} w={700} c={w.total < 0 ? t.bad : undefined} style={{ lineHeight: 54 }}>{F.money(S, Math.abs(w.total), w.total < 0 ? '−' : '')}</T></View>
    <Rows>{[row('wallet', '#0b7a75', 'المحافظ والتحويش', w.cash, false), row('coins', '#a37200', 'الدهب', w.gold, false, () => open({ k: 'gold' })), row('building-2', '#85572b', 'الأملاك', w.assets, false, () => open({ k: 'assets' })), row('handshake', '#55596b', 'ليك عند ناس', w.lent, false), row('handshake', '#b3261e', 'ديون عليك', w.owe, true), row('calendar-check', '#3d4a9e', 'أقساط باقية', w.plans, true)]}</Rows>
    {S.gold.length > 0 && !L.gold21(S, quote) && <T s={14.5} c={t.bad} style={{ textAlign: 'center', marginTop: 12 }}>الدهب محسوب بصفر لأن سعره مش معروف لسه.</T>}<Btn style={{ marginTop: 14 }} onPress={close}>تمام</Btn></>;
}

// ---------- معاك كام دلوقتي: الفاضل الفعلي، من غير ما يهم جه منين
function NowForm({ S, close }: P) {
  const ws = S.wallets, [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(ws.map(w => { const b = L.walletBalance(S, w.id); return [w.id, b ? String(b / 1000) : '']; }))), [spent, setSpent] = useState(''), [got, setGot] = useState(''), [err, setErr] = useState('');
  const read = (x: string) => { const neg = /^\s*[-−]/.test(x), a = x.trim() ? L.parseAmt(x.replace(/[-−]/, ''), F.cur(S)[1]) : 0; return neg ? -a : a; }, sums = ws.filter(w => !w.save).map(w => read(v[w.id])), total = sums.some(Number.isNaN) ? NaN : L.sum(sums, x => x);
  const save = () => {
    const bal = ws.map(w => read(v[w.id])), s = read(spent), g = read(got); if ([...bal, s, g].some(Number.isNaN) || s < 0 || g < 0) return setErr('فيه مبلغ مش مكتوب صح');
    commit('رصيدك اتظبط', d => {
      const add = (type: L.Kind, amt: number, cat: string, note: string) => { if (amt) d.tx.push({ id: L.uid(), type, amt, cat, note, date: L.today(), ts: Date.now(), w: '' }); };
      add('out', s, 'other', 'مصروف من قبل كده'); add('in', g, 'otherin', 'دخل من قبل كده'); ws.forEach((w, i) => { if (bal[i] !== L.walletBalance(d, w.id) || bal[i]) L.setBalance(d, w.id, bal[i]); });
    }); close();
  };
  return <><Mute s={15} style={{ textAlign: 'center', marginBottom: 12 }}>اكتب الفاضل معاك فعلًا. مش مهم جه منين، ومش هيتحسب دخل.</Mute>
    <Form>{ws.map(w => <Input key={w.id} label={w.save ? `${w.name} (تحويش)` : w.name} value={v[w.id]} onChangeText={x => setV({ ...v, [w.id]: x })} keyboardType="numbers-and-punctuation" placeholder="0" />)}</Form>
    {!Number.isNaN(total) && <T w={700} s={18} style={{ textAlign: 'center', marginBottom: 14 }}>{`معاك للصرف ${F.money(S, Math.abs(total), total < 0 ? '−' : '')}`}</T>}
    <Mute style={{ marginStart: 6, marginBottom: 5 }}>الشهر ده قبل ما تسجل (اختياري)</Mute><Form><Input label="كنت صرفت" value={spent} onChangeText={setSpent} keyboardType="decimal-pad" placeholder="0" /><Input label="كان دخلك" value={got} onChangeText={setGot} keyboardType="decimal-pad" placeholder="0" /></Form>
    <Mute style={{ textAlign: 'center', marginBottom: 12 }}>دول للتقارير بس، ومش هيتخصموا من اللي معاك.</Mute><Err>{err}</Err><Btn kind="go" onPress={save}>حفظ</Btn></>;
}
