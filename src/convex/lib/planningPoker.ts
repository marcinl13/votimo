import { v } from 'convex/values';
import { VOTING_SCALE_TYPE, type VotingScaleType } from '../constants/votingScale';

export const votingScaleTypeValidator = v.union(
  v.literal(VOTING_SCALE_TYPE.STORY_POINTS),
  v.literal(VOTING_SCALE_TYPE.FIBONACCI),
  v.literal(VOTING_SCALE_TYPE.T_SHIRT),
  v.literal(VOTING_SCALE_TYPE.POWERS_OF_2),
  v.literal(VOTING_SCALE_TYPE.PRIORITY),
  v.literal(VOTING_SCALE_TYPE.EFFORT),
  v.literal(VOTING_SCALE_TYPE.LINEAR),
  v.literal(VOTING_SCALE_TYPE.CUSTOM)
);

const cardValidator = v.object({
  label: v.string(),
  value: v.optional(v.number())
});

export const votingScaleInputValidator = v.object({
  type: votingScaleTypeValidator,
  cards: v.optional(v.array(cardValidator))
});

export const votingScaleValidator = v.object({
  type: votingScaleTypeValidator,
  cards: v.array(cardValidator)
});

export type VotingScaleInput = {
  type: VotingScaleType;
  cards?: { label: string; value?: number }[];
};

export type VotingScale = {
  type: VotingScaleInput['type'];
  cards: { label: string; value?: number }[];
};

export const builtInValues = {
  [VOTING_SCALE_TYPE.STORY_POINTS]: [1, 2, 3, 5, 8, 13],
  [VOTING_SCALE_TYPE.FIBONACCI]: [0, 1, 2, 3, 5, 8, 13, 21, 34, 55],
  [VOTING_SCALE_TYPE.T_SHIRT]: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
  [VOTING_SCALE_TYPE.POWERS_OF_2]: [1, 2, 4, 8, 16, 32],
  [VOTING_SCALE_TYPE.PRIORITY]: ['P0', 'P1', 'P2', 'P3', 'P4'],
  [VOTING_SCALE_TYPE.EFFORT]: ['Trivial', 'Easy', 'Moderate', 'Hard', 'Very hard'],
  [VOTING_SCALE_TYPE.LINEAR]: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
} as const;

export function resolveVotingScale(input: VotingScaleInput): VotingScale {
  if (input.type !== VOTING_SCALE_TYPE.CUSTOM) {
    if (input.cards !== undefined) {
      throw new Error('Built-in voting scales do not accept custom cards.');
    }

    const values = builtInValues[input.type];
    return {
      type: input.type,
      cards: values.map((value) =>
        typeof value === 'number' ? { label: String(value), value } : { label: value }
      )
    };
  }

  if (!input.cards || input.cards.length < 2) {
    throw new Error('Custom voting scales need at least two cards.');
  }

  const cards = input.cards.map(({ label, value }) => {
    const normalizedLabel = label.trim();
    if (!normalizedLabel) {
      throw new Error('Custom card labels cannot be empty.');
    }
    if (value !== undefined && !Number.isFinite(value)) {
      throw new Error('Custom card values must be finite numbers.');
    }
    return value === undefined ? { label: normalizedLabel } : { label: normalizedLabel, value };
  });

  if (new Set(cards.map(({ label }) => label.toLocaleLowerCase())).size !== cards.length) {
    throw new Error('Custom card labels must be unique.');
  }

  return { type: VOTING_SCALE_TYPE.CUSTOM, cards };
}
