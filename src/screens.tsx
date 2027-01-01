import { useMemo, useState } from 'react';
import { Pressable, ScrollView, SectionList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as L from './logic';
import * as F from './format';
import { useTheme } from './theme';
import { Icon } from './icons';
import { Amt, Bar, Big, Btn, Card, Empty, Glass, Link, Mute, Plot, Round, Row, Rows, Seg, T, Tile, font, liquid, type Col } from './ui';
import type { Sheet } from './sheets';
import { commit } from './store';

export type Tab = 'home' | 'list' | 'stats' | 'debts';
export type Owe = 'plan' | 'owe' | 'lent' | 'goal';
type P = { S: L.State; quote: L.Quote | null; open: (s: Sheet) => void; go: (t: Tab) => void; owe: Owe; setOwe: (o: Owe) => void };
const byNew = (a: L.Tx, b: L.Tx) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts;
const usePad = () => { const i = useSafeAreaInsets(); return { paddingTop: i.top + 12, paddingBottom: i.bottom + 112, paddingHorizontal: 16, width: '100%' as const, maxWidth: 600, alignSelf: 'center' as const }; };
const Head = ({ title, children }: { title: string; children?: React.ReactNode }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, marginBottom: 12 }}><T s={32} w={700} accessibilityRole="header">{title}</T>{children}</View>;
const Sec = ({ title, onAll, action = 'الكل' }: { title: string; onAll?: () => void; action?: string }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 8, marginHorizontal: 4 }}><T s={20} w={700} accessibilityRole="header">{title}</T>{onAll && <Link onPress={onAll}>{action}</Link>}</View>;
const openTx = (t: L.Tx): Sheet => t.ref ? { k: t.ref.kind, id: t.ref.id } : { k: 'tx', id: t.id };
const TxRow = ({ S, t, open }: { S: L.State; t: L.Tx; open: P['open'] }) => { const c = F.cat(S, t.cat); return <Row lead={<Tile c={c} />} title={t.note || c[1]} sub={[t.note ? c[1] : F.dayName(t.date), !t.w && 'من غير خصم', t.x && 'مش محسوبة مصروف'].filter(Boolean).join(' · ').replace('مش محسوبة مصروف', t.type === 'in' ? 'مش دخل' : 'مش مصروف')} end={<Amt S={S} a={t.amt} kind={t.type === 'in' ? 'in' : undefined} sign={t.type === 'in' ? '+' : ''} />} onPress={() => open(openTx(t))} />; };

function Purse({ S, open }: Pick<P, 'S' | 'open'>) {
  const t = useTheme(), now = L.today(), r = L.report(S, 'month', 0, now), b = S.set.budget, left = b - r.spent, have = L.inHand(S, now), top = r.cats.slice(0, 3), front = top.length ? F.cat(S, top[top.length - 1].cat)[3] : null;
  const inside = <>
    {!liquid && !t.solidUI && front && <LinearGradient pointerEvents="none" colors={[front + (t.dark ? '80' : '59'), front + '00']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 74, borderTopLeftRadius: 24, borderTopRightRadius: 24 }} />}
    <View pointerEvents="none" style={{ position: 'absolute', top: 8, bottom: 8, left: 8, right: 8, borderWidth: 2, borderStyle: 'dashed', borderColor: t.stitch, borderTopLeftRadius: 17, borderTopRightRadius: 17, borderBottomLeftRadius: 38, borderBottomRightRadius: 38 }} />
    <View style={{ alignItems: 'flex-start' }}><Mute s={16}>{have < 0 ? 'رصيدك بالسالب' : 'معاك دلوقتي'}</Mute><Big S={S} a={Math.abs(have)} /><Link onPress={() => open({ k: 'now' })}>{S.wallets.some(w => w.at || w.start) ? 'عدّل اللي معاك' : 'اكتب معاك كام دلوقتي'}</Link></View>
    {b ? <><Bar v={r.spent / b} over={left < 0} style={{ marginTop: 10, marginBottom: 8 }} /><T s={14} c={left < 0 ? t.bad : t.mute}>{left >= 0 ? `فاضل من الميزانية ${F.money(S, left)}` : `عدّيت الميزانية بـ ${F.money(S, -left)}`}</T></> : <Link onPress={() => open({ k: 'settings' })}>حدد ميزانية للشهر</Link>}
    <View style={{ flexDirection: 'row', gap: 14, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: t.hair }}>
      {([['صرفت', 'arrow-up-right', r.spent, t.ink], ['دخلك', 'arrow-down-left', r.income, t.in]] as const).map(([l, i, a, c]) => <View key={l} style={{ flex: 1, alignItems: 'flex-start' }}><Mute>{l}</Mute><View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}><Icon n={i} size={18} color={c} /><T s={17} w={700} c={c} numberOfLines={1}>{F.money(S, a)}</T></View></View>)}
    </View></>;
  const shape = { borderRadius: 24, borderBottomLeftRadius: 46, borderBottomRightRadius: 46, paddingHorizontal: 26, paddingTop: 22, paddingBottom: 26 };
  return <View>{top.map((x, i) => { const c = F.cat(S, x.cat); return <View key={x.cat} style={{ height: 92, marginBottom: -44, marginHorizontal: `${(top.length - i) * 1.4 - .8}%`, borderRadius: 20, backgroundColor: c[3], borderTopWidth: 1, borderColor: '#ffffff59', flexDirection: 'row', gap: 9, paddingHorizontal: 18, alignItems: 'flex-start', paddingTop: 11, boxShadow: '0 -4px 12px #00000040' } as any}><Icon n={c[2]} size={20} color="#fff" /><T s={15} w={600} c="#fff" style={{ flex: 1, lineHeight: 21 }} numberOfLines={1}>{c[1]}</T><T s={15} w={600} c="#fff" style={{ lineHeight: 21 }}>{F.money(S, x.amt)}</T></View>; })}
    {liquid && !t.solidUI ? <Glass style={shape}>{inside}</Glass> : <View style={[shape, { backgroundColor: t.solidUI ? t.flat : t.dark ? '#17191ff2' : '#fbfcfff2', borderWidth: 1, borderColor: t.dark ? '#ffffff2e' : '#fff', boxShadow: t.dark ? '0 10px 28px #000000a0' : '0 10px 28px #1b2a4a26' } as any]}>{inside}</View>}</View>;
}
// كارت «تصرف كام في اليوم» من الرصيد والمواعيد
function DayCard({ S, open }: Pick<P, 'S' | 'open'>) {
  const t = useTheme(), f = useMemo(() => L.flow(S), [S]), ready = f.start !== 0 || f.all.length > 0;
  return <Pressable onPress={() => open({ k: 'flow' })} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 14, opacity: pressed ? .7 : 1 })}><Card style={{ padding: 18, borderRadius: 26 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile size={44} c={['', '', 'calendar-clock', f.short ? '#b3261e' : '#1d5be0']} /><View style={{ flex: 1, alignItems: 'flex-start' }}><Mute s={14.5}>{!ready ? 'تصرف كام في اليوم؟' : f.today < 0 ? 'عدّيت مصروف النهارده بـ' : 'تقدر تصرف النهارده'}</Mute>{ready ? <T s={25} w={700} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: 35 }}>{F.money(S, Math.abs(f.today))}</T> : <T s={15}>اكتب رصيد محافظك وضيف مواعيد دخلك ومصاريفك، ونحسبها لك.</T>}</View></View>
    {ready && <Mute style={{ marginTop: 6 }}>{(f.spentToday ? `صرفت النهارده ${F.money(S, f.spentToday)} من ${F.money(S, f.perDay)}. ` : '') + (f.income ? `لحد ${F.short(f.income.date)} لما ييجي ${f.income.title || 'الدخل'}` : `بالمعدل ده تكفيك لحد ${F.short(f.end)}`)}</Mute>}
    {f.short && <T s={14.5} w={600} c={t.bad} style={{ marginTop: 2 }}>{`من غير أي مصروف يومي، هتقصّر ${F.money(S, f.short.amt)} يوم ${F.short(f.short.date)}`}</T>}
  </Card></Pressable>;
}
export function Home({ S, quote, open, go, setOwe }: P) {
  const t = useTheme(), now = L.today(), wait = L.recWaiting(S, now), p21 = L.gold21(S, quote), sumW = L.worth(S, quote, now), due = L.dues(S, now).filter(d => d.days <= 14 && !(d.kind === 'rec' && d.days <= 0)).slice(0, 4), hot = L.capStatus(S, now).filter(x => x.v >= .8).slice(0, 4), last = useMemo(() => [...S.tx].sort(byNew).slice(0, 6), [S.tx]);
  const box = (key: string, name: string, tile: F.Cat, main: string, sub: string, press: () => void) => <View key={key} style={{ width: '50%', padding: 4 }}><Pressable onPress={press} accessibilityRole="button"><Card style={{ padding: 14, borderRadius: 22, alignItems: 'flex-start', gap: 6 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tile size={30} c={tile} /><Mute w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</Mute>{!!sub && <Mute s={12.5} numberOfLines={1} style={{ flexShrink: 1 }}>{sub}</Mute>}</View><T s={18} w={700} numberOfLines={1} adjustsFontSizeToFit>{main}</T></Card></Pressable></View>;
  return <ScrollView contentContainerStyle={usePad()} showsVerticalScrollIndicator={false}>
    <Head title={F.month(now)}><Pressable onPress={() => open({ k: 'settings' })} accessibilityRole="button" accessibilityLabel="الإعدادات"><Glass style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}><View><Icon n="settings" color={t.ink} /></View></Glass></Pressable></Head>
    <Purse S={S} open={open} />
    <DayCard S={S} open={open} />
    {wait.length > 0 && <><Sec title="حصل ولا لسه؟" /><Rows inset={16}>{wait.slice(0, 4).map(r => { const c = F.cat(S, r.cat); return <View key={r.id} style={{ padding: 14, gap: 10 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile c={c} /><View style={{ flex: 1, alignItems: 'flex-start' }}><T w={600} numberOfLines={1}>{r.note || c[1]}</T><Mute s={13.5}>{`ميعاده ${F.dayName(L.recDate(r))}`}</Mute></View><Amt S={S} a={r.amt} kind={r.type === 'in' ? 'in' : undefined} sign={r.type === 'in' ? '+' : ''} /></View><View style={{ flexDirection: 'row', gap: 8 }}><Btn small kind="go" style={{ flex: 1.3 }} onPress={() => commit(r.type === 'in' ? 'الدخل اتسجل' : 'المصروف اتسجل', d => L.recAnswer(d, r.id, true))}>{r.type === 'in' ? 'وصل' : 'اتدفع'}</Btn><Btn small style={{ flex: 1 }} onPress={() => open({ k: 'rec', id: r.id })}>أجّل</Btn><Btn small style={{ flex: 1 }} onPress={() => commit('اتلغت المرة دي', d => L.recAnswer(d, r.id, false))}>محصلش</Btn></View></View>; })}</Rows></>}
    {hot.length > 0 && <><Sec title="ميزانية التصنيفات" /><Card style={{ padding: 16, gap: 12 }}>{hot.map(x => { const c = F.cat(S, x.cat); return <Pressable key={x.cat} accessibilityRole="button" onPress={() => open({ k: 'caps' })} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Tile c={c} /><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T s={15.5} w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{c[1]}</T><T s={14.5} w={600} c={x.v > 1 ? t.bad : undefined}>{x.v > 1 ? `زيادة ${F.money(S, x.spent - x.cap)}` : `فاضل ${F.money(S, x.cap - x.spent)}`}</T></View><Bar v={x.v} over={x.v > 1} style={{ marginTop: 3 }} /></View></Pressable>; })}</Card></>}
    <Sec title="محافظك" action="تحويل" onAll={S.wallets.length > 1 ? () => open({ k: 'move' }) : undefined} />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 }}>{S.wallets.map(w => { const b = L.walletBalance(S, w.id); return <View key={w.id} style={{ width: '50%', padding: 4 }}><Pressable onPress={() => open({ k: 'wallet', id: w.id })} accessibilityRole="button"><Card style={{ padding: 14, borderRadius: 22, alignItems: 'flex-start', gap: 6 }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Tile size={30} c={[w.id, w.name, w.icon, w.color]} /><Mute w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{w.name}</Mute></View><T s={18} w={700} numberOfLines={1} adjustsFontSizeToFit c={b < 0 ? t.bad : undefined}>{F.money(S, b)}</T></Card></Pressable></View>; })}
      {box('gold', 'دهب', ['g', '', 'coins', '#a37200'], S.gold.length ? p21 ? F.money(S, sumW.gold) : F.grams(L.goldGrams(S)) : 'ضيف دهبك', S.gold.length && p21 ? F.grams(L.goldGrams(S)) : '', () => open({ k: 'gold' }))}
      {box('assets', 'أملاك', ['a', '', 'building-2', '#85572b'], S.assets.length ? F.money(S, sumW.assets) : 'عربية أو عقار', '', () => open({ k: 'assets' }))}
      <View style={{ width: S.wallets.length % 2 ? '50%' : '100%', padding: 4 }}><Pressable onPress={() => open({ k: 'walletForm' })} accessibilityRole="button" style={{ flex: 1, minHeight: 54, borderRadius: 22, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}><Icon n="plus" size={18} color={t.ink} /><T s={15} w={600}>محفظة</T></Pressable></View></View>
    <Pressable onPress={() => open({ k: 'worth' })} accessibilityRole="button" style={({ pressed }) => ({ marginTop: 6, opacity: pressed ? .7 : 1 })}><Card style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Tile c={['', '', 'scale', '#334a7d']} /><T w={600} style={{ flex: 1 }}>صافي اللي تملكه</T><T s={17} w={700} c={sumW.total < 0 ? t.bad : undefined}>{F.money(S, sumW.total)}</T></Card></Pressable>
    {S.goals.length > 0 && <><Sec title="أهدافك" onAll={() => { setOwe('goal'); go('debts'); }} /><Rows>{S.goals.slice(0, 3).map(g => <Row key={g.id} lead={<Tile c={['g', '', 'piggy-bank', '#0b7285']} />} title={g.name} sub={`${F.money(S, L.goalSaved(g))} من ${F.money(S, g.target)}`} end={<T w={700}>{F.ltr(Math.floor(L.goalSaved(g) / g.target * 100) + '%')}</T>} onPress={() => { setOwe('goal'); open({ k: 'goal', id: g.id }); }} />)}</Rows></>}
    {due.length > 0 && <><Sec title="جاي قريب" onAll={() => open({ k: 'flow' })} /><Rows>{due.map(d => <Row key={d.kind + d.id} lead={<Tile c={F.cat(S, d.kind === 'rec' ? S.recs.find(r => r.id === d.id)!.cat : d.kind)} />} title={d.title || F.cat(S, S.recs.find(r => r.id === d.id)?.cat || '')[1]} bad={d.days < 0} sub={`${d.sub} · ${F.when(d.days)}${d.late > 1 ? ` · ${d.late} أقساط متأخرة` : ''}`} end={<Amt S={S} a={d.amt} kind={d.dir === 'lent' ? 'in' : undefined} />} onPress={() => { if (d.kind !== 'rec') setOwe(d.kind === 'plan' ? 'plan' : d.dir!); open({ k: d.kind, id: d.id }); }} />)}</Rows></>}
    <Sec title="آخر الحركات" onAll={last.length ? () => go('list') : undefined} />
    {last.length ? <Rows>{last.map(x => <TxRow key={x.id} S={S} t={x} open={open} />)}</Rows> : <Empty title="لسه مفيش حركات" text="دوس على علامة + تحت وسجل أول مصروف. كل حاجة بتتحفظ على موبايلك بس." />}
  </ScrollView>;
}

const norm = (s: string) => s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064b-\u0652]/g, '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632));
export function Ledger({ S, open }: P) {
  const t = useTheme(), [find, setFind] = useState(''), [type, setType] = useState<'all' | L.Kind>('all'), pad = usePad();
  const data = useMemo(() => {
    const f = norm(find.trim()), g = new Map<string, L.Tx[]>();
    for (const x of S.tx.filter(x => (type === 'all' || x.type === type) && (!f || norm(`${x.note} ${F.cat(S, x.cat)[1]} ${x.amt / 1000}`).includes(f))).sort(byNew)) g.set(x.date, [...(g.get(x.date) || []), x]);
    return [...g].map(([date, data]) => ({ date, data, out: L.sum(data.filter(L.isOut)) }));
  }, [S, find, type]);
  return <SectionList sections={data} keyExtractor={x => x.id} contentContainerStyle={pad} showsVerticalScrollIndicator={false} stickySectionHeadersEnabled={false} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" initialNumToRender={14}
    ListHeaderComponent={<View><Head title="الحركات" /><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: t.fill, borderRadius: 99, paddingHorizontal: 15, marginBottom: 12 }}><Icon n="search" size={20} color={t.mute} /><TextInput value={find} onChangeText={setFind} placeholder="دور باسم أو تصنيف أو مبلغ" accessibilityLabel="بحث" placeholderTextColor={t.mute} style={[{ flex: 1, minHeight: 46, fontSize: 16, color: t.ink, padding: 0, textAlign: 'start' as any }, font(400)]} />{!!find && <Pressable onPress={() => setFind('')} hitSlop={12} accessibilityLabel="مسح البحث"><Icon n="x" size={18} color={t.mute} /></Pressable>}</View><Seg opts={[['all', 'الكل'], ['out', 'مصروف'], ['in', 'دخل']]} value={type} onChange={setType} /></View>}
    ListEmptyComponent={<Empty title={S.tx.length ? 'مفيش نتيجة' : 'لسه مفيش حركات'} text={S.tx.length ? 'جرب كلمة تانية أو غيّر الفلتر.' : 'دوس على + وسجل أول واحدة.'} />}
    renderSectionHeader={({ section: s }) => <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 16, marginBottom: 7, marginHorizontal: 6 }}><Mute w={600}>{F.dayName(s.date)}</Mute><Mute w={600}>{s.out ? F.money(S, s.out) : ''}</Mute></View>}
    renderItem={({ item, index, section }) => { const a = index === 0, z = index === section.data.length - 1; return <View style={{ backgroundColor: t.card, overflow: 'hidden', borderTopLeftRadius: a ? 24 : 0, borderTopRightRadius: a ? 24 : 0, borderBottomLeftRadius: z ? 24 : 0, borderBottomRightRadius: z ? 24 : 0 }}>{!a && <View style={{ height: 1, marginStart: 64, backgroundColor: t.hair }} />}<TxRow S={S} t={item} open={open} /></View>; }} />;
}

export function Stats({ S }: P) {
  const t = useTheme(), [kind, setKind] = useState<L.Period>('month'), [off, setOff] = useState(0), r = useMemo(() => L.report(S, kind, off), [S, kind, off]), m = useMemo(() => L.months(S), [S]), y = kind === 'year', net = r.income - r.spent;
  const name = kind === 'month' ? F.monthYear(r.a) : y ? r.a.slice(0, 4) : `${F.short(r.a)} – ${F.short(r.b)}`, before = { week: 'الأسبوع اللي قبله', month: 'الشهر اللي قبله', year: 'السنة اللي قبلها' }[kind], ch = r.prev ? Math.round((r.cur - r.prev) / r.prev * 100) : null;
  const cols: Col[] = r.bars.map(x => ({ label: x.key, vals: [[x.amt, t.solid]], read: `${y ? F.monthYear(x.key + '-01') : F.long(x.key)}: ${F.money(S, x.amt)}` }));
  const axis = kind === 'month' ? [0, 1, 2, 3, 4].map(i => String(+r.bars[Math.round(i * (r.bars.length - 1) / 4)].key.slice(8))) : r.bars.map(x => y ? String(+x.key.slice(5)) : F.weekday(x.key));
  return <ScrollView contentContainerStyle={usePad()} showsVerticalScrollIndicator={false}><Head title="التقارير" />
    <Seg opts={[['week', 'أسبوع'], ['month', 'شهر'], ['year', 'سنة']]} value={kind} onChange={k => { setKind(k); setOff(0); }} />
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}><Round icon="chevron-right" label="الفترة السابقة" onPress={() => setOff(off - 1)} /><T w={600}>{name}</T><Round icon="chevron-left" label="الفترة التالية" off={off >= 0} onPress={() => setOff(off + 1)} /></View>
    <Card style={{ padding: 18, borderRadius: 28 }}><View style={{ alignItems: 'flex-start' }}><Mute s={16}>إجمالي المصروف</Mute><Big S={S} a={r.spent} size={40} /></View>
      <Mute>{ch === null ? 'مفيش مصروفات في الفترة اللي قبلها للمقارنة' : ch === 0 ? `زي ${r.running ? 'نفس الأيام في ' : ''}${before}` : `${ch > 0 ? 'أكتر' : 'أقل'} بـ ${F.ltr(Math.abs(ch) + '%')} من ${r.running ? 'نفس الأيام في ' : ''}${before}`}</Mute>
      <Plot key={kind + off} cols={cols} axis={axis} hint={r.spent ? 'المس أي عمود تشوف قيمته' : 'مفيش مصروفات في الفترة دي'} />
      <View style={{ flexDirection: 'row', gap: 14, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: t.hair }}><View style={{ flex: 1, alignItems: 'flex-start' }}><Mute>متوسط اليوم</Mute><T s={17} w={700}>{F.money(S, Math.round(r.avg / 1000) * 1000)}</T></View><View style={{ flex: 1, alignItems: 'flex-start' }}><Mute>الصافي بعد الدخل</Mute><T s={17} w={700} c={net < 0 ? t.bad : t.in}>{F.money(S, Math.abs(net), net < 0 ? '−' : '+')}</T></View></View></Card>
    {r.cats.length > 0 && <Card style={{ padding: 18, borderRadius: 28, marginTop: 14, gap: 14 }}><T s={20} w={700}>فلوسك راحت فين</T>{r.cats.map(x => { const c = F.cat(S, x.cat); return <View key={x.cat} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Tile c={c} /><View style={{ flex: 1 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}><T s={15.5} w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{c[1]}</T><T s={15.5}>{F.money(S, x.amt)}  <Mute>{F.ltr((x.share < .01 ? '<1' : Math.round(x.share * 100)) + '%')}</Mute></T></View><View style={{ height: 8, borderRadius: 8, marginTop: 2, backgroundColor: t.solid, alignSelf: 'flex-start', width: `${Math.max(1.5, x.amt / r.cats[0].amt * 100)}%` }} /></View></View>; })}</Card>}
    <Card style={{ padding: 18, borderRadius: 28, marginTop: 14 }}><T s={20} w={700}>الدخل والمصروف في 6 شهور</T><Plot cols={m.map(x => ({ label: x.key, vals: [[x.in, t.in], [x.out, t.solid]], read: `${F.monthYear(x.key + '-01')}: دخل ${F.money(S, x.in)}، مصروف ${F.money(S, x.out)}` }))} axis={m.map(x => F.month(x.key + '-01'))} hint="المس أي شهر تشوف أرقامه" />
      <View style={{ flexDirection: 'row', gap: 18, marginTop: 10 }}>{[['دخل', t.in], ['مصروف', t.solid]].map(([l, c]) => <View key={l} style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><View style={{ width: 11, height: 11, borderRadius: 3, backgroundColor: c }} /><T s={14}>{l}</T></View>)}</View></Card>
  </ScrollView>;
}

export function Debts({ S, open, owe, setOwe }: P) {
  const t = useTheme(), now = L.today(), done = (a: boolean, b: boolean) => Number(a) - Number(b);
  const item = (id: string, k: 'plan' | 'debt' | 'goal', name: string, amt: number, v: number, a: string, b: string, bad: boolean) => <Pressable key={id} onPress={() => open({ k, id })} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? .65 : 1, marginBottom: 10 })}><Card style={{ padding: 17 }}><View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T s={17.5} w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T><T s={17.5} w={600}>{F.money(S, amt)}</T></View><Bar v={v} style={{ marginTop: 10, marginBottom: 8 }} /><View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Mute>{a}</Mute><T s={14} c={bad ? t.bad : t.mute}>{b}</T></View></Card></Pressable>;
  let tot: number, items, label: string, none: [string, string], add: string;
  if (owe === 'plan') {
    const l = [...S.plans].sort((a, b) => done(L.planNext(a) < 0, L.planNext(b) < 0) || (L.planDate(a, Math.max(0, L.planNext(a))) < L.planDate(b, Math.max(0, L.planNext(b))) ? -1 : 1));
    tot = L.sum(l, L.planLeft); label = 'باقي عليك من الأقساط'; none = ['مفيش أقساط', 'ضيف القسط مرة واحدة، والتطبيق يحسب المواعيد والباقي.']; add = 'قسط جديد';
    items = l.map(p => { const n = L.planNext(p), d = n < 0 ? 0 : L.diff(L.planDate(p, n), now); return item(p.id, 'plan', p.name, p.amt, L.planDone(p) / p.count, `اتدفع ${L.planDone(p)} من ${p.count}`, n < 0 ? 'خلص' : F.when(d), n >= 0 && d < 0); });
  } else if (owe === 'goal') {
    const l = [...S.goals].sort((a, b) => done(L.goalSaved(a) >= a.target, L.goalSaved(b) >= b.target) || ((a.due || '9') < (b.due || '9') ? -1 : 1));
    tot = L.sum(l, L.goalSaved); label = 'ادخرت لحد دلوقتي'; none = ['مفيش أهداف لسه', 'حدد مبلغ عايز توصله، والتطبيق يقولك محتاج تدخر كام كل شهر.']; add = 'هدف جديد';
    items = l.map(g => { const s = L.goalSaved(g), need = L.goalNeed(g, now), late = !!g.due && g.due < now && s < g.target; return item(g.id, 'goal', g.name, g.target, s / g.target, `وصلت ${F.money(S, s)}`, s >= g.target ? 'وصلت لهدفك' : late ? 'الميعاد فات' : need ? `${F.money(S, need)} في الشهر` : F.ltr(Math.floor(s / g.target * 100) + '%'), late); });
  } else {
    const l = S.debts.filter(d => d.dir === owe).sort((a, b) => done(L.debtLeft(a) <= 0, L.debtLeft(b) <= 0) || ((a.due || '9') < (b.due || '9') ? -1 : 1)), mine = owe === 'owe';
    tot = L.sum(l, L.debtLeft); label = mine ? 'باقي عليك لناس' : 'ليك عند ناس'; none = mine ? ['مفيش ديون عليك', 'لو استلفت من حد، سجله هنا وتابع اللي سددته.'] : ['محدش عليه فلوس ليك', 'لو سلفت حد، سجله هنا عشان متنساش.']; add = mine ? 'دين عليّا' : 'سلفة ليّا';
    items = l.map(d => { const left = L.debtLeft(d), n = d.due ? L.diff(d.due, now) : null; return item(d.id, 'debt', d.name, left, L.debtPaid(d) / d.amt, left <= 0 ? 'اتسدد' : `الباقي من ${F.money(S, d.amt)}`, left <= 0 ? 'خلص' : n === null ? 'من غير ميعاد' : F.when(n), left > 0 && n !== null && n < 0); });
  }
  return <ScrollView contentContainerStyle={usePad()} showsVerticalScrollIndicator={false}><Head title="ديون وأهداف" /><Seg opts={[['plan', 'أقساط'], ['owe', 'عليّا'], ['lent', 'ليّا'], ['goal', 'أهداف']]} value={owe} onChange={setOwe} />
    <View style={{ alignItems: 'center', marginBottom: 16 }}><Mute s={16}>{label}</Mute><Big S={S} a={tot} size={40} center /></View>
    {items.length ? items : <Empty title={none[0]} text={none[1]} />}<Btn icon="plus" style={{ marginTop: 10 }} onPress={() => open({ k: owe === 'plan' ? 'planForm' : owe === 'goal' ? 'goalForm' : 'debtForm' })}>{add}</Btn></ScrollView>;
}
