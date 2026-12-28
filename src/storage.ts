import Storage from 'expo-sqlite/kv-store';
export const read = () => Storage.getItemSync('state');
export const write = (json: string) => Storage.setItemSync('state', json);
