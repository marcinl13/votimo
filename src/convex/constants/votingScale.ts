export const VOTING_SCALE_TYPE = {
  STORY_POINTS: 'storyPoints',
  FIBONACCI: 'fibonacci',
  T_SHIRT: 'tShirt',
  CUSTOM: 'custom'
} as const;

export type VotingScaleType = (typeof VOTING_SCALE_TYPE)[keyof typeof VOTING_SCALE_TYPE];
