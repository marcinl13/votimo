export const VOTING_SCALE_TYPE = {
  STORY_POINTS: 'storyPoints',
  FIBONACCI: 'fibonacci',
  T_SHIRT: 'tShirt',
  POWERS_OF_2: 'powersOf2',
  PRIORITY: 'priority',
  EFFORT: 'effort',
  LINEAR: 'linear',
  CUSTOM: 'custom'
} as const;

export type VotingScaleType = (typeof VOTING_SCALE_TYPE)[keyof typeof VOTING_SCALE_TYPE];
