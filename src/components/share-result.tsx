import { ResultShare, type GameResult } from '@joewdavies/minigame-kit';
import { getDistance } from 'geolib';
import { countries, Country } from '../data/countries/countries';
import { getCompassDirection } from '../services/geo';
import { UserStatsService } from '../services/userStats';

// Prebuild a quick lookup by ISO code
const countriesByCode: Record<string, Country> = Object.fromEntries(
  countries.map((c) => [c.code.toUpperCase(), c]),
);

function resolveCountry(token?: string) {
  if (!token) return null;
  const name = token.toLowerCase();
  return (
    countriesByCode[token.toUpperCase()] ||
    countries.find((c) => c.name.toLowerCase() === name) ||
    null
  );
}

/** How near a stored guess was, as the crow flies. */
function measure(token: string, last: GameResult) {
  const target =
    resolveCountry(last.countryCode) || resolveCountry(last.countryName);
  const guess = resolveCountry(token);
  if (!target || !guess) return null;
  const km = getDistance(guess, target) / 1000;
  return {
    proximity: 100 - (km / 20000) * 100,
    direction: getCompassDirection(guess, target, 8),
  };
}

export function ShareResult() {
  return <ResultShare history={UserStatsService} measure={measure} />;
}

export default ShareResult;
