import { countries, Country } from "../data/countries/countries";
import { stats } from "../data/stats/stats";
import { seeded } from "@joewdavies/minigame-kit";
import { UserStatsService } from '../services/userStats';

function hasStats(code: string): code is keyof typeof stats {
  return Object.prototype.hasOwnProperty.call(stats, code);
}

export function getDailyCountry() {
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  const rand = seeded(key);
  const index = Math.floor(rand * countries.length);
  return countries[index];
}

export function getRandomCountry(): Country {
  const minClues = 2;

  // already-active country (avoid repeating immediately)
  const lastCountryCode = localStorage.getItem('country');

  // build a Set of previously played country codes from history
  const playedCodes = new Set(UserStatsService.getAll().map(g => g.countryCode));

  // primary pool: valid + not played + not the current one
  const validUnplayed = countries.filter((c) => {
    if (c.code === lastCountryCode) return false;
    if (playedCodes.has(c.code)) return false;
    if (!hasStats(c.code)) return false;

    const s = stats[c.code];
    const filled = Object.values(s).filter(v => v != null).length;
    return filled >= minClues;
  });

  // graceful fallbacks so the game never breaks
  let pool = validUnplayed;
  if (!pool.length) {
    // allow repeats, but still require stats and avoid current
    const anyValid = countries.filter(c => hasStats(c.code) && c.code !== lastCountryCode);
    pool = anyValid.length ? anyValid : countries;
  }

  const chosen = pool[Math.floor(Math.random() * pool.length)];
  localStorage.setItem('country', chosen.code); // keep your existing localStorage flow
  return chosen;
}