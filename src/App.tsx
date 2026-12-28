import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Appearance, AppState, BackHandler, Platform, Pressable, View, useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Splash from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { BlurTargetView } from 'expo-blur';
import { useFonts } from 'expo-font';
import { Vazirmatn_400Regular } from '@expo-google-fonts/vazirmatn/400Regular';
import { Vazirmatn_500Medium } from '@expo-google-fonts/vazirmatn/500Medium';
import { Vazirmatn_600SemiBold } from '@expo-google-fonts/vazirmatn/600SemiBold';
import { Vazirmatn_700Bold } from '@expo-google-fonts/vazirmatn/700Bold';
import { boot, hideToast, useStore, type Toast } from './store';
import { ThemeCtx, themes, useTheme } from './theme';
import { Icon } from './icons';
import { Backdrop, BlurCtx, Glass, Link, T } from './ui';
import { Debts, Home, Ledger, Stats, type Owe, type Tab } from './screens';
import { SheetHost, type Sheet } from './sheets';

Splash.preventAutoHideAsync().catch(() => {});
boot();
const TABS: [Tab, string, string][] = [['home', 'الرئيسية', 'wallet'], ['list', 'الحركات', 'list'], ['stats', 'التقارير', 'chart-column'], ['debts', 'الديون', 'handshake']];
const SCREENS = { home: Home, list: Ledger, stats: Stats, debts: Debts };

function ToastView({ x }: { x: Toast }) {
  const i = useSafeAreaInsets(); useEffect(() => { const t = setTimeout(() => hideToast(x.id), x.undo ? 6000 : 4500); return () => clearTimeout(t); }, [x.id]);
  return <View pointerEvents="box-none" style={{ position: 'absolute', bottom: i.bottom + 90, left: 16, right: 16, alignItems: 'center' }}><Glass blur style={{ borderRadius: 26, minHeight: 50, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}><T s={15} w={600} accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>{x.msg}</T>{x.undo && <Link onPress={() => { hideToast(x.id); x.undo!(); }}>تراجع</Link>}</Glass></View>;
}
function Dock({ tab, go, add }: { tab: Tab; go: (t: Tab) => void; add: () => void }) {
  const t = useTheme(), i = useSafeAreaInsets();
  return <View pointerEvents="box-none" style={{ position: 'absolute', bottom: Math.max(i.bottom, 8) + 8, left: 0, right: 0, paddingHorizontal: 16, flexDirection: 'row', gap: 10, width: '100%', maxWidth: 600, alignSelf: 'center' }}>
    <Glass blur style={{ flex: 1, height: 64, borderRadius: 32, padding: 4, flexDirection: 'row' }}>{TABS.map(([k, l, n]) => { const on = k === tab, c = on ? t.accent : t.ink; return <Pressable key={k} onPress={() => go(k)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={({ pressed }) => ({ flex: 1, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.fill : 'transparent', transform: [{ scale: pressed ? 1.06 : 1 }] })}><Icon n={n} color={c} /><T s={12.5} w={600} c={c} maxFontSizeMultiplier={1} style={{ lineHeight: 18 }}>{l}</T></Pressable>; })}</Glass>
    <Pressable onPress={add} accessibilityRole="button" accessibilityLabel="إضافة" style={({ pressed }) => ({ transform: [{ scale: pressed ? 1.08 : 1 }] })}><Glass blur tint={t.dark ? '#2f6bf0d9' : '#1d5be0d9'} style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' }}><View><Icon n="plus" size={28} w={2.4} color="#fff" /></View></Glass></Pressable>
  </View>;
}
function Root() {
  const { S, toast } = useStore(), system = useColorScheme(), dark = S.set.theme === 'auto' ? system === 'dark' : S.set.theme === 'dark', theme = { ...themes[dark ? 'dark' : 'light'], solidUI: S.set.flat };
  const [tab, setTab] = useState<Tab>('home'), [owe, setOwe] = useState<Owe>('plan'), [sheet, setSheet] = useState<Sheet | null>(null), [, wake] = useState(0), target = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => { if (Platform.OS !== 'web') Appearance.setColorScheme(S.set.theme === 'auto' ? 'unspecified' : S.set.theme); }, [S.set.theme]);
  useEffect(() => { SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {}); }, [dark]);
  useEffect(() => { const a = AppState.addEventListener('change', s => { if (s === 'active') wake(n => n + 1); }); return () => a.remove(); }, []); // عشان "النهارده" يتحدث بعد نص الليل
  useEffect(() => { if (tab === 'home') return; const b = BackHandler.addEventListener('hardwareBackPress', () => { setTab('home'); return true; }); return () => b.remove(); }, [tab]);
  const View1 = SCREENS[tab];
  return <ThemeCtx.Provider value={theme}><BlurCtx.Provider value={target}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <View style={{ flex: 1, backgroundColor: theme.bg }} importantForAccessibility={sheet ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={!!sheet}>
      <BlurTargetView ref={target} style={{ flex: 1 }}><Backdrop /><View1 S={S} open={setSheet} go={setTab} owe={owe} setOwe={setOwe} /></BlurTargetView>
      <Dock tab={tab} go={setTab} add={() => setSheet({ k: tab !== 'debts' ? 'tx' : owe === 'plan' ? 'planForm' : 'debtForm' })} />
      {toast && !sheet && <ToastView key={toast.id} x={toast} />}
    </View>
    {sheet && <SheetHost S={S} s={sheet} open={setSheet} close={() => setSheet(null)} owe={owe} setOwe={setOwe} />}
  </BlurCtx.Provider></ThemeCtx.Provider>;
}
export default function App() {
  const [ok, bad] = useFonts(Platform.OS === 'ios' ? {} : { Vazirmatn_400Regular, Vazirmatn_500Medium, Vazirmatn_600SemiBold, Vazirmatn_700Bold }), ready = ok || !!bad;
  useEffect(() => { if (ready) Splash.hideAsync().catch(() => {}); }, [ready]);
  if (!ready) return null;
  return <GestureHandlerRootView style={{ flex: 1 }}><SafeAreaProvider><Root /></SafeAreaProvider></GestureHandlerRootView>;
}
