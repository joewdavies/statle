import type { GuessView, Language } from '@joewdavies/minigame-kit';
import { Country, getCountryName } from '../../data/countries/countries';
import { dataset } from '../../data/stats/dataset';
import { getCompassDirection, getGuessFeedback } from '../../services/geo';

/** Statle's rules for what a guess shows (bordering countries are 1km away). */
export function toGuessView(
  guess: Country,
  target: Country,
  language: Language,
): GuessView {
  const { distanceKm, proximity } = getGuessFeedback(guess, target, dataset);
  return {
    name: getCountryName(guess, language),
    distanceKm,
    proximity,
    direction: getCompassDirection(guess, target),
    correct: guess.code === target.code,
  };
}
