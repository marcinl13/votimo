import { expect, test } from 'vitest';
import { getPollOptionPercentage } from './poll-utils.js';

test('poll options show zero percent when no votes have been cast', () => {
  expect(getPollOptionPercentage([0, 0], 0)).toBe(0);
  expect(getPollOptionPercentage([0, 0], 1)).toBe(0);
});

test('poll option percentages are rounded shares of the total votes', () => {
  expect(getPollOptionPercentage([1, 2], 0)).toBe(33);
  expect(getPollOptionPercentage([1, 2], 1)).toBe(67);
});
