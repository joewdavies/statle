import type { GameConfig } from '@joewdavies/minigame-kit';
import { MAX_GUESSES } from './constants';

export const game: GameConfig = {
  id: 'statle',
  name: 'Statle',
  byline: 'by Joseph Davies',
  maxGuesses: MAX_GUESSES,
  // The first daily puzzle was #1.
  firstPuzzle: '2025-11-03',
  url: 'https://joewdavies.github.io/statle',
  repoUrl: 'https://github.com/joewdavies/statle',
  logo: {
    light: './img/statle-icon.png',
    dark: './img/statle-icon-darkmode.png',
    santaHat: './img/santa-hat.png',
  },
};
