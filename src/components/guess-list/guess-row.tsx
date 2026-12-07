import { Box, Text, useMantineColorScheme } from '@mantine/core';
import { Country, getCountryName } from '../../data/countries/countries';
import { getCompassDirection, directionMap, getGuessFeedback, formatDistanceKm } from '../../services/geo';
import { dataset } from '../../data/stats/dataset';
import { BASE_CELL_STYLE, GUESS_GRID } from './grid';
import { useLanguage } from '../../hooks/useLanguage';

type Props = {
  guessCountry: Country;
  country: Country;
};

export function GuessRow({ guessCountry, country }: Props) {
  const { colorScheme } = useMantineColorScheme();
  const { t, language } = useLanguage();

  const isCorrect = guessCountry.code === country.code;
  const { distanceKm, proximity } = getGuessFeedback(guessCountry, country, dataset);

  const direction = getCompassDirection(
    { latitude: guessCountry.latitude, longitude: guessCountry.longitude },
    { latitude: country.latitude, longitude: country.longitude }
  );

  const border =
    colorScheme === 'dark'
      ? 'var(--mantine-color-dark-4)'
      : 'var(--mantine-color-gray-2)';

  const cellStyle = {
    ...BASE_CELL_STYLE,
    border: `1px solid ${border}`,
    background: 'transparent',
    fontWeight: 600,
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  };

  return (
    <Box
      w="100%"
      className={isCorrect ? 'guess-row correct-row' : 'guess-row'}
      style={{
        display: 'grid',
        gridTemplateColumns: GUESS_GRID,
        columnGap: 0,
        boxSizing: 'border-box',
        minWidth: 0,
      }}
    >
      {/* Country */}
      <Box style={cellStyle} className={isCorrect ? 'guess-cell correct-cell' : 'guess-cell'}>
        <Text size="sm" truncate>{getCountryName(guessCountry, language)}</Text>
      </Box>

      {/* Distance */}
      <Box style={cellStyle} className={isCorrect ? 'guess-cell correct-cell' : 'guess-cell'}>
        <Text size="sm">{formatDistanceKm(distanceKm, language)}km</Text>
      </Box>

      {/* Direction */}
      <Box style={cellStyle} className={isCorrect ? 'guess-cell correct-cell' : 'guess-cell'}>
        <Text size="sm">{isCorrect ? '🎉' : (directionMap[direction] ? t(directionMap[direction]) : '🧭')}</Text>
      </Box>

      {/* Proximity */}
      <Box style={cellStyle} className={isCorrect ? 'guess-cell correct-cell' : 'guess-cell'}>
        <Text size="sm">{Math.round(proximity)}%</Text>
      </Box>
    </Box>
  );
}