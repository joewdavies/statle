import { AnswerCard } from '@joewdavies/minigame-kit';
import { GameStatus } from '../constants';
import { Country, getCountryName } from '../data/countries/countries';
import { useLanguage } from '../hooks/useLanguage';
import { ShareResult } from './share-result';

type CorrectCountryProps = {
  country: Country;
  gameStatus: GameStatus;
  guessCount: number;
};

export function CorrectCountry({ country, gameStatus, guessCount }: CorrectCountryProps) {
  const { language } = useLanguage();

  return (
    <AnswerCard
      answer={{
        code: country.code,
        name: country.name,
        label: getCountryName(country, language),
      }}
      gameStatus={gameStatus}
      guessCount={guessCount}
      share={<ShareResult />}
    />
  );
}

export default CorrectCountry;
