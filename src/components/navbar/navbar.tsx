import { Header } from '@joewdavies/minigame-kit';
import { About } from './about';
import { UserStats } from './user-stats';

export function Navbar() {
  return <Header help={<About />} stats={<UserStats />} />;
}
