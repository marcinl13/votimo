import { v } from 'convex/values';

export const votingScaleTypeValidator = v.union(
  v.literal('storyPoints'),
  v.literal('fibonacci'),
  v.literal('tShirt'),
  v.literal('custom')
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
  type: 'storyPoints' | 'fibonacci' | 'tShirt' | 'custom';
  cards?: { label: string; value?: number }[];
};

export type VotingScale = {
  type: VotingScaleInput['type'];
  cards: { label: string; value?: number }[];
};

const builtInValues = {
  storyPoints: [1, 2, 3, 5, 8, 13],
  fibonacci: [0, 1, 2, 3, 5, 8, 13, 21, 34, 55],
  tShirt: ['XS', 'S', 'M', 'L', 'XL', 'XXL']
} as const;

export function resolveVotingScale(input: VotingScaleInput): VotingScale {
  if (input.type !== 'custom') {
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

  return { type: 'custom', cards };
}
