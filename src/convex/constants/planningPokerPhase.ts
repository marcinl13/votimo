export const PLANNING_POKER_PHASE = {
  ACTIVE: 'active',
  REVEALED: 'revealed'
} as const;

export type PlanningPokerPhase = (typeof PLANNING_POKER_PHASE)[keyof typeof PLANNING_POKER_PHASE];
