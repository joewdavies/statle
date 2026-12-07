import { Flex, Group, Text } from '@mantine/core';
import { GuessList as KitGuessList } from '@joewdavies/minigame-kit';
import { convertDistance, getDistance } from 'geolib';
import { GameStatus } from '../../constants';
import {
  countriesMap,
  Country,
  getCountryName,
} from '../../data/countries/countries';
import { useChristmas } from '../../hooks/useChristmas';
import { useLanguage } from '../../hooks/useLanguage';
import { LandBorders } from '../stats-list/land-borders';
import { buildClues, getClueIcons } from '../stats-list/stat-clues';
import { toGuessView } from './guess-view';

type GuessListProps = {
  guesses: string[];
  countries: Country[];
  guessCount: number;
  country: Country;
  gameStatus: GameStatus;
  endRevealDone?: boolean;
  onFinalRevealDone?: () => void;
  statsByCode?: Record<string, any>;
};

/** How close the guess is as the crow flies, for the reveal blocks. */
function revealProximity(guess: Country, target: Country) {
  const km = convertDistance(getDistance(guess, target), 'km');
  return km === 0 ? 100 : Math.max(0, Math.min(99, 100 - (km / 20000) * 100));
}

export function GuessList({
  guesses,
  countries,
  guessCount,
  country,
  gameStatus,
  endRevealDone,
  onFinalRevealDone,
  statsByCode,
}: GuessListProps) {
  const { t, language } = useLanguage();
  const { christmas } = useChristmas();
  const clueIcons = getClueIcons(christmas);
  const found = guesses.map((name) =>
    countries.find((c) => c.name === name),
  );

  // Opening a row shows the guessed country's statistics.
  const details = (index: number) => {
    const guessed = found[index];
    const revealAll = gameStatus !== GameStatus.Playing && endRevealDone;
    const revealCount = revealAll ? 999 : Math.min(1 + guessCount, 999);
    const stats = guessed && statsByCode ? statsByCode[guessed.code] : null;
    const clues = buildClues(stats, t, language).slice(0, revealCount);

    return (
      <>
        {clues.length === 0 && (
          <Text size="sm" c="dimmed">
            {t('No stats available (yet).')}
          </Text>
        )}
        <Flex direction="column" gap={4}>
          {clues.map((s, i) => (
            <Group key={i} gap="xs" wrap="nowrap">
              {clueIcons[s.key]}
              <Text
                size="sm"
                style={{
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                <Text span fw={600}>
                  {s.label}
                  {s.key !== 'landlocked' ? ':' : ''}{' '}
                </Text>
                <Text span>
                  {s.key === 'borders' ? borderList(s.value) : s.value}
                </Text>
              </Text>
            </Group>
          ))}
        </Flex>
      </>
    );
  };

  const borderList = (value: unknown) => {
    const codes = value as string[] | undefined;
    if (!codes || codes.length === 0) return '';
    const names = codes.map((code) => {
      const neighbour = countriesMap.get(code);
      return neighbour ? getCountryName(neighbour, language) : code;
    });
    const joined = names.join(', ');
    return joined.length <= 28 ? joined : <LandBorders borders={codes} />;
  };

  return (
    <KitGuessList
      slots={found.map((guessed) =>
        guessed
          ? {
              ...toGuessView(guessed, country, language),
              revealProximity: revealProximity(guessed, country),
            }
          : null,
      )}
      guessCount={guessCount}
      gameStatus={gameStatus}
      endRevealDone={endRevealDone}
      onFinalRevealDone={onFinalRevealDone}
      renderDetails={details}
    />
  );
}

export default GuessList;
