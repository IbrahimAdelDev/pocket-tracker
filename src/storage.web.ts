export const read = (key = 'state') => localStorage.getItem(key);
export const write = (json: string, key = 'state') => localStorage.setItem(key, json);
