import { ActionIcon, Anchor, Divider, Flex, Modal, Switch, Text, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { IconBrandGithub, IconQuestionMark } from '@tabler/icons-react';
import { useLanguage } from '../../hooks/useLanguage';
import { RulesContent } from './rules';
import { useChristmas } from '../../hooks/useChristmas';

export function About() {
  const [opened, { open, close }] = useDisclosure(false);
  const { t } = useLanguage();
  const { inSeason, christmas, setDecorations } = useChristmas();

  return (
    <>
      <Modal
        opened={opened}
        onClose={close}
        title={t('Help & About')}
        size={'lg'}
        styles={{
          title: {
            fontWeight: 500,
          },
        }}
      >
        <Flex direction={'column'} gap={16}>
          {inSeason && (
            <>
              <Switch
                label={t('Christmas decorations')}
                description={t('Show seasonal decorations and effects.')}
                checked={christmas}
                onChange={(event) => setDecorations(event.currentTarget.checked)}
              />
              <Divider />
            </>
          )}
          <RulesContent />
          <Divider />
          <Text fw={600}>{t('About')}</Text>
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
          <Text ta="center">
            <a
              href="https://www.buymeacoffee.com/joewdavies"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t("Buy Me A Coffee")} — Joe W Davies`}
            >
              <img
                src="https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png"
                alt={t("Buy Me A Coffee")}
                style={{ border: 0, display: 'inline-block', height: '37px' }}
              />
            </a>
          </Text>
          <Flex justify="center" mt="md">
            <Tooltip label="GitHub">
              <ActionIcon
                size={"xl"}
                variant="default"
                onClick={() =>
                  window.open("https://github.com/joewdavies/statle", "_blank")
                }
              >
                <IconBrandGithub stroke={1.5} />
              </ActionIcon>
            </Tooltip>
          </Flex>
        </Flex>
      </Modal>
      <Tooltip label={t('Help & About')} withArrow>
        <ActionIcon onClick={open} size={'lg'} variant="default" aria-label={t('Help & About')}>
          <IconQuestionMark stroke={1.5} />
        </ActionIcon>
      </Tooltip>
    </>
  );
}
