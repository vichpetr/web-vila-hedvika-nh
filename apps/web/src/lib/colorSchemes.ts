/* Temporary, for choosing the colours on the preview: once one scheme is picked, its values move
   to globals.css and this file goes away together with SchemePicker.tsx. */

export interface ColorScheme {
  id: string;
  name: string;
  colors: Record<string, string>;
}

export const SCHEME_COOKIE = 'color_scheme';
export const SCHEME_PARAM = 'barvy';
export const DEFAULT_SCHEME = 'bezova-modra';

const COOL = { 'stone-50': '#f3f7fa', 'stone-100': '#e9eff4', 'stone-200': '#cbd8e2', 'stone-300': '#b4c5d2', 'stone-400': '#5a7183', 'stone-500': '#4c6173', 'stone-600': '#3e5467', 'stone-700': '#274056', 'stone-800': '#013259', 'stone-900': '#10263a' };
const PLUM = { 'stone-50': '#f9f7fb', 'stone-100': '#f2eef6', 'stone-200': '#dcd4e4', 'stone-300': '#c8bdd3', 'stone-400': '#72667f', 'stone-500': '#665a72', 'stone-600': '#564b62', 'stone-700': '#43384e', 'stone-800': '#33243f', 'stone-900': '#231829' };
const WARM = { 'stone-50': '#faf9f7', 'stone-100': '#f4f1ee', 'stone-200': '#ded8d2', 'stone-300': '#cbc4bd', 'stone-400': '#706963', 'stone-500': '#67605b', 'stone-600': '#57534e', 'stone-700': '#44403c', 'stone-800': '#292524', 'stone-900': '#1c1917' };

export const COLOR_SCHEMES: ColorScheme[] = [
  {
    id: 'modra',
    name: 'Tmavě modrá',
    colors: {
      ...COOL,
      surface: '#013259',
      'surface-deep': '#00233f',
      'surface-line': '#3a6285',
      'surface-text': '#d9e5ee',
      'on-surface': '#ffffff',
      'surface-btn': '#ffffff',
      'surface-btn-hover': '#e3ecf3',
      'on-surface-btn': '#013259',
      brand: '#013259',
      'brand-deep': '#00233f',
      tint: '#e3ecf3',
    },
  },
  {
    id: 'svetle-modra',
    name: 'Světle modrá',
    colors: {
      ...COOL,
      surface: '#cfe0ec',
      'surface-deep': '#b7cfdf',
      'surface-line': '#8fb0c6',
      'surface-text': '#274056',
      'on-surface': '#10263a',
      'surface-btn': '#013259',
      'surface-btn-hover': '#00233f',
      'on-surface-btn': '#ffffff',
      brand: '#013259',
      'brand-deep': '#00233f',
      tint: '#edf3f7',
    },
  },
  {
    id: 'fialova',
    name: 'Fialová',
    colors: {
      ...PLUM,
      surface: '#46305c',
      'surface-deep': '#332244',
      'surface-line': '#7a6391',
      'surface-text': '#e6ddee',
      'on-surface': '#ffffff',
      'surface-btn': '#ffffff',
      'surface-btn-hover': '#eee8f3',
      'on-surface-btn': '#46305c',
      brand: '#46305c',
      'brand-deep': '#332244',
      tint: '#eee8f3',
    },
  },
  {
    id: 'levandulova',
    name: 'Světle fialová',
    colors: {
      ...PLUM,
      surface: '#dfd3ea',
      'surface-deep': '#cdbddb',
      'surface-line': '#ab95bf',
      'surface-text': '#43384e',
      'on-surface': '#231829',
      'surface-btn': '#4f3468',
      'surface-btn-hover': '#38244b',
      'on-surface-btn': '#ffffff',
      brand: '#4f3468',
      'brand-deep': '#38244b',
      tint: '#f3eef7',
    },
  },
  {
    id: 'oranzova',
    name: 'Cihlově oranžová',
    colors: {
      ...WARM,
      surface: '#9c4518',
      'surface-deep': '#7c3410',
      'surface-line': '#c97f57',
      'surface-text': '#fbe6d8',
      'on-surface': '#ffffff',
      'surface-btn': '#ffffff',
      'surface-btn-hover': '#f8ebe1',
      'on-surface-btn': '#9c4518',
      brand: '#9c4518',
      'brand-deep': '#7c3410',
      tint: '#f8ebe1',
    },
  },
  {
    id: 'merunkova',
    name: 'Světle oranžová',
    colors: {
      ...WARM,
      surface: '#f6d9be',
      'surface-deep': '#ecc4a0',
      'surface-line': '#d39f74',
      'surface-text': '#5a3a22',
      'on-surface': '#2b1a0e',
      'surface-btn': '#8f3f15',
      'surface-btn-hover': '#702f0d',
      'on-surface-btn': '#ffffff',
      brand: '#8f3f15',
      'brand-deep': '#702f0d',
      tint: '#fcf1e6',
    },
  },
  {
    id: 'bezova-modra',
    name: 'Béžová s modrou z loga',
    colors: {
      ...WARM,
      surface: '#eae0d0',
      'surface-deep': '#dbcdb7',
      'surface-line': '#bfae93',
      'surface-text': '#4a4339',
      'on-surface': '#10263a',
      'surface-btn': '#013259',
      'surface-btn-hover': '#00233f',
      'on-surface-btn': '#ffffff',
      brand: '#013259',
      'brand-deep': '#00233f',
      tint: '#f7f3ec',
    },
  },
  {
    id: 'bezova-hneda',
    name: 'Béžová s hnědou',
    colors: {
      ...WARM,
      surface: '#eae0d0',
      'surface-deep': '#dbcdb7',
      'surface-line': '#bfae93',
      'surface-text': '#51463a',
      'on-surface': '#2c2118',
      'surface-btn': '#5e4128',
      'surface-btn-hover': '#442d1a',
      'on-surface-btn': '#ffffff',
      brand: '#5e4128',
      'brand-deep': '#442d1a',
      tint: '#f7f3ec',
    },
  },
  {
    id: 'hneda',
    name: 'Čokoládově hnědá',
    colors: {
      ...WARM,
      surface: '#5a4130',
      'surface-deep': '#432f22',
      'surface-line': '#8d705b',
      'surface-text': '#eee2d8',
      'on-surface': '#ffffff',
      'surface-btn': '#ffffff',
      'surface-btn-hover': '#f3ece5',
      'on-surface-btn': '#5a4130',
      brand: '#5a4130',
      'brand-deep': '#432f22',
      tint: '#f3ece5',
    },
  },
  {
    id: 'hnedoseda',
    name: 'Tmavě hnědošedá',
    colors: {
      ...WARM,
      surface: '#292524',
      'surface-deep': '#1c1917',
      'surface-line': '#57534e',
      'surface-text': '#e7e5e4',
      'on-surface': '#ffffff',
      'surface-btn': '#ffffff',
      'surface-btn-hover': '#efebe6',
      'on-surface-btn': '#292524',
      brand: '#292524',
      'brand-deep': '#1c1917',
      tint: '#efebe6',
    },
  },
];

export const findScheme = (id: string | null | undefined) => COLOR_SCHEMES.find(s => s.id === id);

export const schemeVars = ({ colors }: ColorScheme): Record<string, string> =>
  Object.fromEntries(Object.entries(colors).map(([name, value]) => [`--color-${name}`, value]));
