import { Flex, Text, useComputedColorScheme } from '@mantine/core';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '@mantine/hooks';
import './App.css';
import { CorrectCountry } from './components/correct-country';
import { StatClues } from './components/stats-list/stat-clues';
import { Navbar } from './components/navbar/navbar';
import { SelectCountry } from './components/select-country/select-country';
import { GameStatus, MAX_GUESSES } from './constants';
import { countries, getCountryName } from './data/countries/countries';
import { useUserStats } from './hooks/useUserStats';
import { useLanguage } from './hooks/useLanguage';
import { notifications } from '@mantine/notifications';

import {
  todayKeyLocal,
  finishedKeyFor,
  stateKeyFor,
  msUntilLocalReset,
} from './helpers/daily';
import Snowfall from 'react-snowfall';


// stats
import { stats } from './data/stats/stats';
import { GameResult, UserStatsService } from './services/userStats';

import { getDailyCountry } from "./helpers/getRandomCountry";
import GlobeJourney from './components/globe/globe-journey';
import GuessList from './components/guess-list/guess-list';
import ConfettiExplosion from 'react-confetti-explosion';
import { useChristmas } from './hooks/useChristmas';
// import { CheatDetector } from "./components/cheat-detector";

const todaysCountry = getDailyCountry();
const todayKey = todayKeyLocal();

// Storage keys for today
const TODAY_STATE_KEY = stateKeyFor(todayKey);
const TODAY_FINISHED_KEY = finishedKeyFor(todayKey);

//  one-time cleanup of *exact* duplicates (same content; keep latest finishedAt)
const sortByDateAscLocal = (a: GameResult, b: GameResult) =>
  a.date !== b.date ? a.date.localeCompare(b.date) : a.finishedAt - b.finishedAt;

(function dedupeStatleHistoryV1() {
  const KEY = 'statleHistory.v1';
  const raw = typeof window !== 'undefined' ? localStorage.getItem(KEY) : null;
  if (!raw) return;
  try {
    const file = JSON.parse(raw) as { v: 1; items: GameResult[] };
    if (file?.v !== 1 || !Array.isArray(file.items)) return;

    const keyOf = (g: GameResult) =>
      [g.date, g.countryCode, g.countryName, g.result, g.guessCount, ...g.guesses].join('§');

    const byKey: Record<string, GameResult> = {};
    for (const g of file.items) {
      const k = keyOf(g);
      const prev = byKey[k];
      if (!prev || g.finishedAt > prev.finishedAt) byKey[k] = g;
    }

    const deduped = Object.values(byKey).sort(sortByDateAscLocal);
    if (deduped.length !== file.items.length) {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, items: deduped }));
      console.info(
        `Statle: deduped exact duplicates (${file.items.length} → ${deduped.length})`
      );
    }
  } catch { }
})();

type PersistedRound = {
  // minimal per-day state
  guesses: string[];
  guessCount: number;
  gameStatus: GameStatus;
};

function App() {
  const { t, language } = useLanguage();
  const { christmas } = useChristmas();

  useEffect(() => {
    document.title = `Statle — ${t("Guess today's country!")}`;
  }, [t]);

  // ==== Load today's persisted state (if any) ====
  const persisted: PersistedRound | null = useMemo(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem(TODAY_STATE_KEY);
      return raw ? (JSON.parse(raw) as PersistedRound) : null;
    } catch {
      return null;
    }
  }, []);

  const finishedVal =
    typeof window !== 'undefined' ? localStorage.getItem(TODAY_FINISHED_KEY) : null;

  // ==== Country is always today's country in daily mode ====
  const [country] = useState(todaysCountry);

  // ==== Round state (initialized from persisted daily state or defaults) ====
  const [value, setValue] = useState<string>('');
  const [guesses, setGuesses] = useState<string[]>(
    persisted?.guesses ?? Array(MAX_GUESSES).fill('')
  );
  const [guessCount, setGuessCount] = useState<number>(persisted?.guessCount ?? 0);
  const [gameStatus, setGameStatus] = useState<GameStatus>(() => {
    if (finishedVal === 'won') return GameStatus.Won;
    if (finishedVal === 'lost') return GameStatus.Lost;
    return persisted?.gameStatus ?? GameStatus.Playing;
  });
  const [restoredFinished] = useState(() => gameStatus !== GameStatus.Playing);
  const [endRevealDone, setEndRevealDone] = useState(restoredFinished);
  const resultRef = useRef<HTMLElement>(null);
  const userInterruptedReveal = useRef(false);
  const resultScrollHandled = useRef(false);
  const reducedMotion = useReducedMotion();

  const journeyGuesses = useMemo(() => guesses.filter(Boolean).flatMap((guess) => {
    const found = countries.find((item) => item.name === guess);
    return found ? [{
      code: found.code,
      name: getCountryName(found, language),
      latitude: found.latitude,
      longitude: found.longitude,
    }] : [];
  }), [guesses, language]);
  const journeyCountry = useMemo(
    () => ({ ...country, name: getCountryName(country, language) }),
    [country, language]
  );

  useEffect(() => {
    if (restoredFinished || gameStatus === GameStatus.Playing || endRevealDone) return;
    const interrupt = () => { userInterruptedReveal.current = true; };
    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) interrupt();
    };
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchmove', interrupt, { passive: true });
    window.addEventListener('pointerdown', interrupt, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchmove', interrupt);
      window.removeEventListener('pointerdown', interrupt);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [gameStatus, endRevealDone, restoredFinished]);

  useEffect(() => {
    const result = resultRef.current;
    if (!endRevealDone || restoredFinished || userInterruptedReveal.current || resultScrollHandled.current || !result) return;
    resultScrollHandled.current = true;
    const top = result.getBoundingClientRect().top;
    const globe = result.querySelector('canvas')?.getBoundingClientRect();
    if (top < 0 || (top > 16 && (top > window.innerHeight * 0.3 || (globe && globe.bottom > window.innerHeight)))) {
      result.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }, [endRevealDone, restoredFinished, reducedMotion]);

  // ==== Persist today's round to per-day key ====
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload: PersistedRound = {
      guesses,
      guessCount,
      gameStatus,
    };
    localStorage.setItem(TODAY_STATE_KEY, JSON.stringify(payload));
  }, [guesses, guessCount, gameStatus]);

  // ==== When the game ends, mark today finished + upsert to history ====
  const { upsert: upsertUserStats } = useUserStats(MAX_GUESSES);

  useEffect(() => {
    if (gameStatus === GameStatus.Playing) return;

    if (typeof window !== 'undefined') {
      // Mark finished for today so user can't replay
      if (gameStatus === GameStatus.Won) {
        localStorage.setItem(TODAY_FINISHED_KEY, 'won');
      } else if (gameStatus === GameStatus.Lost) {
        localStorage.setItem(TODAY_FINISHED_KEY, 'lost');
      }
    }

    // Record today’s result in user stats/history
    const record = UserStatsService.buildRecord({
      countryCode: country.code,
      countryName: country.name,
      result: gameStatus === GameStatus.Won ? 'won' : 'lost',
      guesses: guesses.filter(Boolean).slice(0, guessCount),
    });
    upsertUserStats(record);
  }, [gameStatus, guessCount, guesses, country.code, country.name, upsertUserStats]);

  // ==== Refresh app at LOCAL midnight ====
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const ms = msUntilLocalReset();
    const id = window.setTimeout(() => {
      window.location.reload();
    }, ms + 1000); // small buffer

    return () => clearTimeout(id);
  }, []);

  // win/loss notifications
  useEffect(() => {
  if (gameStatus === GameStatus.Won && endRevealDone) {
    notifications.show({
      color: 'green',
      message: t('Nice job!'),
      position: 'top-center',
    });
  }
}, [gameStatus, endRevealDone, t]);
  // win/loss notifications
useEffect(() => {
  if (gameStatus === GameStatus.Lost && endRevealDone) {
    notifications.show({
      color: 'red',
      message: t('Game over, try again tomorrow!'),
      position: 'top-center',
    });
  }
}, [gameStatus, endRevealDone, t]);

  // statistical data (static for now)
  const statsByCode = stats;
  const colorScheme = useComputedColorScheme('light');

  return (
    <Flex align="center" direction="column" gap={10} className={christmas ? 'christmas-mode' : undefined}>
      {/* {gameStatus === GameStatus.Playing && (<CheatDetector threshold={1200} />)} */}

      <Navbar />
      <Text>{t("Guess today's country!")}</Text>
      <Text size="xs" c="dimmed">{t("New puzzle at local midnight")}</Text>
      {christmas && <Text size="sm" className="christmas-greeting">{t('Happy holidays!')}</Text>}


      {(gameStatus === GameStatus.Lost || gameStatus === GameStatus.Won) && endRevealDone && (
        <section ref={resultRef} style={{ width: '100%', scrollMarginTop: '1rem', position: 'relative' }} aria-label={t('Game result')}>
          <Text component="h2" fw={700} role="status">
            {gameStatus === GameStatus.Won ? t('You won!') : t('Game over')}
          </Text>
          {gameStatus === GameStatus.Won && !reducedMotion && (
            christmas
              ? <div className="christmas-celebration" aria-hidden="true">{Array.from({ length: 7 }, (_, index) => <span key={index}>❄</span>)}</div>
              : <ConfettiExplosion />
          )}
          <CorrectCountry country={country} gameStatus={gameStatus} />
          <GlobeJourney guesses={journeyGuesses} correctCountry={journeyCountry} />
        </section>
      )}

      <StatClues
        country={country}
        guessCount={guessCount}
        gameEnded={gameStatus !== GameStatus.Playing}
        revealAll={gameStatus !== GameStatus.Playing && endRevealDone}
        statsByCode={statsByCode}
      />

      {gameStatus === GameStatus.Playing && (
        <SelectCountry
          countries={countries}
          country={country}
          value={value}
          setValue={setValue}
          guesses={guesses}
          setGuesses={setGuesses}
          guessCount={guessCount}
          setGuessCount={setGuessCount}
          setGameStatus={setGameStatus}
        />
      )}

      {/* Guess list */}
      <GuessList
        guesses={guesses}
        countries={countries}
        guessCount={guessCount}
        country={country}
        gameStatus={gameStatus}
        endRevealDone={endRevealDone}
        onFinalRevealDone={() => setEndRevealDone(true)}
        statsByCode={statsByCode}
      />

      {christmas && !reducedMotion && (
        <div className="christmas-snow" aria-hidden="true">
          <Snowfall
            snowflakeCount={45}
            color={colorScheme === 'dark' ? '#ffffffbb' : '#56789a99'}
            radius={[0.5, 2]}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
        </div>
      )}
    </Flex>
  );
}

export default App;
