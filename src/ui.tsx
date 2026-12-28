import { createContext, useContext, useState, type ReactNode, type ComponentRef, type RefObject } from 'react';
import { Platform, Pressable, StyleSheet, Switch, Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Icon } from './icons';
import { useTheme } from './theme';
import { full, money, type Cat } from './format';
import * as L from './logic';

const FONT: Record<string, string> = { 400: 'Vazirmatn_400Regular', 500: 'Vazirmatn_500Medium', 600: 'Vazirmatn_600SemiBold', 700: 'Vazirmatn_700Bold' };
type W = 400 | 500 | 600 | 700;
// الآيفون بخط النظام (SF)، والأندرويد بخط Vazirmatn
export const font = (w: W): TextStyle => Platform.OS === 'ios' ? { fontWeight: String(w) as any } : { fontFamily: FONT[w] };
export function T({ s = 16, w = 400, c, style, ...p }: { s?: number; w?: W; c?: string } & TextProps) {
  const t = useTheme(); return <Text maxFontSizeMultiplier={1.25} {...p} style={[{ fontSize: s, lineHeight: Math.round(s * 1.5), color: c || t.ink, writingDirection: 'rtl' }, font(w), style]} />;
}
export const Mute = ({ s = 14, ...p }: { s?: number; w?: W } & TextProps) => <T s={s} c={useTheme().mute} {...p} />;

// ---------- الزجاج: Liquid Glass الأصلي على iOS 26+، وblur على الباقي
export const liquid = Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
export const BlurCtx = createContext<RefObject<ComponentRef<typeof View> | null> | undefined>(undefined);
export function Glass({ children, style, tint, blur }: { children?: ReactNode; style?: StyleProp<ViewStyle>; tint?: string; blur?: boolean }) {
  const t = useTheme(), target = useContext(BlurCtx);
  if (liquid && !t.solidUI) return <GlassView style={style} glassEffectStyle="regular" isInteractive tintColor={tint} colorScheme={t.dark ? 'dark' : 'light'}>{children}</GlassView>;
  const r = StyleSheet.flatten(style)?.borderRadius ?? 0, live = !t.solidUI && (Platform.OS !== 'android' || !!blur);
  return <View style={[styles.shade, { backgroundColor: live ? undefined : tint || t.flat, borderRadius: r, boxShadow: t.dark ? '0 8px 24px #000000a0' : '0 8px 24px #1b2a4a2b' } as any, style]}>
    <View style={[StyleSheet.absoluteFill, { borderRadius: r, overflow: 'hidden', borderWidth: 1, borderColor: t.dark ? '#ffffff26' : '#ffffffb0' }]} pointerEvents="none">
      {live && <BlurView style={StyleSheet.absoluteFill} intensity={t.dark ? 45 : 55} tint={t.dark ? 'dark' : 'light'} blurTarget={target} blurMethod="dimezisBlurViewSdk31Plus" />}
      <LinearGradient style={StyleSheet.absoluteFill} colors={tint ? [tint, tint] : live ? [t.dark ? '#ffffff1f' : '#ffffffb8', t.glass, t.glass] : [t.flat, t.flat]} />
      <LinearGradient style={{ height: '50%' }} colors={[t.dark || tint ? '#ffffff26' : '#ffffff', '#ffffff00']} />
    </View>{children}
  </View>;
}
export function Backdrop() {
  const t = useTheme(), at = [['90%', '2%', '75%', '42%'], ['4%', '20%', '72%', '34%'], ['18%', '100%', '82%', '38%']];
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: t.bg }]} pointerEvents="none"><Svg width="100%" height="100%"><Defs>{t.fields.map((c, i) => <RadialGradient key={c} id={`g${i}`} cx={at[i][0]} cy={at[i][1]} rx={at[i][2]} ry={at[i][3]} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={c} stopOpacity="1" /><Stop offset="1" stopColor={c} stopOpacity="0" /></RadialGradient>)}</Defs>{t.fields.map((c, i) => <Rect key={c} width="100%" height="100%" fill={`url(#g${i})`} />)}</Svg></View>;
}

// ---------- عناصر
export const Tile = ({ c, size = 38 }: { c: Cat; size?: number }) => <View style={[styles.tile, { width: size, height: size, backgroundColor: c[3] }]}><Icon n={c[2]} size={size * .53} color="#fff" /></View>;
export const Big = ({ S, a, size = 46, center }: { S: L.State; a: number; size?: number; center?: boolean }) => <T s={size} w={700} numberOfLines={1} adjustsFontSizeToFit style={{ lineHeight: size * 1.38, textAlign: center ? 'center' : undefined, letterSpacing: Platform.OS === 'ios' ? -1 : 0 }}>{`\u200f\u2066${L.num(a, L.CUR[S.set.cur][1])}\u2069`}<T s={size * .42} w={600} c={useTheme().mute}>{` ${L.CUR[S.set.cur][0]}`}</T></T>;
export const Bar = ({ v, over, style }: { v: number; over?: boolean; style?: StyleProp<ViewStyle> }) => { const t = useTheme(); return <View style={[{ height: 9, borderRadius: 9, backgroundColor: t.fill, overflow: 'hidden' }, style]}><View style={{ height: 9, borderRadius: 9, width: `${Math.max(0, Math.min(1, v)) * 100}%`, backgroundColor: over ? t.bad : t.solid }} /></View>; };
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => { const t = useTheme(); return <View style={[{ backgroundColor: t.card, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, borderColor: t.hair, overflow: 'hidden' }, style]}>{children}</View>; };
export function Chips<V extends string>({ opts, value, onChange, label }: { opts: [V, string][]; value: V; onChange: (v: V) => void; label?: string }) {
  const t = useTheme(); return <View style={{ marginBottom: 14 }}>{!!label && <Mute style={{ marginStart: 6, marginBottom: 5 }}>{label}</Mute>}<View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{opts.map(([v, l]) => <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="radio" accessibilityState={{ checked: v === value }} style={{ minHeight: 44, justifyContent: 'center', borderRadius: 99, paddingHorizontal: 15, backgroundColor: v === value ? t.solid : t.fill }}><T s={14.5} w={600} c={v === value ? '#fff' : t.ink}>{l}</T></Pressable>)}</View></View>;
}
export const Line = ({ inset = 0 }: { inset?: number }) => <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: useTheme().hair, marginStart: inset }} />;
export const Link = ({ children, onPress, c }: { children: string; onPress: () => void; c?: string }) => <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" style={({ pressed }) => ({ minHeight: 32, justifyContent: 'center', opacity: pressed ? .5 : 1 })}><T s={15.5} w={600} c={c || useTheme().accent}>{children}</T></Pressable>;
export function Row({ lead, title, sub, end, onPress, bad }: { lead?: ReactNode; title: string; sub?: string; end?: ReactNode; onPress?: () => void; bad?: boolean }) {
  const t = useTheme();
  return <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.fill }]}>{lead}
    <View style={{ flex: 1, alignItems: 'flex-start' }}><T w={600} numberOfLines={1} style={{ lineHeight: 23 }}>{title}</T>{!!sub && <T s={13.5} c={bad ? t.bad : t.mute} numberOfLines={1} style={{ lineHeight: 20 }}>{sub}</T>}</View>{end}</Pressable>;
}
export const Rows = ({ children, inset = 64 }: { children: ReactNode[]; inset?: number }) => <Card>{children.map((c, i) => <View key={i}>{i > 0 && <Line inset={inset} />}{c}</View>)}</Card>;
export const Amt = ({ S, a, kind, sign = '' }: { S: L.State; a: number; kind?: 'in'; sign?: string }) => <T w={600} c={kind ? useTheme().in : undefined}>{money(S, a, sign)}</T>;
export const Empty = ({ title, text }: { title: string; text: string }) => <Card style={{ padding: 28, alignItems: 'center' }}><T s={19} w={700}>{title}</T><Mute s={15.5} style={{ textAlign: 'center', marginTop: 4 }}>{text}</Mute></Card>;
export function Seg<V extends string>({ opts, value, onChange }: { opts: [V, string][]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', padding: 3, borderRadius: 99, backgroundColor: t.fill, marginBottom: 14 }}>{opts.map(([v, l]) => <Pressable key={v} onPress={() => onChange(v)} accessibilityRole="radio" accessibilityState={{ checked: v === value }} style={[{ flex: 1, minHeight: 40, borderRadius: 99, alignItems: 'center', justifyContent: 'center' }, v === value && ({ backgroundColor: t.on, boxShadow: '0 2px 8px #0000001f' } as any)]}><T s={15} w={600}>{l}</T></Pressable>)}</View>;
}
export function Btn({ children, icon, kind, onPress, style, small }: { small?: boolean; children: string; icon?: string; kind?: 'go' | 'del'; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  const t = useTheme(), c = kind === 'go' ? '#fff' : kind === 'del' ? t.bad : t.ink;
  return <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.btn, small && { minHeight: 44, paddingHorizontal: 8 }, { backgroundColor: kind === 'go' ? t.solid : t.fill, transform: [{ scale: pressed ? .97 : 1 }] }, style]}>{icon && <Icon n={icon} size={20} color={c} />}<T s={small ? 15 : 17} w={600} c={c} numberOfLines={small ? 1 : undefined}>{children}</T></Pressable>;
}
export const Round = ({ icon, label, onPress, off, size = 44 }: { icon: string; label: string; onPress: () => void; off?: boolean; size?: number }) => { const t = useTheme(); return <Pressable onPress={onPress} disabled={off} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => ({ width: size, height: size, borderRadius: size, backgroundColor: t.fill, alignItems: 'center', justifyContent: 'center', opacity: off ? .3 : pressed ? .6 : 1 })}><Icon n={icon} color={t.ink} /></Pressable>; };

// ---------- الحقول
export const Form = ({ children }: { children: ReactNode }) => <Card style={{ marginBottom: 14 }}>{(Array.isArray(children) ? children.flat().filter(Boolean) : [children]).map((c, i) => <View key={i}>{i > 0 && <Line inset={16} />}{c}</View>)}</Card>;
const Field = ({ label, children }: { label: string; children: ReactNode }) => <View style={styles.field}><T style={{ flexShrink: 1 }}>{label}</T>{children}</View>;
export function Input({ label, ...p }: { label: string } & TextInputProps) {
  const t = useTheme(); return <Field label={label}><TextInput accessibilityLabel={label} placeholderTextColor={t.mute} maxFontSizeMultiplier={1.25} autoComplete="off" {...p} style={[styles.input, font(500), { color: t.accent }]} /></Field>;
}
export const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => { const t = useTheme(); return <Field label={label}><Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: t.solid, false: t.dark ? '#3a3d46' : '#d5d8e0' }} thumbColor="#fff" ios_backgroundColor={t.fill} /></Field>; };
export function DateField({ label, value, onChange, optional }: { label: string; value: string; onChange: (v: string) => void; optional?: boolean }) {
  const t = useTheme(), d = value ? L.day(value) : new Date();
  if (Platform.OS === 'web') return <Input label={label} value={value} onChangeText={onChange} />;
  const press = () => Platform.OS === 'ios' ? onChange(L.today()) : DateTimePickerAndroid.open({ value: d, mode: 'date', firstDayOfWeek: 6, onValueChange: (_e, x) => onChange(L.iso(x)) });
  return <Field label={label}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
    {optional && !!value && <Link c={t.mute} onPress={() => onChange('')}>مسح</Link>}
    {Platform.OS === 'ios' && value ? <DateTimePicker value={d} mode="date" display="compact" locale="ar-EG" accentColor={t.accent} themeVariant={t.dark ? 'dark' : 'light'} onValueChange={(_e, x) => onChange(L.iso(x))} /> : <Link onPress={press}>{value ? full(value) : 'اختياري'}</Link>}
  </View></Field>;
}
export function Money({ S, value, onChange, autoFocus }: { S: L.State; value: string; onChange: (v: string) => void; autoFocus?: boolean }) {
  const t = useTheme(); return <View style={{ alignItems: 'center', marginBottom: 12 }}><TextInput value={value} onChangeText={onChange} autoFocus={autoFocus} keyboardType="decimal-pad" accessibilityLabel="المبلغ" placeholder="0" placeholderTextColor={t.mute + '80'} maxLength={14} maxFontSizeMultiplier={1.1} style={[{ fontSize: 50, minHeight: 72, width: '100%', textAlign: 'center', color: t.ink, padding: 0, writingDirection: 'ltr' }, font(700), Platform.OS === 'web' && ({ outlineStyle: 'none' } as any)]} /><Mute s={16} w={600}>{L.CUR[S.set.cur][2]}</Mute></View>;
}

// ---------- رسم بأعمدة: المس عمود تشوف قيمته
export type Col = { label: string; vals: [number, string][]; read: string };
export function Plot({ cols, axis, hint }: { cols: Col[]; axis: string[]; hint: string }) {
  const t = useTheme(), [at, setAt] = useState(-1), max = Math.max(1, ...cols.flatMap(c => c.vals.map(v => v[0]))), dense = cols.length > 12;
  return <View><View style={{ height: 168, flexDirection: 'row', gap: 2, marginTop: 14, borderBottomWidth: 1, borderColor: t.hair }}>
    {[0, '50%'].map((top, i) => <View key={i} pointerEvents="none" style={{ position: 'absolute', top: top as any, start: 0, end: 0, height: 1, backgroundColor: t.hair }} />)}
    {cols.map((c, i) => <Pressable key={i} onPressIn={() => setAt(i)} accessibilityLabel={c.read} style={{ flex: 1, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2, opacity: at < 0 || at === i ? 1 : .35 }}>{c.vals.map(([v, color], k) => <View key={k} style={{ flex: 1, maxWidth: 24, height: `${v ? Math.max(1.5, v / max * 100) : 0}%`, backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4 }} />)}</Pressable>)}
  </View><View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>{axis.map((a, i) => <Mute key={i} s={12.5} numberOfLines={1} style={dense ? undefined : { flex: 1, textAlign: 'center' }}>{a}</Mute>)}</View>
    <Mute style={{ marginTop: 4 }}>{cols[at]?.read ?? hint}</Mute></View>;
}
const styles = StyleSheet.create({
  shade: {}, tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingHorizontal: 14, paddingVertical: 9 },
  btn: { minHeight: 52, borderRadius: 99, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 16 },
  field: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 52, paddingHorizontal: 16 },
  input: { flex: 1, minWidth: 90, minHeight: 50, fontSize: 16, padding: 0, textAlign: 'end' as any },
});
