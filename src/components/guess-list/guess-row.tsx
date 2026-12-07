import { GuessRow as KitGuessRow } from '@joewdavies/minigame-kit';
import { Country } from '../../data/countries/countries';
import { useLanguage } from '../../hooks/useLanguage';
import { toGuessView } from './guess-view';

type Props = {
  guessCountry: Country;
  country: Country;
};

export function GuessRow({ guessCountry, country }: Props) {
  const { language } = useLanguage();
  return <KitGuessRow guess={toGuessView(guessCountry, country, language)} />;
}
