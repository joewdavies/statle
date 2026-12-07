import { createHistoryService } from '@joewdavies/minigame-kit';

export {
  InvalidStatsBackupError,
  type GameResult,
} from '@joewdavies/minigame-kit';

// Stored under "statleHistory.v1".
export const UserStatsService = createHistoryService('statle', 'Statle');
