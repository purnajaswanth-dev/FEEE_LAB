import { EXPERIMENTS_PART_1 } from './experiments_part1.js';
import { EXPERIMENTS_PART_2 } from './experiments_part2.js';

export const EXPERIMENTS = [...EXPERIMENTS_PART_1, ...EXPERIMENTS_PART_2];

export function getExperimentById(id) {
  return EXPERIMENTS.find((e) => e.id === id) || EXPERIMENTS[0];
}
