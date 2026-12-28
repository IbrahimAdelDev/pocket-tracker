// نسخة تلقائية في ملف واحد بيختار مكانه المستخدم (Google Drive أو أي مكان).
// الكتابة بتتم عن طريق تطبيق Drive نفسه، فالتطبيق ده مش محتاج إذن إنترنت ولا حساب.
import * as L from './logic';
import { Native } from './native';
import { read, write } from './storage';
import { get } from './store';

type Meta = { uri: string; name: string; at: number; hash: string; bad: boolean };
export const canBackup = !!Native;
let meta: Meta | null = null; try { meta = JSON.parse(read('backup') || 'null'); } catch {}
const save = (m: Meta | null) => { meta = m; write(JSON.stringify(m), 'backup'); };
const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return `${s.length}-${h}`; };
export const backupInfo = () => meta;
export async function enableBackup() {
  const json = JSON.stringify(get()), r = await Native!.createBackup('pocket-auto-backup.json', json); if (!r) return false;
  if (meta) Native!.releaseBackup(meta.uri); save({ ...r, at: Date.now(), hash: hash(json), bad: false }); return true;
}
export function disableBackup() { if (meta) Native?.releaseBackup(meta.uri); save(null); }
let busy = false;
export async function runBackup() {
  const S = get(); if (!Native || !meta || busy || L.isEmpty(S)) return; // تطبيق فاضي مبيمسحش نسخة سليمة
  const json = JSON.stringify(S), h = hash(json); if (h === meta.hash && !meta.bad) return;
  busy = true; const m = meta;
  try { await Native.writeBackup(m.uri, json); if (meta === m) save({ ...m, at: Date.now(), hash: h, bad: false }); } catch { if (meta === m) save({ ...m, bad: true }); } finally { busy = false; }
}
