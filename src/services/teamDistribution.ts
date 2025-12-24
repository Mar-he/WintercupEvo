/**
 * Distribute teams evenly across groups
 * Returns an array indicating how many teams each group should have
 */
export function calculateTeamDistribution(totalTeams: number, totalGroups: number): number[] {
  const baseTeamsPerGroup = Math.floor(totalTeams / totalGroups);
  const remainder = totalTeams % totalGroups;

  const distribution = new Array(totalGroups).fill(baseTeamsPerGroup);

  // Distribute remainder teams to first groups
  for (let i = 0; i < remainder; i++) {
    distribution[i]++;
  }

  return distribution;
}

/**
 * Get a random group index, weighted by how many teams each group still needs
 */
export function getRandomGroupIndex(
  distribution: number[],
  currentCounts: number[]
): number {
  // Create weighted pool based on remaining capacity
  const weights: number[] = distribution.map((target, i) =>
    Math.max(0, target - currentCounts[i])
  );

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);

  if (totalWeight === 0) {
    throw new Error('No groups available for assignment');
  }

  // Select random group based on weights
  let random = Math.random() * totalWeight;

  for (let i = 0; i < weights.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      return i;
    }
  }

  // Fallback (should never reach here)
  return weights.findIndex(w => w > 0);
}

/**
 * Shuffle an array using Fisher-Yates algorithm
 */
export function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}
