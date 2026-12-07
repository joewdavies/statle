import { convertDistance, getDistance } from 'geolib';

export {
  directionMap,
  formatDistanceKm,
  getCompassDirection,
  getRhumbBearing,
  type CountryLocation,
  type DirectionKey,
} from '@joewdavies/minigame-kit';
import type { CountryLocation } from '@joewdavies/minigame-kit';

export type BorderDataset = object;

export function sharesLandBorder(
  guessCode: string,
  targetCode: string,
  stats: BorderDataset
) {
  const getBorders = (code: string): string[] => {
    const country = Reflect.get(stats, code);
    if (typeof country !== 'object' || country === null) return [];

    const borders: unknown = Reflect.get(country, 'borders');
    return Array.isArray(borders)
      ? borders.filter((border): border is string => typeof border === 'string')
      : [];
  };
  const guessBorders = getBorders(guessCode);
  const targetBorders = getBorders(targetCode);

  // check both ways
  return guessBorders.includes(targetCode) || targetBorders.includes(guessCode);
}

export function getGuessFeedback(
  guess: CountryLocation,
  target: CountryLocation,
  stats: BorderDataset
) {
  const isCorrect = guess.code === target.code;
  const isBordering = sharesLandBorder(guess.code, target.code, stats);
  const distanceKm = isCorrect
    ? 0
    : isBordering
      ? 1
      : Math.round(
          convertDistance(
            getDistance(
              { latitude: guess.latitude, longitude: guess.longitude },
              { latitude: target.latitude, longitude: target.longitude }
            ),
            'km'
          )
        );
  const proximity = isCorrect
    ? 100
    : Math.max(0, Math.min(99, 100 - (distanceKm / 20000) * 100));

  return { distanceKm, proximity };
}
