import { HStack, Image, Link, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { containerBackground, font, foregroundStyle, frame, minimumScaleFactor, lineLimit, tint, widgetURL } from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import * as L from './logic';

type Props = { label: string; amount: string; sub: string; v: number; over: boolean };
// بيشتغل في بيئة منفصلة: كل قيمة لازم تكون جوه الدالة
const Budget = (p: Props, e: WidgetEnvironment) => {
  'widget';
  const dark = e.colorScheme === 'dark', ink = dark ? '#f5f6f8' : '#0b0d12', mute = dark ? '#a0a5b1' : '#5a5f6b', blue = dark ? '#7fabff' : '#1d5be0', wide = e.widgetFamily === 'systemMedium';
  return (
    <HStack spacing={14} modifiers={[containerBackground(dark ? '#14161c' : '#f6f8fd', 'widget'), widgetURL(wide ? 'pockettracker://home' : 'pockettracker://add')]}>
      <VStack alignment="leading" spacing={5}>
        <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(mute), lineLimit(1), minimumScaleFactor(0.7)]}>{p.label}</Text>
        <Text modifiers={[font({ size: wide ? 30 : 24, weight: 'bold' }), foregroundStyle(p.over ? '#d93a2b' : ink), lineLimit(1), minimumScaleFactor(0.5)]}>{p.amount}</Text>
        <ProgressView value={p.v} modifiers={[tint(p.over ? '#d93a2b' : blue)]} />
        <Text modifiers={[font({ size: 13 }), foregroundStyle(mute), lineLimit(1), minimumScaleFactor(0.7)]}>{p.sub}</Text>
      </VStack>
      {wide ? <Spacer /> : null}
      {wide ? <Link destination="pockettracker://add"><Image systemName="plus.circle.fill" size={48} color={blue} modifiers={[frame({ width: 52, height: 52 })]} /></Link> : null}
    </HStack>
  );
};
const W = createWidget('PocketBudget', Budget, { label: 'Pocket Tracker', amount: '—', sub: 'افتح التطبيق أول مرة', v: 0, over: false });
let timer: ReturnType<typeof setTimeout>;
export const updateWidget = (S: L.State) => {
  clearTimeout(timer);
  timer = setTimeout(() => { try { W.updateTimeline(L.widgetDays(S).map(({ date, ...props }, i) => ({ date: i ? L.day(date) : new Date(), props }))); } catch (e) { console.warn('widget', e); } }, 300);
};
