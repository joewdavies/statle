<div align="center">

<a href="https://joewdavies.github.io/statle/"><img src="public/android-chrome-192x192.png" alt="Statle logo" width="112" /></a>

# Statle

**Guess the country from its statistics.**

A free daily geography game. One puzzle a day, six guesses, no account needed.

[![Play today's puzzle](https://img.shields.io/badge/Play_today's_puzzle-006e5c?style=for-the-badge)](https://joewdavies.github.io/statle/)

[![Deploy](https://github.com/joewdavies/statle/actions/workflows/deploy.yml/badge.svg)](https://github.com/joewdavies/statle/actions/workflows/deploy.yml)
[![Licence: Apache 2.0](https://img.shields.io/badge/licence-Apache_2.0-blue)](LICENSE)

</div>

<table>
  <tr>
    <td align="center" width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/start-dark.png" />
        <img src="docs/start-light.png" alt="One clue: the population" width="260" />
      </picture>
      <br /><sub>Start with one statistic</sub>
    </td>
    <td align="center" width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/playing-dark.png" />
        <img src="docs/playing-light.png" alt="Five clues and four guesses with distances and directions" width="260" />
      </picture>
      <br /><sub>Each miss adds another</sub>
    </td>
    <td align="center" width="33%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/won-dark.png" />
        <img src="docs/won-light.png" alt="A globe showing the route of guesses to Belarus" width="260" />
      </picture>
      <br /><sub>Your journey to the answer</sub>
    </td>
  </tr>
</table>

## How to play

1. You start with **one statistic** about the mystery country.
2. Guess a country.
3. A wrong guess shows the **distance, direction and proximity** to the answer,
   and reveals another statistic.
4. Win or lose, you then see your guesses on a globe and the country's full
   factsheet.

Play in English, Spanish, French or German, in light or dark mode.

## More daily games

<table>
  <tr>
    <td align="center">
      <a href="https://joewdavies.github.io/trainle/"><img src="https://raw.githubusercontent.com/joewdavies/trainle/main/public/android-chrome-192x192.png" alt="Trainle" width="96" /></a>
      <br /><b><a href="https://joewdavies.github.io/trainle/">Trainle</a></b>
      <br />Guess the country from its railways.
      <br /><sub><a href="https://github.com/joewdavies/trainle">Source code</a></sub>
    </td>
    <td align="center">
      <a href="https://joewdavies.github.io/peakle/"><img src="https://raw.githubusercontent.com/joewdavies/peakle/main/public/android-chrome-192x192.png" alt="Peakle" width="96" /></a>
      <br /><b><a href="https://joewdavies.github.io/peakle/">Peakle</a></b>
      <br />Find the country's highest point.
      <br /><sub><a href="https://github.com/joewdavies/peakle">Source code</a></sub>
    </td>
  </tr>
</table>

All of them are built on [minigame-kit](https://github.com/joewdavies/minigame-kit).

## Your statistics and backups

Your game history is stored in your browser and is not synced between devices.
Clearing site data or ending a private browsing session can remove it.

In **User Stats**, use **Export history** to download a backup and **Restore
backup** to replace the current browser's history after confirmation. Backups
contain results and guesses, but not the current daily game's progress or
settings.

<details>
<summary><b>Christmas decorations</b></summary>

Decorations appear from December 1 through January 6. During that period, use
**Help & About → Christmas decorations** to turn them off or on. The choice is
saved in this browser. Snowfall and the festive celebration respect the
browser's reduced-motion preference.

</details>

## Run locally

Needs a current version of Node.js. Built with React, Mantine, D3 and Vite.

```sh
npm ci
npm run dev          # start the game
npm run lint
npm test             # unit tests
npm run build        # production build in dist/
npm run test:visual  # screenshot comparisons
```

The screenshot tests need a browser: run `npx playwright install chromium`, or
set `PW_CHANNEL=msedge` (or `chrome`) to use an installed one.

## Data and credits

- Statistics: World Bank, REST Countries and Eurostat. The sources and
  processing steps are in
  [this notebook](https://observablehq.com/d/a1383688270e4c00).
- Heavily based on [worldle](https://github.com/costidotdev/worldle) by
  costidotdev, and inspired by
  [Wordle](https://www.nytimes.com/games/wordle/index.html) and
  [Worldle by Teuteuf](https://worldle.teuteuf.fr/).

## Privacy

No cookies or accounts. [GoatCounter](https://www.goatcounter.com/) collects
anonymous usage statistics.

## Licence and attribution

This project is licensed under the [Apache License 2.0](LICENSE). Any
distribution or derivative work must retain the included [NOTICE](NOTICE) file,
which attributes the original author.
