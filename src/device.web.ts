// معاينة المتصفح أثناء التطوير بس
import type { State } from './logic';
export const canNotify = false;
export const tap = () => {};
export const askNotify = async () => false;
export const schedule = (_: State) => {};
export const shareFile = async (name: string, text: string, type: string) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); };
export const pickText = () => new Promise<string | null>(ok => { const i = document.createElement('input'); i.type = 'file'; i.onchange = async () => ok(await i.files![0].text()); i.click(); });
export const canLock = async () => true;
export const unlock = async () => true;
