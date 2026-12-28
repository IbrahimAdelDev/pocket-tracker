import * as L from './logic';
import { Native } from './native';
let timer: ReturnType<typeof setTimeout>;
export const updateWidget = (S: L.State) => { clearTimeout(timer); timer = setTimeout(() => { try { Native?.setWidget?.(JSON.stringify(L.widgetDays(S))); } catch (e) { console.warn('widget', e); } }, 300); };
