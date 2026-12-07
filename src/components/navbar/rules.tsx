import { Flex, Text } from '@mantine/core';
import { countries, getCountryName } from '../../data/countries/countries';
import { dataset } from '../../data/stats/dataset';
import { formatDistanceKm, getCompassDirection, directionMap, getGuessFeedback } from '../../services/geo';
import { GuessRow } from '../guess-list/guess-row';
import { useLanguage } from '../../hooks/useLanguage';

export function RulesContent() {
  const { t, language } = useLanguage();

  const country1 = countries[140];
  const country2 = countries[142];
  const targetCountry = countries[25];
  const feedback1 = getGuessFeedback(country1, targetCountry, dataset);
  const feedback2 = getGuessFeedback(country2, targetCountry, dataset);

  return (
        <Flex direction={'column'} gap={16}>
          <Text fw={600}>{t("How to play")}</Text>
          <Text size="sm">
            {t("Guess the country in 6 guesses.")}
          </Text>
          <Text size="sm">
            {t("Each guess must be a valid country or territory.")}
          </Text>
          <Text size="sm">
            {t("Before your first guess you’ll see one statistic about the country.")}
          </Text>
          <Text size="sm">
            {t("After each guess, you’ll see one additional statistic, plus feedback on distance, direction and proximity to the target.")}
          </Text>
          <Text fw={500} size="sm">
            {t("Examples:")}
          </Text>
          <Flex direction={'column'} gap={24}>
            <GuessRow
              guessCountry={country1}
              country={targetCountry}
            />
            <Text size="sm">
              {t("Your guess")} {getCountryName(country1, language)} is {formatDistanceKm(feedback1.distanceKm, language)}
              {t("km away from the target location, the target location is in the")} {
                t(directionMap[
                getCompassDirection(
                  {
                    latitude: country1.latitude,
                    longitude: country1.longitude,
                  },
                  {
                    latitude: targetCountry.latitude,
                    longitude: targetCountry.longitude,
                  }
                )
                ])
              }{' '}
              {t("direction and you have")} {Math.round(feedback1.proximity)}{t("% of proximity!")}
            </Text>
          </Flex>

          <GuessRow
            guessCountry={country2}
            country={targetCountry}
          />
          <Text size="sm">
            {t("Your second guess")} <Text span fw={500} />
            {getCountryName(country2, language)} {t("is getting closer!")} {formatDistanceKm(feedback2.distanceKm, language)}
            {t("km away,")} {
              t(directionMap[
              getCompassDirection(
                {
                  latitude: country2.latitude,
                  longitude: country2.longitude,
                },
                {
                  latitude: targetCountry.latitude,
                  longitude: targetCountry.longitude,
                }
              )
              ])
            }{' '}
            {t("and")} {Math.round(feedback2.proximity)}%!
          </Text>

          <GuessRow
            guessCountry={targetCountry}
            country={targetCountry}
          />
          <Text size="sm">
            {t("Next guess,")} <Text span fw={500}>
              {getCountryName(targetCountry, language)}
            </Text>
            {t(", it's the location to guess! Congrats! 🎉")}
          </Text>
        </Flex>
  );
}
