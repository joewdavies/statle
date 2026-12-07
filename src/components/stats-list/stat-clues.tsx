// src/components/stat-clues.tsx
import { Alert, Badge, Box, Card, Flex, Group, Text } from '@mantine/core';
import { countriesMap, Country, getCountryName } from '../../data/countries/countries';
import type { CountryStats } from '../../data/stats/stats';
import { Transition } from '@mantine/core';
import { motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';

// ⬇️ Tabler icons (add/remove as you like)
import {
  IconHeartbeat,
  IconBriefcaseOff,
  IconCoins,
  IconRulerMeasure,
  IconSteeringWheel,
  IconCloudRain,
  IconLock,
  IconWheat,
  IconCloud,
  IconCurrencyDollar,
  IconMoneybag,
  IconBolt,
  IconEyeDollar,
  IconBorderAll,
  IconChristmasTree,
  IconSnowman,
  IconSleigh,
  IconUser,
  IconTree,
  IconPlane,
} from '@tabler/icons-react';

import { GiGoat } from "react-icons/gi";
import { LandBorders } from './land-borders';
import { useChristmas } from '../../hooks/useChristmas';

type StatCluesProps = {
  country: Country;
  guessCount: number;
  gameEnded?: boolean; // game end
  revealAll?: boolean;   // reveal all stats 
  statsByCode?: Record<string, CountryStats> | null; // <-- NEW
};

// Keys for safer icon mapping
// eslint-disable-next-line react-refresh/only-export-components
export const clueIcons = {
  population: <IconUser size={20} />,
  gdpPerCapita: <IconCurrencyDollar size={20} />,
  lifeExpectancy: <IconHeartbeat size={20} />,
  unemployment: <IconBriefcaseOff size={20} />,
  gdp: <IconCoins size={20} />,
  area: <IconRulerMeasure size={20} />,
  goats: <GiGoat size={20} />,
  carSide: <IconSteeringWheel size={20} />,
  forestArea: <IconTree size={20} />,
  precipitation: <IconCloudRain size={20} />,
  co2: <IconCloud size={20} />, // TODO: swap for a nicer CO2 icon if you want
  corruption: <IconEyeDollar size={20} />, // TODO: swap for a nicer corruption icon if you want
  landlocked: <IconLock size={20} />,
  tax: <IconCoins size={20} />,
  cereal: <IconWheat size={20} />,
  airPassengers: <IconPlane size={20} />,
  bribes: <IconMoneybag size={20} />,
  electricity: <IconBolt size={20} />,
  borders: <IconBorderAll size={20} />
} as const;

// eslint-disable-next-line react-refresh/only-export-components
export function getClueIcons(christmas: boolean): typeof clueIcons {
  return christmas ? {
    ...clueIcons,
    population: <IconSnowman size={20} />,
    forestArea: <IconChristmasTree size={20} />,
    airPassengers: <IconSleigh size={20} />,
  } : clueIcons;
}

// Keys for safer icon mapping, derived from the icon map
type ClueKey = keyof typeof clueIcons;

type Clue = {
  key: ClueKey;
  label: string;
  value: string;
};

export function StatClues({
  country,
  guessCount,
  gameEnded,
  statsByCode,
  revealAll
}: StatCluesProps) {
  const { t, language } = useLanguage();
  const { christmas } = useChristmas();
  const icons = getClueIcons(christmas);
  const stats = statsByCode?.[country.code] ?? null;

  // Build clues in the order you want to reveal them.
  // Skip any that are null/undefined.
  const clues = buildClues(stats, t, language);

  // Show 1 stat initially, then +1 per guess. If game ended, reveal all.
  const revealCount = revealAll
    ? clues.length
    : Math.min(1 + guessCount, clues.length);

  const isLoading = statsByCode == null; // fetching/cached not ready
  const hasNoClues = !isLoading && clues.length === 0;


  return (
    <Card w="100%" withBorder shadow="xs" p="md">
      <Flex direction="column" gap={4}>
        <Flex align="center" justify="space-between">
          <Text fw={600}>
            {revealAll ? t('Factsheet') : t('Clues')}
          </Text>

          {!revealAll && (
            <Badge variant="light">
              {Math.min(revealCount)} / 6
            </Badge>
          )}
        </Flex>

        {isLoading && (
          <Alert variant="light" color="blue" mt={4}>
            {t('Fetching latest stats…')}
          </Alert>
        )}

        {hasNoClues && (
          <Alert variant="light" color="yellow" mt={4}>
            {t('No stats available (yet).')}
          </Alert>
        )}

        {!isLoading && clues.length > 0 && (
          <Flex direction="column" gap={3} mt={0}>

            {/* CLUES */}
            {clues.slice(0, revealCount).map((s, i) => {
              const isNew = i === revealCount - 1 && !gameEnded; // newest clue
              return (
                <Transition
                  key={i}
                  mounted={i < revealCount}
                  transition="pop"
                  duration={300}
                  timingFunction="ease"
                >
                  {(styles) => (
                    <Box
                      style={styles}
                      component={motion.div}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4 }}
                      className={isNew ? 'new-clue stat-clue-box' : 'stat-clue-box'}
                    >
                      <Group gap="xs" wrap="nowrap">
                        {icons[s.key]}
                        <Text size="sm" className='stat-row'>
                          <Text className='stat-label' span fw={600}>
                            {s.label}{s.key !== 'landlocked' ? ':' : ''}{' '}
                          </Text>
                          <Text className="stat-value" span>
                            {s.key === "borders" ? (() => {
                              const codes = s.value as unknown as string[] | undefined;
                              if (!codes || codes.length === 0) return '';

                              // Convert to names
                              const names = codes.map(c => {
                                const found = countriesMap.get(c);
                                if (!found) return c;
                                return getCountryName(found, language);
                              });

                              const joined = names.join(', ');

                              // length-based cutoff
                              const STRING_CUTOFF = 28; // tweak if needed

                              if (joined.length <= STRING_CUTOFF) {
                                return joined;
                              } else {
                                return <LandBorders borders={codes} />;
                              }
                            })() : (
                              s.value
                            )}
                          </Text>
                        </Text>
                      </Group>
                    </Box>
                  )}
                </Transition>
              );
            })}

          </Flex>
        )}
      </Flex>
    </Card>
  );
}

// ---- helpers ----
// eslint-disable-next-line react-refresh/only-export-components
export function buildClues(stats: CountryStats | null | undefined, t: (k: string) => string, language: string): Clue[] {
  if (!stats) return [];

  const out: Clue[] = [];

  // Order of reveal (tweak as you like)
  if (isNum(stats.population)) out.push({ key: 'population', label: t('Population'), value: formatter(stats.population, language) });
  if (isNum(stats.area)) out.push({ key: 'area', label: t('Area'), value: formatter(stats.area, language) + ' km²' });
  if (isNum(stats.gdpPerCapita)) out.push({ key: 'gdpPerCapita', label: t('GDP per capita'), value: '$' + formatter(stats.gdpPerCapita, language) });
  if (isNum(stats.lifeExpectancy)) out.push({ key: 'lifeExpectancy', label: t('Life expectancy'), value: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(stats.lifeExpectancy) + ' ' + t('years of age') });
  if (isNum(stats.goats)) out.push({ key: 'goats', label: t('Goat population'), value: formatter(stats.goats, language) });

  // first 6 are clues, the rest are just info for the nerds

  //other
  if (stats.carSide) out.push({ key: 'carSide', label: t('Drives on the'), value: t(stats.carSide) });

  // environmental
  if (isNum(stats.forestArea)) out.push({ key: 'forestArea', label: t('Forest area'), value: formatter(stats.forestArea, language) + ' km²' });
  if (isNum(stats.precipitation)) out.push({ key: 'precipitation', label: t('Annual precipitation'), value: formatter(stats.precipitation, language) + ' mm' });
  if (isNum(stats.co2)) out.push({ key: 'co2', label: t('CO2 per capita'), value: formatter(stats.co2, language) + ' ' + t('tonnes') });

  //consumption
  if (isNum(stats.airPassengers)) out.push({ key: 'airPassengers', label: t('Air Passengers'), value: formatterCompact(stats.airPassengers, language) });
  if (isNum(stats.electricity)) out.push({ key: 'electricity', label: t('Access to electricity'), value: formatter(stats.electricity, language) + t('% of population') });

  //economic stats
  if (isNum(stats.unemployment)) out.push({ key: 'unemployment', label: t('Unemployment rate'), value: new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(stats.unemployment) + '%' });
  if (isNum(stats.gdp)) out.push({ key: 'gdp', label: t('GDP'), value: '$' + formatterCompact(stats.gdp, language) });
  if (isNum(stats.tax)) out.push({ key: 'tax', label: t('Tax revenue (% of GDP)'), value: stats.tax.toFixed(1) });

  //corruption and other stats
  if (isNum(stats.corruption)) out.push({ key: 'corruption', label: t('Control of Corruption (0-100 score)'), value: formatter(stats.corruption, language) });
  if (isNum(stats.bribes)) out.push({ key: 'bribes', label: t('% of firms that bribe public officials'), value: formatter(stats.bribes, language) });
  if (isNum(stats.cereal)) out.push({ key: 'cereal', label: t('Cereal production'), value: formatterCompact(stats.cereal, language) + ' ' + t('tonnes') });

  //geography
  if (stats.landlocked === true) out.push({ key: 'landlocked', label: t('Landlocked'), value: "" });
  if (stats.borders && stats.borders.length > 0) {
    out.push({
      key: "borders",
      label: t("Land borders"),
      value: stats.borders, // pass raw codes, LandBorders will format them
    } as any);
  }
  return out;
}

function formatterCompact(num: any, locale = "en") {
  if (num === null || num === undefined) return "";
  return new Intl.NumberFormat(locale, {
    notation: "compact",
    compactDisplay: "long",
    maximumFractionDigits: 1
  }).format(num);
}

function isNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function formatter(n: number, language: string) {
  return new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(n);
}
