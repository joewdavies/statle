import { CountryPicker } from '@joewdavies/minigame-kit';
import { GameStatus, MAX_GUESSES } from '../../constants';
import { Country } from '../../data/countries/countries';

type SelectCountryProps = {
  countries: Country[];
  country: Country;
  value: string;
  setValue: (value: string) => void;
  guesses: string[];
  setGuesses: (guesses: string[]) => void;
  guessCount: number;
  setGuessCount: (guessCount: number) => void;
  setGameStatus: (gameStatus: GameStatus) => void;
};

function sendGoatEvent(path: string) {
  // @ts-expect-error goatcounter is injected globally
  if (window.goatcounter?.count) {
    // @ts-expect-error goatcounter is injected globally
    window.goatcounter.count({ path, event: true });
  }
}

export function SelectCountry({
  countries,
  country,
  value,
  setValue,
  guesses,
  setGuesses,
  guessCount,
  setGuessCount,
  setGameStatus,
}: SelectCountryProps) {
  function guess(name: string) {
    if (guessCount < MAX_GUESSES) {
      const newGuesses = [...guesses];
      newGuesses[guessCount] = name;
      setGuesses(newGuesses);
      setGuessCount(guessCount + 1);
      setValue('');
    }
    if (country.name === name) {
      setGameStatus(GameStatus.Won);
      sendGoatEvent(`won-${guessCount + 1}`);
      return;
    }
    if (guessCount === MAX_GUESSES - 1) {
      setGameStatus(GameStatus.Lost);
      sendGoatEvent(`failed`);
    }
  }

  return (
    <CountryPicker
      countries={countries}
      value={value}
      setValue={setValue}
      guesses={guesses}
      onGuess={guess}
      onScreenKeyboard
      onRoll={() => sendGoatEvent('rolled-dice')}
    />
  );
}
