import { Flex, Title, Image } from '@mantine/core';
import { useChristmas } from '../../hooks/useChristmas';

export function Logo() {
  const { christmas } = useChristmas();

  return (
    <Flex align={'center'} gap={4} justify={'center'} style={{ position: 'relative' }}>
      {/* Both icons stay in the DOM so the browser preloads them; CSS swaps them with no flicker. */}
      <Image
        src="./img/statle-icon.png"
        alt="Statle logo"
        width={28}
        height={28}
        darkHidden
        style={{ pointerEvents: 'none' }}
      />
      <Image
        src="./img/statle-icon-darkmode.png"
        alt="Statle logo"
        width={28}
        height={28}
        lightHidden
        style={{ pointerEvents: 'none', opacity: 0.8 }}
      />
      <Title fw={700} order={2} c="var(--mantine-white)">
        STATLE
      </Title>
      {christmas && <Image
        src="./img/santa-hat.png"
        alt=""
        aria-hidden="true"
        width={25}
        height={25}
        style={{
          position: 'absolute',
          right: -5,
          top: -5,
          pointerEvents: 'none',
        }}
      />}
    </Flex>
  );
}
