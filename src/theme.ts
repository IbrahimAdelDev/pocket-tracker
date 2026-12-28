import { createContext, useContext } from 'react';
const light = { dark: false, bg: '#f2f3f7', ink: '#0b0d12', mute: '#5a5f6b', hair: '#0b0d1216', card: '#ffffffd9', fill: '#7680961f', accent: '#1d5be0', solid: '#1d5be0', in: '#08706b', bad: '#c42b1c', glass: '#ffffff99', rim: '#ffffff', sheet: '#f4f5f9', on: '#ffffff', pocket: '#ffffffd0', stitch: '#1d5be05c', flat: '#fbfcff', fields: ['#9cc4ff', '#ffc9b3', '#bfe3f0'] };
const dark: typeof light = { dark: true, bg: '#000000', ink: '#f5f6f8', mute: '#a0a5b1', hair: '#ffffff1c', card: '#17181cdb', fill: '#8f98ad33', accent: '#7fabff', solid: '#2f6bf0', in: '#4fd0c4', bad: '#ff8a7a', glass: '#1e20268c', rim: '#ffffff40', sheet: '#141519', on: '#5b606c', pocket: '#1a1c22d8', stitch: '#8db4ff61', flat: '#22242a', fields: ['#123a86', '#5c2415', '#0d3540'] };
export const themes = { light, dark };
export type Theme = typeof light & { solidUI: boolean };
export const ThemeCtx = createContext<Theme>({ ...light, solidUI: false });
export const useTheme = () => useContext(ThemeCtx);
