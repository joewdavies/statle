import type { Ref } from 'react';
import { Button, Flex, Text } from '@mantine/core';
import { useReducedMotion } from '@mantine/hooks';
import type { Country } from '../../data/countries/countries';
import { useLanguage } from '../../hooks/useLanguage';

type Props = {
  guesses?: { code?: string; name?: string }[];
  correctCountry?: Country;
  width?: number;
  height?: number;
  boxRef?: Ref<HTMLDivElement>;
  onReplay?: () => void;
  canvasRef?: Ref<HTMLCanvasElement>;
};

/** The globe's canvas and everything around it. Alone, it holds the globe's place while that loads. */
export default function GlobeFrame({
  guesses = [],
  correctCountry,
  width = 400,
  height = 400,
  boxRef,
  onReplay,
  canvasRef,
}: Props) {
  const { t, language } = useLanguage();
  const reducedMotion = useReducedMotion();

  return (
    <Flex direction="column" align="center" gap="xs" w="100%" mt="xs">
      <Text component="h3" size="sm" fw={500} m={0}>
        {t('Your journey')}
      </Text>
      <div
        ref={boxRef}
        style={{
          width: '100%',
          aspectRatio: `${width} / ${height}`,
          position: 'relative',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'hidden',
          touchAction: 'auto',
        }}
      >
        {/* Also there while the globe loads: the kit measures it to scroll to the result. */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          // Sized by the drawing effect alone: React resizing it would blank it for a frame.
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
          }}
        />
      </div>
      {guesses.length > 0 && (
        <Text size="sm">{t('Guesses')}: {new Intl.ListFormat(language, { style: 'long', type: 'conjunction' }).format(guesses.map((guess) => guess.name ?? guess.code ?? '').filter(Boolean))}</Text>
      )}
      {correctCountry && <Text size="sm">{t('Answer')}: {correctCountry.name}</Text>}
      {!reducedMotion && guesses.length > 0 && (
        <Button fullWidth variant="light" disabled={!onReplay} onClick={onReplay}>
          {t('Replay journey')}
        </Button>
      )}
    </Flex>
  );
}
