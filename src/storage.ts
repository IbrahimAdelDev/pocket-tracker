import Storage from 'expo-sqlite/kv-store';
export const read = (key = 'state') => Storage.getItemSync(key);
export const write = (json: string, key = 'state') => Storage.setItemSync(key, json);
