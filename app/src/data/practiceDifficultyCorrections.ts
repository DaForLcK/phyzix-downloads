import type { TaskDifficulty } from './practiceTaskBank';

// Source row IDs checked against the complete task or its reconstructed condition.
const corrections: Partial<Record<TaskDifficulty, number[]>> = {
  olympiad: [1228, 2675],
  // Definitions, standard formulas and direct substitutions.
  easy: [7186, 7196, 7182, 7184, 6234, 6319, 1145, 1157, 1162, 1172, 1173, 1186, 1199, 1209, 1214, 1217, 1221, 2654, 2655, 2656, 2659, 2662, 2666, 2667, 2743, 2746, 2758, 6141, 6147, 6173, 6183, 3782, 3783, 3788, 5091, 6780, 8038, 8051, 314, 1095, 2672, 2678, 5343, 5760, 5904, 5996, 6072, 6146, 6535, 6762, 6789, 6852, 6916, 7135, 7152, 7153, 7164, 7234, 7307, 5519, 5384, 5397, 5425, 5478, 5494, 6045, 6251, 6260, 6304, 6305, 6331, 6332, 6405, 6407, 6709, 6710, 6722, 6747, 6798, 6985, 6986, 6994, 7019, 7036, 7108],
  // Routine combinations of laws, interpretation and vector projections.
  medium: [7552, 7548, 7659, 7316, 915, 36, 7451, 2573, 3469, 7203, 7306, 4647, 7185, 7194, 7559, 7756, 7758, 6395, 1147, 1154, 1155, 1156, 1158, 1171, 1189, 1190, 1195, 1201, 1210, 1222, 1223, 2684, 2686, 2741, 2744, 2745, 2764, 2769, 2770, 6148, 6150, 6180, 6182, 6184, 6200, 3787, 3799, 3804, 3805, 3821, 5045, 5048, 5052, 6792, 8037, 8039, 8048, 796, 518, 1094, 178, 179, 1739, 2017, 1866, 7138, 5105, 2948],
  // Multi-step models or extended calculations with a standard method.
  hard: [7551, 7945, 4222, 4609, 7902, 4989, 7609, 1188, 1191, 1193, 1194, 1202, 2685, 2754, 2755, 2756, 3813, 3819, 3823, 3826, 3828, 5044, 5046, 5061, 8033, 227, 228, 721, 1096, 177, 1407, 1923, 1971, 2041, 2809, 7824, 2673, 2674, 3411, 3515, 1647, 1884, 3750, 3000],
};

export const practiceDifficultyCorrections = new Map<number, TaskDifficulty>(
  Object.entries(corrections).flatMap(([difficulty, rows]) =>
    rows.map(row => [row, difficulty as TaskDifficulty] as const),
  ),
);
