import { Anchor, Text } from '@mantine/core';
import { HelpAbout } from '@joewdavies/minigame-kit';
import { useLanguage } from '../../hooks/useLanguage';
import { RulesContent } from './rules';

export function About() {
  const { t } = useLanguage();

  return (
    <HelpAbout
      rules={<RulesContent />}
      about={
        <>
          <Text size="sm">
            {t('Inspired by ')}
            <Anchor href="https://www.nytimes.com/games/wordle/index.html">
              Wordle
            </Anchor>{' '}
            {t('and')}{' '}
            <Anchor href="https://worldle.teuteuf.fr/">
              Worldle by Teuteuf
            </Anchor>
          </Text>
          <Text size="sm">
            {t('Data sources: World Bank, REST countries, Eurostat. Notebook containing data sources and processing steps ')}
            <Anchor href="https://observablehq.com/d/a1383688270e4c00">
              {t('can be found here.')}
            </Anchor>
          </Text>
          <Text size="sm">
            {t('This site uses GoatCounter, a privacy-friendly analytics tool. It does not use cookies or collect personal data. It only collects anonymised usage statistics to understand overall traffic patterns.')}
          </Text>
        </>
      }
      credits="by Joseph Davies"
    />
  );
}
