export const lightColors = {
  primary: '#6C63FF',
  primaryLight: '#A29BFE',
  primaryDark: '#4A44D6',
  secondary: '#00D2FF',
  accent: '#FF6B6B',
  success: '#00E676',
  warning: '#FFD740',
  background: '#F5F6FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: '#1A1A2E',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  border: '#E5E7EB',
  income: '#00E676',
  expense: '#FF6B6B',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.5)',
  tabBar: '#FFFFFF',
  headerBg: '#FFFFFF',
};

export const darkColors = {
  primary: '#7C73FF',
  primaryLight: '#9D97F5',
  primaryDark: '#5A54E6',
  secondary: '#00D2FF',
  accent: '#FF6B6B',
  success: '#00E676',
  warning: '#FFD740',
  background: '#0D0D1A',
  surface: '#1A1A2E',
  card: '#1A1A2E',
  text: '#E5E7EB',
  textSecondary: '#9CA3AF',
  textLight: '#6B7280',
  border: '#2D2D44',
  income: '#00E676',
  expense: '#FF6B6B',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(0,0,0,0.7)',
  tabBar: '#12122A',
  headerBg: '#1A1A2E',
};

export type ThemeColors = typeof lightColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const createShadow = (colors: ThemeColors) => ({
  sm: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
});

export const Typography = {
  h1: { fontSize: 32, fontWeight: '700' as const, lineHeight: 40 },
  h2: { fontSize: 24, fontWeight: '700' as const, lineHeight: 32 },
  h3: { fontSize: 20, fontWeight: '600' as const, lineHeight: 28 },
  body: { fontSize: 16, fontWeight: '400' as const, lineHeight: 24 },
  bodyBold: { fontSize: 16, fontWeight: '600' as const, lineHeight: 24 },
  caption: { fontSize: 14, fontWeight: '400' as const, lineHeight: 20 },
  small: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
};
