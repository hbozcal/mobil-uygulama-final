export const colors = {
  canvas: '#F3F6F2',
  ink: '#1A2E1F',
  muted: '#5A6B5E',
  mutedSoft: '#8A9A8C',
  line: '#D5DED6',
  white: '#FFFFFF',
  need: '#C45C26',
  needBg: '#F8E8DE',
  offer: '#2F6B4F',
  offerBg: '#E2F0E8',
  soft: '#E8EEE9',
  danger: '#B42318',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24 };
export const radii = { sm: 8, md: 12, lg: 16 };
export const touch = { min: 48 };
export const motion = { short: 120, medium: 220 };
export const elevation = {
  card: {
    shadowColor: '#1A2E1F',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
};

export const typography = {
  display: { fontFamily: 'Inter_700Bold', fontSize: 28, color: colors.ink },
  headline: { fontFamily: 'Inter_600SemiBold', fontSize: 18, color: colors.ink },
  body: { fontFamily: 'Inter_400Regular', fontSize: 15, color: colors.ink },
  bodyStrong: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: colors.ink },
  caption: { fontFamily: 'Inter_400Regular', fontSize: 13, color: colors.muted },
  label: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: colors.muted },
};
