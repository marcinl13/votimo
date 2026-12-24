export function getPollOptionPercentage(results: readonly number[], optionIndex: number) {
  const total = results.reduce((sum, votes) => sum + votes, 0);
  return total === 0 ? 0 : Math.round(((results[optionIndex] ?? 0) / total) * 100);
}
