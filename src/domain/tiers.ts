export const TIERS = ['siempre', 'ayer', 'retro', 'vintage', 'reliquia'] as const;

export type Tier = (typeof TIERS)[number];

interface TierInfo {
  label: string;
  points: number;
  emoji: string;
}

export const TIER_INFO: Record<Tier, TierInfo> = {
  siempre: { label: 'Lo de siempre', points: 1, emoji: '⬜' },
  ayer: { label: 'De ayer', points: 2, emoji: '🟩' },
  retro: { label: 'Retro', points: 3, emoji: '🟦' },
  vintage: { label: 'Vintage', points: 5, emoji: '🟪' },
  reliquia: { label: 'Reliquia', points: 10, emoji: '🟨' },
};

export function tierPoints(tier: Tier): number {
  return TIER_INFO[tier].points;
}
