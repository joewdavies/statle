import { StatsModal } from '@joewdavies/minigame-kit';
import { UserStatsService } from '../../services/userStats';

export function UserStats() {
  return <StatsModal service={UserStatsService} />;
}
