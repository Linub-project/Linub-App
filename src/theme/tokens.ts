export const colors = {
  primary: '#0F766E',
  primaryPressed: '#00504A',
  primarySubtle: '#EBFFFC',
  secondary: '#0284C7',
  secondaryPressed: '#CCE5FF',
  secondarySubtle: '#E7F2FF',
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceMuted: '#F8FAFC',
  surfacePressed: '#E2E8F0',
  border: '#E2E8F0',
  controlBorder: '#8990A8',
  textPrimary: '#283044',
  textSecondary: '#3F465C',
  textMuted: '#565E74',
  textDisabled: '#565E74',
  textOnPrimary: '#FFFFFF',
  disabled: '#EAEDF7',
  selected: '#D5E9E7',
  focus: '#0F766E',
  success: '#17644E',
  successSubtle: '#E3F5ED',
  warning: '#92400E',
  warningSubtle: '#FEF3C7',
  danger: '#B42A47',
  dangerPressed: '#881D37',
  dangerSubtle: '#FFEBEB',
  info: '#004B73',
  infoSubtle: '#E7F2FF',
  terminal: '#0F172A',
  overlay: 'rgba(0, 0, 0, 0.3)',
} as const;

export const spacing = { xs: 4, sm: 6, md: 8, lg: 12, xl: 16, xxl: 20, section: 24, page: 32 } as const;
export const radius = { control: 6, card: 10, dialog: 12, round: 999 } as const;
export const border = { standard: 1, focus: 2 } as const;
export const icons = { inline: 16, action: 20, tab: 23, state: 24 } as const;
export const layout = { touch: 48, contentMax: 680, wideAt: 600, dialogMax: 420, headerMark: 36 } as const;
export const motion = { skeleton: 750, toast: 4200 } as const;
export const shadow = {
  elevated: { shadowColor: colors.terminal, shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
} as const;

export const tones = {
  neutral: { foreground: colors.textSecondary, background: colors.surfaceMuted },
  primary: { foreground: colors.primary, background: colors.primarySubtle },
  secondary: { foreground: colors.info, background: colors.secondarySubtle },
  success: { foreground: colors.success, background: colors.successSubtle },
  warning: { foreground: colors.warning, background: colors.warningSubtle },
  danger: { foreground: colors.danger, background: colors.dangerSubtle },
  info: { foreground: colors.info, background: colors.infoSubtle },
} as const;

export type Tone = keyof typeof tones;
