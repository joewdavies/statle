/* eslint-disable react-refresh/only-export-components */
import { ChristmasProvider as KitChristmasProvider } from '@joewdavies/minigame-kit';
import { game } from '../game';

export { useChristmas } from '@joewdavies/minigame-kit';

export function ChristmasProvider({ children }: { children: React.ReactNode }) {
  return <KitChristmasProvider game={game.id}>{children}</KitChristmasProvider>;
}
