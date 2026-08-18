export type ThemeId = 'emerald' | 'indigo' | 'amber' | 'rose' | 'slate' | 'neutral';

export interface ThemeDefinition {
  id: ThemeId;
  label: string;
  dotColor: string; // Preview dot color
  light: {
    primary: string;
    hover: string;
    bgSubtle: string;
    border: string;
    text: string;
    ring: string;
    contrast: string;
    gradient: string;
  };
  dark: {
    primary: string;
    hover: string;
    bgSubtle: string;
    border: string;
    text: string;
    ring: string;
    contrast: string;
    gradient: string;
  };
}

export const THEME_PRESETS: Record<ThemeId, ThemeDefinition> = {
  emerald: {
    id: 'emerald',
    label: 'Emerald Mint',
    dotColor: '#059669',
    light: {
      primary: '#059669',
      hover: '#047857',
      bgSubtle: 'rgba(5, 150, 105, 0.10)',
      border: 'rgba(5, 150, 105, 0.25)',
      text: '#059669',
      ring: 'rgba(5, 150, 105, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #059669 0%, #10b981 100%)',
    },
    dark: {
      primary: '#10b981',
      hover: '#059669',
      bgSubtle: 'rgba(16, 185, 129, 0.15)',
      border: 'rgba(16, 185, 129, 0.35)',
      text: '#34d399',
      ring: 'rgba(16, 185, 129, 0.40)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)',
    },
  },
  indigo: {
    id: 'indigo',
    label: 'Cosmic Indigo',
    dotColor: '#4f46e5',
    light: {
      primary: '#4f46e5',
      hover: '#4338ca',
      bgSubtle: 'rgba(79, 70, 229, 0.10)',
      border: 'rgba(79, 70, 229, 0.25)',
      text: '#4f46e5',
      ring: 'rgba(79, 70, 229, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
    },
    dark: {
      primary: '#6366f1',
      hover: '#4f46e5',
      bgSubtle: 'rgba(99, 102, 241, 0.15)',
      border: 'rgba(99, 102, 241, 0.35)',
      text: '#818cf8',
      ring: 'rgba(99, 102, 241, 0.40)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #6366f1 0%, #818cf8 100%)',
    },
  },
  amber: {
    id: 'amber',
    label: 'Sunset Amber',
    dotColor: '#d97706',
    light: {
      primary: '#d97706',
      hover: '#b45309',
      bgSubtle: 'rgba(217, 119, 6, 0.10)',
      border: 'rgba(217, 119, 6, 0.25)',
      text: '#d97706',
      ring: 'rgba(217, 119, 6, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
    },
    dark: {
      primary: '#f59e0b',
      hover: '#d97706',
      bgSubtle: 'rgba(245, 158, 11, 0.15)',
      border: 'rgba(245, 158, 11, 0.35)',
      text: '#fbbf24',
      ring: 'rgba(245, 158, 11, 0.40)',
      contrast: '#000000',
      gradient: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)',
    },
  },
  rose: {
    id: 'rose',
    label: 'Crimson Rose',
    dotColor: '#e11d48',
    light: {
      primary: '#e11d48',
      hover: '#be123c',
      bgSubtle: 'rgba(225, 29, 72, 0.10)',
      border: 'rgba(225, 29, 72, 0.25)',
      text: '#e11d48',
      ring: 'rgba(225, 29, 72, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #e11d48 0%, #f43f5e 100%)',
    },
    dark: {
      primary: '#f43f5e',
      hover: '#e11d48',
      bgSubtle: 'rgba(244, 63, 94, 0.15)',
      border: 'rgba(244, 63, 94, 0.35)',
      text: '#fb7185',
      ring: 'rgba(244, 63, 94, 0.40)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #f43f5e 0%, #fb7185 100%)',
    },
  },
  slate: {
    id: 'slate',
    label: 'Technical Slate',
    dotColor: '#334155',
    light: {
      primary: '#334155',
      hover: '#1e293b',
      bgSubtle: 'rgba(51, 65, 85, 0.10)',
      border: 'rgba(51, 65, 85, 0.25)',
      text: '#334155',
      ring: 'rgba(51, 65, 85, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #334155 0%, #64748b 100%)',
    },
    dark: {
      primary: '#94a3b8',
      hover: '#64748b',
      bgSubtle: 'rgba(148, 163, 184, 0.15)',
      border: 'rgba(148, 163, 184, 0.35)',
      text: '#cbd5e1',
      ring: 'rgba(148, 163, 184, 0.40)',
      contrast: '#09090b',
      gradient: 'linear-gradient(135deg, #64748b 0%, #94a3b8 100%)',
    },
  },
  neutral: {
    id: 'neutral',
    label: 'Monochrome',
    dotColor: '#18181b',
    light: {
      primary: '#18181b',
      hover: '#09090b',
      bgSubtle: 'rgba(24, 24, 27, 0.08)',
      border: 'rgba(24, 24, 27, 0.20)',
      text: '#18181b',
      ring: 'rgba(24, 24, 27, 0.35)',
      contrast: '#ffffff',
      gradient: 'linear-gradient(135deg, #18181b 0%, #3f3f46 100%)',
    },
    dark: {
      primary: '#f4f4f5',
      hover: '#ffffff',
      bgSubtle: 'rgba(244, 244, 245, 0.12)',
      border: 'rgba(244, 244, 245, 0.30)',
      text: '#fafafa',
      ring: 'rgba(244, 244, 245, 0.40)',
      contrast: '#09090b',
      gradient: 'linear-gradient(135deg, #e4e4e7 0%, #ffffff 100%)',
    },
  },
};

export const THEME_LIST = [
  THEME_PRESETS.emerald,
  THEME_PRESETS.indigo,
  THEME_PRESETS.amber,
  THEME_PRESETS.rose,
  THEME_PRESETS.slate,
  THEME_PRESETS.neutral,
];

/**
 * Dynamically applies the chosen accent color palette to the CSS root variables.
 */
export function applyTheme(themeId: ThemeId, isDark: boolean) {
  if (typeof document === 'undefined') return;
  const preset = THEME_PRESETS[themeId] || THEME_PRESETS.emerald;
  const colors = isDark ? preset.dark : preset.light;

  const root = document.documentElement;
  root.style.setProperty('--accent-primary', colors.primary);
  root.style.setProperty('--accent-hover', colors.hover);
  root.style.setProperty('--accent-bg-subtle', colors.bgSubtle);
  root.style.setProperty('--accent-border', colors.border);
  root.style.setProperty('--accent-text', colors.text);
  root.style.setProperty('--accent-ring', colors.ring);
  root.style.setProperty('--accent-contrast', colors.contrast);
  root.style.setProperty('--accent-gradient', colors.gradient);
  root.setAttribute('data-theme', themeId);
}
