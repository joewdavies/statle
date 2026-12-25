import { Anchor, Text, Title } from '@mantine/core';
import { useLanguage } from '../hooks/useLanguage';

const GAMES = ['Trainle', 'Peakle', 'Crossworld', 'Hople'];

/** What the game is, for search engines and newcomers, below the first screen. */
export function AboutSection() {
  const { t } = useLanguage();
  return (
    <section className="about-section" aria-labelledby="about-title">
      <Title id="about-title" order={1} size="h5">
        {t('About Statle')}
      </Title>
      {[
        'Statle is a free daily geography game. Guess the mystery country from its statistics, in up to 6 tries.',
        'You start with its population. Each wrong guess reveals another clue, such as its area, GDP per capita or life expectancy, and shows how far away you are and in which direction.',
        'Everyone gets the same country, and a new one arrives at midnight.',
      ].map((text) => (
        <Text key={text} size="sm" c="dimmed" mt={6}>
          {t(text)}
        </Text>
      ))}
      <Title order={2} size="h5" mt="md">
        {t('More daily games')}
      </Title>
      <Text size="sm" c="dimmed" mt={6}>
        {GAMES.map((name, i) => (
          <span key={name}>
            {i > 0 && ' · '}
            <Anchor href={`/${name.toLowerCase()}/`} underline="always">
              {name}
            </Anchor>
          </span>
        ))}
      </Text>
    </section>
  );
}
