export type LingyuanAction =
  | 'neutral'
  | 'happy'
  | 'angry'
  | 'tsundere'
  | 'sleepy'
  | 'shy'
  | 'sad'
  | 'surprised'
  | 'thinking'
  | 'sleep';

export const LINGYUAN_ACTIONS: readonly LingyuanAction[] = [
  'neutral',
  'happy',
  'angry',
  'tsundere',
  'sleepy',
  'shy',
  'sad',
  'surprised',
  'thinking',
  'sleep',
];

export function normalizeLingyuanAction(raw: unknown): LingyuanAction {
  const cleaned = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return (LINGYUAN_ACTIONS as readonly string[]).includes(cleaned)
    ? (cleaned as LingyuanAction)
    : 'neutral';
}

export interface EmotionPresentation {
  zhLabel: string;
  accentColor: string;
  ahogePath: string;
}

const AHOGE_CURVE_DEFAULT = 'M2 14 C5 8, 9 3, 13.5 2.5 C16.5 2.2, 17 5.5, 14.5 7';
const AHOGE_CURVE_PERK = 'M2 15 C4 7, 7.5 1.5, 13.5 1.8 C17 2, 18 5.2, 14.8 7.5';
const AHOGE_CURVE_DROOP = 'M2 13 C6 11, 10.5 10.5, 15.5 13 C17.2 13.8, 17.5 15.2, 15 15.5';
const AHOGE_CURVE_STRAIGHT = 'M8 15.5 C8 10.5, 8.2 5.5, 8.8 1.5';

const PRESENTATION_BY_ACTION: Record<LingyuanAction, EmotionPresentation> = {
  neutral: {
    zhLabel: '',
    accentColor: 'var(--accent-blue)',
    ahogePath: AHOGE_CURVE_DEFAULT,
  },
  happy: {
    zhLabel: '愉悦',
    accentColor: 'var(--accent-blue)',
    ahogePath: AHOGE_CURVE_PERK,
  },
  shy: {
    zhLabel: '害羞',
    accentColor: 'var(--accent-blush)',
    ahogePath: AHOGE_CURVE_DROOP,
  },
  thinking: {
    zhLabel: '认真',
    accentColor: 'var(--accent-blue)',
    ahogePath: AHOGE_CURVE_STRAIGHT,
  },
  surprised: {
    zhLabel: '惊讶',
    accentColor: 'var(--accent-violet)',
    ahogePath: AHOGE_CURVE_PERK,
  },
  sleepy: {
    zhLabel: '微困',
    accentColor: 'var(--line-strong)',
    ahogePath: AHOGE_CURVE_DROOP,
  },
  sleep: {
    zhLabel: '安眠',
    accentColor: 'var(--line-strong)',
    ahogePath: AHOGE_CURVE_DROOP,
  },
  sad: {
    zhLabel: '低落',
    accentColor: 'var(--ink-muted)',
    ahogePath: AHOGE_CURVE_DROOP,
  },
  angry: {
    zhLabel: '鼓气',
    accentColor: 'var(--accent-blush)',
    ahogePath: AHOGE_CURVE_STRAIGHT,
  },
  tsundere: {
    zhLabel: '别扭',
    accentColor: 'var(--accent-blush)',
    ahogePath: AHOGE_CURVE_PERK,
  },
};

export function getEmotionPresentation(action: LingyuanAction | string | undefined): EmotionPresentation {
  return PRESENTATION_BY_ACTION[normalizeLingyuanAction(action)];
}
