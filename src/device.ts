import { Platform } from 'react-native';
import * as N from 'expo-notifications';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import * as Auth from 'expo-local-authentication';
import * as Picker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as L from './logic';

export const canNotify = true;
N.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });
export const tap = () => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };

const channel = () => Platform.OS === 'android' ? N.setNotificationChannelAsync('dues', { name: 'مواعيد السداد', importance: N.AndroidImportance.HIGH }) : Promise.resolve(null);
export async function askNotify() { await channel(); const now = await N.getPermissionsAsync(); return now.granted || (await N.requestPermissionsAsync()).granted; }

let timer: ReturnType<typeof setTimeout>, chain: Promise<unknown> = Promise.resolve();
export function schedule(S: L.State) { // قبل الميعاد بيوم ويوم الميعاد، الساعة 10 الصبح
  clearTimeout(timer);
  timer = setTimeout(() => {
    chain = chain.then(async () => {
      await N.cancelAllScheduledNotificationsAsync(); if (!S.set.remind) return; await channel();
      const now = Date.now(), cur = L.CUR[S.set.cur], list = L.ahead(S).flatMap(d => [1, 0].map(k => {
        const at = L.day(L.addDays(d.date, -k)); at.setHours(10, 0, 0, 0);
        return { at, title: `${d.title} · ${k ? 'بكرة' : 'النهارده'}`, body: `${d.sub} · ${L.num(d.amt, cur[1])} ${cur[0]}` };
      })).filter(x => x.at.getTime() > now).sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, 60);
      for (const x of list) await N.scheduleNotificationAsync({ content: { title: x.title, body: x.body }, trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: x.at, channelId: 'dues' } });
    }).catch(e => console.warn('notifications', e));
  }, 800);
}
export async function shareFile(name: string, text: string, mimeType: string) {
  const f = new File(Paths.cache, name); if (f.exists) f.delete(); f.create(); f.write(text);
  await Sharing.shareAsync(f.uri, { mimeType });
}
export async function pickText(): Promise<string | null> {
  const r = await Picker.getDocumentAsync({ type: Platform.OS === 'ios' ? ['public.json', 'public.text'] : '*/*', copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}

// ---------- القفل بالبصمة أو الوجه، ولو مش متاحين رمز الموبايل
export const canLock = async () => (await Auth.getEnrolledLevelAsync()) !== Auth.SecurityLevel.NONE;
export async function unlock(): Promise<boolean> {
  if (!await canLock()) return true; // قفل الموبايل نفسه اتشال، فمفيش حاجة نتأكد بيها
  return (await Auth.authenticateAsync({ promptMessage: 'افتح Pocket Tracker', cancelLabel: 'إلغاء' })).success;
}
