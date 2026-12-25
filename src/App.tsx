import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  EndDialog,
  GameLayout,
  GameResultSection,
  MoreDailyGames,
  useDailyGame,
} from '@joewdavies/minigame-kit';
import './App.css';
import { AboutSection } from './components/about-section';
import { CorrectCountry } from './components/correct-country';
import GlobeFrame from './components/globe/globe-frame';
import GuessList from './components/guess-list/guess-list';
import { Navbar } from './components/navbar/navbar';
import { SelectCountry } from './components/select-country/select-country';
import { ShareResult } from './components/share-result';
import { StatClues } from './components/stats-list/stat-clues';
import { MAX_GUESSES } from './constants';
import { countries, getCountryName } from './data/countries/countries';
import { stats } from './data/stats/stats';
import { todayKeyLocal } from './helpers/daily';
import { getDailyCountry } from './helpers/getRandomCountry';
import { useLanguage } from './hooks/useLanguage';
import { GameResult, UserStatsService } from './services/userStats';

// The globe and its map are large, and only the result needs them. If they cannot
// load (offline, or a new version was deployed), the rest of the result still works.
const loadGlobe = () =>
  import('./components/globe/globe-journey').catch(() => ({ default: GlobeFrame }));
const GlobeJourney = lazy(loadGlobe);

const todaysCountry = getDailyCountry();
const todayKey = todayKeyLocal();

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

function App() {
  const { t, language } = useLanguage();

  useEffect(() => {
    document.title = `Statle — ${t('Guess the country from its statistics')}`;
  }, [t]);

  // Ready before the round ends.
  useEffect(() => void loadGlobe(), []);

  // Country is always today's country in daily mode
  const [country] = useState(todaysCountry);
  const {
    value,
    setValue,
    guesses,
    setGuesses,
    guessCount,
    setGuessCount,
    gameStatus,
    setGameStatus,
    over,
    endRevealDone,
    finishReveal,
    resultRef,
    restoredFinished,
  } = useDailyGame({
    answer: country,
    history: UserStatsService,
    day: todayKey,
  });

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

  // statistical data (static for now)
  const statsByCode = stats;

  return (
    <>
      <div className="game-screen">
        <GameLayout header={<Navbar />} prompt={t("Guess today's country!")} playing={!over}>
          {over && endRevealDone && (
            <GameResultSection ref={resultRef} gameStatus={gameStatus}>
              <CorrectCountry country={country} gameStatus={gameStatus} guessCount={guessCount} />
              <Suspense fallback={<GlobeFrame guesses={journeyGuesses} correctCountry={journeyCountry} />}>
                <GlobeJourney guesses={journeyGuesses} correctCountry={journeyCountry} />
              </Suspense>
            </GameResultSection>
          )}

          {/* Keyed: drawn anew below the result, as being pushed down counts as a layout shift. */}
          <StatClues
            key={`clues-${endRevealDone}`}
            country={country}
            guessCount={guessCount}
            gameEnded={over}
            revealAll={over && endRevealDone}
            statsByCode={statsByCode}
          />

          {over && endRevealDone && <MoreDailyGames />}

          {!over && (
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

          <GuessList
            key={`guesses-${endRevealDone}`}
            guesses={guesses}
            countries={countries}
            guessCount={guessCount}
            country={country}
            gameStatus={gameStatus}
            endRevealDone={endRevealDone}
            onFinalRevealDone={finishReveal}
            statsByCode={statsByCode}
          />

          <EndDialog
            gameStatus={gameStatus}
            ready={over && endRevealDone && !restoredFinished}
            resultRef={resultRef}
            headline={getCountryName(country, language)}
            flag={country.code}
            score={`${guessCount}/${MAX_GUESSES}`}
            share={<ShareResult />}
          />
        </GameLayout>
      </div>
      <AboutSection />
    </>
  );
}

export default App;
