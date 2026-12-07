import { convertDistance, getDistance } from 'geolib';

export const directionMap = {
  N: '⬆️',
  NE: '↗️',
  E: '➡️',
  SE: '↘️',
  S: '⬇️',
  SW: '↙️',
  W: '⬅️',
  NW: '↖️',
  NNE: '⬆️', // North-North-East
  ENE: '➡️', // East-North-East
  ESE: '↘️', // East-South-East
  SSE: '⬇️', // South-South-East
  SSW: '⬇️', // South-South-West
  WSW: '⬅️', // West-South-West
  WNW: '⬅️', // West-North-West
  NNW: '⬆️', // North-North-West
};

// Infer the exact string-literal union of the keys ("N" | "NE" | "E" | ...):
export type DirectionKey = keyof typeof directionMap;

// Coordinate type
type Coord = { latitude: number; longitude: number };
export type CountryLocation = Coord & { code: string };
export type BorderDataset = object;

const toRad = (d: number) => (d * Math.PI) / 180;
const toDeg = (r: number) => ((r * 180) / Math.PI + 360) % 360;

/** Constant-heading (loxodrome) bearing A→B */
export function getRhumbBearing(a: Coord, b: Coord): number {
  const φ1 = toRad(a.latitude);
  const φ2 = toRad(b.latitude);
  let Δλ = toRad(b.longitude - a.longitude);
  const Δψ = Math.log(
    Math.tan(Math.PI / 4 + φ2 / 2) / Math.tan(Math.PI / 4 + φ1 / 2)
  );

  // handle crossing the anti-meridian
  if (Math.abs(Δλ) > Math.PI) {
    Δλ = Δλ - Math.sign(Δλ) * 2 * Math.PI;
  }

  const θ = Math.atan2(Δλ, Δψ); // note order: x=Δψ, y=Δλ
  return toDeg(θ);
}

// Use rhumb bearing for your compass bucket
export function getCompassDirection(
  a: Coord,
  b: Coord,
  points: 8 | 16 = 8
) {
  const bearing = getRhumbBearing(a, b); // 👈 swap to rhumb if you want “intuitive” direction

  const dirs8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  const dirs16 = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'] as const;

  return (points === 16
    ? dirs16[Math.round(bearing / 22.5) % 16]
    : dirs8[Math.round(bearing / 45) % 8]
  );
}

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

export function formatDistanceKm(distanceKm: number, language: string) {
  return distanceKm.toLocaleString(language).replace(/[\u00a0\u202f,]/gi, ' ');
}
