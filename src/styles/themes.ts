export type ThemeId =
  | 'classic_editorial'
  | 'royal_emerald'
  | 'rosewood_burgundy'
  | 'midnight_navy'
  | 'terracotta_olive'
  | 'lavender_plum'
  | 'custom';

export interface ThemeSwatches {
  ivory: string; // Main canvas background
  cream: string; // Card & sidebar surface
  dustyRose: string; // Soft accent / tint
  champagne: string; // Borders & secondary accent
  sage: string; // Positive / status accent
  espresso: string; // Primary headings, buttons, active nav
  warmGrey: string; // Secondary muted text
}

export interface ColorTheme {
  id: ThemeId;
  name: string;
  description: string;
  swatches: ThemeSwatches;
  chartColors: [string, string, string, string];
}

export const DEFAULT_CUSTOM_SWATCHES: ThemeSwatches = {
  ivory: '#F5EDE3',
  cream: '#FFFDF9',
  dustyRose: '#E5C7C1',
  champagne: '#C8A87A',
  sage: '#CBD6C6',
  espresso: '#3F302A',
  warmGrey: '#786860',
};

export const COLOR_THEMES: ColorTheme[] = [
  {
    id: 'classic_editorial',
    name: 'Classic Champagne & Ivory',
    description: 'Warm ivory canvas, dusty rose accents, champagne gold & rich espresso',
    swatches: DEFAULT_CUSTOM_SWATCHES,
    chartColors: ['#3F302A', '#C8A87A', '#E5C7C1', '#9BB095'],
  },
  {
    id: 'royal_emerald',
    name: 'Royal Emerald & Gold',
    description: 'Soft botanical alabaster, antique gold & deep emerald green',
    swatches: {
      ivory: '#EBF2ED',
      cream: '#FCFDFC',
      dustyRose: '#C7DBC9',
      champagne: '#C5A059',
      sage: '#B4CEB8',
      espresso: '#183D2E',
      warmGrey: '#556B5E',
    },
    chartColors: ['#183D2E', '#C5A059', '#6B9980', '#B4CEB8'],
  },
  {
    id: 'rosewood_burgundy',
    name: 'Rosewood & Burgundy',
    description: 'Blush silk canvas, vintage rose, rose gold & deep burgundy wine',
    swatches: {
      ivory: '#F7EBEF',
      cream: '#FFFCFD',
      dustyRose: '#E8BFC7',
      champagne: '#C98A8E',
      sage: '#D8E0D6',
      espresso: '#5E1B2D',
      warmGrey: '#825B66',
    },
    chartColors: ['#5E1B2D', '#C98A8E', '#E8BFC7', '#9E6B77'],
  },
  {
    id: 'midnight_navy',
    name: 'Midnight Navy & Gold',
    description: 'Crisp mist canvas, powder blue, burnished gold & midnight navy',
    swatches: {
      ivory: '#EBF0F6',
      cream: '#FAFBFD',
      dustyRose: '#C7D6E8',
      champagne: '#C9A24D',
      sage: '#C4DBD8',
      espresso: '#1A2C44',
      warmGrey: '#58697E',
    },
    chartColors: ['#1A2C44', '#C9A24D', '#5E81AC', '#A3B8D0'],
  },
  {
    id: 'terracotta_olive',
    name: 'Terracotta & Olive',
    description: 'Warm sand canvas, sunlit terracotta, copper & earthy umber',
    swatches: {
      ivory: '#F6ECE4',
      cream: '#FFFBF7',
      dustyRose: '#E6B8A2',
      champagne: '#C47E5A',
      sage: '#C8D2BC',
      espresso: '#47281E',
      warmGrey: '#7B5E53',
    },
    chartColors: ['#47281E', '#C47E5A', '#E6B8A2', '#7E8F6E'],
  },
  {
    id: 'lavender_plum',
    name: 'Lavender & Plum',
    description: 'Soft lilac mist, dusty lavender, silver champagne & royal plum',
    swatches: {
      ivory: '#F2ECF7',
      cream: '#FDFBFE',
      dustyRose: '#D9C7E8',
      champagne: '#B296C9',
      sage: '#CFE0D9',
      espresso: '#3B214A',
      warmGrey: '#6E5B7B',
    },
    chartColors: ['#3B214A', '#B296C9', '#D9C7E8', '#7A5B91'],
  },
];

const DARK_THEME_VARIANTS: Record<Exclude<ThemeId, 'custom'>, { swatches: ThemeSwatches; chartColors: [string, string, string, string] }> = {
  classic_editorial: {
    swatches: {
      ivory: '#161210',
      cream: '#211B18',
      dustyRose: '#4D3534',
      champagne: '#C8A87A',
      sage: '#2F4034',
      espresso: '#F3ECE4',
      warmGrey: '#B3A59C',
    },
    chartColors: ['#F3ECE4', '#C8A87A', '#E5C7C1', '#8FB096'],
  },
  royal_emerald: {
    swatches: {
      ivory: '#0F1814',
      cream: '#17241E',
      dustyRose: '#2A4235',
      champagne: '#C5A059',
      sage: '#2B4A38',
      espresso: '#EAF2EC',
      warmGrey: '#9FB3A6',
    },
    chartColors: ['#C5A059', '#7CC49E', '#EAF2EC', '#5E9E7D'],
  },
  rosewood_burgundy: {
    swatches: {
      ivory: '#191013',
      cream: '#24181D',
      dustyRose: '#4F2833',
      champagne: '#C98A8E',
      sage: '#2F3D34',
      espresso: '#F7ECEF',
      warmGrey: '#BC9FA8',
    },
    chartColors: ['#E8BFC7', '#C98A8E', '#F7ECEF', '#9E6B77'],
  },
  midnight_navy: {
    swatches: {
      ivory: '#0E1520',
      cream: '#16202E',
      dustyRose: '#273A52',
      champagne: '#C9A24D',
      sage: '#264042',
      espresso: '#EDF2F7',
      warmGrey: '#9BAAC0',
    },
    chartColors: ['#C9A24D', '#7DA4CE', '#EDF2F7', '#5E81AC'],
  },
  terracotta_olive: {
    swatches: {
      ivory: '#18120F',
      cream: '#241B17',
      dustyRose: '#4E3127',
      champagne: '#C47E5A',
      sage: '#313B2B',
      espresso: '#F6ECE4',
      warmGrey: '#B59E94',
    },
    chartColors: ['#E6B8A2', '#C47E5A', '#F6ECE4', '#8DA07B'],
  },
  lavender_plum: {
    swatches: {
      ivory: '#15101B',
      cream: '#201829',
      dustyRose: '#3E2B52',
      champagne: '#B296C9',
      sage: '#2B3D38',
      espresso: '#F2ECF7',
      warmGrey: '#AEA0BC',
    },
    chartColors: ['#D9C7E8', '#B296C9', '#F2ECF7', '#896BA3'],
  },
};

export function getThemeById(
  themeId?: string,
  customSwatches?: ThemeSwatches,
  darkMode = false
): ColorTheme {
  if (themeId === 'custom' && customSwatches) {
    if (darkMode) {
      return {
        id: 'custom',
        name: 'Custom Palette (Dark)',
        description: 'Your personalized wedding color combination',
        swatches: {
          ivory: '#151312',
          cream: '#211D1B',
          dustyRose: '#423232',
          champagne: customSwatches.champagne,
          sage: '#2E3D33',
          espresso: '#F4EFEA',
          warmGrey: '#B2A8A0',
        },
        chartColors: [
          customSwatches.champagne,
          customSwatches.dustyRose,
          '#F4EFEA',
          customSwatches.sage,
        ],
      };
    }
    return {
      id: 'custom',
      name: 'Custom Palette',
      description: 'Your personalized wedding color combination',
      swatches: customSwatches,
      chartColors: [
        customSwatches.espresso,
        customSwatches.champagne,
        customSwatches.dustyRose,
        customSwatches.sage,
      ],
    };
  }
  const base = COLOR_THEMES.find((t) => t.id === themeId) ?? COLOR_THEMES[0];
  if (darkMode && base.id !== 'custom') {
    const dark = DARK_THEME_VARIANTS[base.id];
    return {
      ...base,
      swatches: dark.swatches,
      chartColors: dark.chartColors,
    };
  }
  return base;
}

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(clean)) return '71 59 54';
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r} ${g} ${b}`;
}

export function applyColorTheme(
  themeId?: ThemeId,
  customSwatches?: ThemeSwatches,
  darkMode = false
): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('dark', Boolean(darkMode));
  const theme = getThemeById(themeId, customSwatches, darkMode);
  const root = document.documentElement.style;
  const s = theme.swatches;

  root.setProperty('--rgb-ivory', hexToRgbTriplet(s.ivory));
  root.setProperty('--rgb-cream', hexToRgbTriplet(s.cream));
  root.setProperty('--rgb-dusty-rose', hexToRgbTriplet(s.dustyRose));
  root.setProperty('--rgb-champagne', hexToRgbTriplet(s.champagne));
  root.setProperty('--rgb-sage', hexToRgbTriplet(s.sage));
  root.setProperty('--rgb-espresso', hexToRgbTriplet(s.espresso));
  root.setProperty('--rgb-warm-grey', hexToRgbTriplet(s.warmGrey));

  root.setProperty('--color-ivory', s.ivory);
  root.setProperty('--color-cream', s.cream);
  root.setProperty('--color-dusty-rose', s.dustyRose);
  root.setProperty('--color-champagne', s.champagne);
  root.setProperty('--color-sage', s.sage);
  root.setProperty('--color-espresso', s.espresso);
  root.setProperty('--color-warm-grey', s.warmGrey);
}
