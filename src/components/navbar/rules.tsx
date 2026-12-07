import { HowToPlay } from '@joewdavies/minigame-kit';
import { countries } from '../../data/countries/countries';
import { useLanguage } from '../../hooks/useLanguage';
import { toGuessView } from '../guess-list/guess-view';

export function RulesContent() {
  const { t, language } = useLanguage();
  const target = countries[25];
  const view = (index: number) =>
    toGuessView(countries[index], target, language);

  return (
    <HowToPlay
      intro={[
        t('Guess the country in 6 guesses.'),
        t('Each guess must be a valid country or territory.'),
        t('Before your first guess you’ll see one statistic about the country.'),
        t(
          'After each guess, you’ll see one additional statistic, plus feedback on distance, direction and proximity to the target.',
        ),
      ]}
      examples={[view(140), view(142), view(25)]}
    />
  );
}
