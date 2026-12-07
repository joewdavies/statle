import { AnswerCard } from '@joewdavies/minigame-kit';
import { GameStatus } from '../constants';
import { Country, getCountryName } from '../data/countries/countries';
import { useLanguage } from '../hooks/useLanguage';
import { ShareResult } from './share-result';

type CorrectCountryProps = {
  country: Country;
  gameStatus: GameStatus;
};

export function CorrectCountry({ country, gameStatus }: CorrectCountryProps) {
  const { language } = useLanguage();

  return (
    <AnswerCard
      answer={{
        code: country.code,
        name: country.name,
        label: getCountryName(country, language),
      }}
      gameStatus={gameStatus}
      share={<ShareResult />}
    />
  );
}

export default CorrectCountry;
