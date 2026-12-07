import { useUserStats as useKitUserStats } from '@joewdavies/minigame-kit';
import { UserStatsService } from '../services/userStats';

export function useUserStats(maxGuesses: number) {
  return useKitUserStats(UserStatsService, maxGuesses);
}
