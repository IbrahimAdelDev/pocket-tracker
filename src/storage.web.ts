export const read = () => localStorage.getItem('state');
export const write = (json: string) => localStorage.setItem('state', json);
