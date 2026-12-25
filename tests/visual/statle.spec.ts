import AxeBuilder from '@axe-core/playwright';
import {
  expectWithoutScrolling,
  SMALL_PHONE,
} from '@joewdavies/minigame-kit/playwright';
import { expect, test, type Page } from '@playwright/test';

// Every screen and state of the game, on fixed days.
const DAY = '2026-02-10T12:00:00+01:00';
const CHRISTMAS = '2026-12-10T12:00:00+01:00';

// Statle's answer on DAY. A wrong value fails the "won" screenshot.
const ANSWER = 'Belarus';

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAIAAAASFvFNAAAAEUlEQVR4nGNkYPjPwMDAwAAABQYBAXOUN34AAAAASUVORK5CYII=',
  'base64',
);

const HISTORY = [
  ['2026-02-07', 'FR', 'France', 'won', 3],
  ['2026-02-08', 'BR', 'Brazil', 'lost', 6],
  ['2026-02-09', 'JP', 'Japan', 'won', 2],
].map(([date, countryCode, countryName, result, guessCount], i) => ({
  date,
  countryCode,
  countryName,
  result,
  guessCount,
  guesses: Array(guessCount as number).fill('Chad'),
  finishedAt: 1_700_000_000_000 + i,
}));

type Setup = { day?: string; history?: boolean };

async function open(page: Page, theme: string, setup: Setup = {}) {
  await page.clock.setFixedTime(new Date(setup.day ?? DAY));
  await page.route(/flagcdn\.com|buymeacoffee\.com/, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL }),
  );
  await page.route(/gc\.zgo\.at|goatcounter\.com/, (route) => route.abort());
  await page.addInitScript(
    ([scheme, history]) => {
      localStorage.setItem('mantine-color-scheme-value', scheme!);
      if (history) localStorage.setItem('statleHistory.v1', history);
    },
    [theme, setup.history ? JSON.stringify({ v: 1, items: HISTORY }) : ''],
  );
  await page.goto('./');
  // Named in the player's language, so find it by role alone.
  await page.getByRole('combobox').waitFor();
}

const shot = async (page: Page, name: string, fullPage = true) => {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage,
    stylePath: new URL('./screenshot.css', import.meta.url).pathname.slice(
      process.platform === 'win32' ? 1 : 0,
    ),
  });
};

const made = new WeakMap<Page, number>();

async function guess(page: Page, name: string) {
  const count = (made.get(page) ?? 0) + 1;
  made.set(page, count);
  const input = page.getByRole('combobox', { name: 'Country' });
  await input.fill(name);
  await input.press('Escape');
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  // Waits out the proximity reveal.
  await expect(page.locator('.guess-row')).toHaveCount(count);
}

const wrongFor = (answer: string) =>
  ['Chad', 'Peru', 'Nepal', 'Cuba', 'Fiji', 'Togo', 'Oman'].filter(
    (name) => name !== answer,
  );

/** Toasts would otherwise vary with timing. */
const dismissToasts = async (page: Page) => {
  await page.addStyleTag({
    content: '.mantine-Notifications-root { display: none !important; }',
  });
};

const settle = (page: Page) => page.waitForTimeout(900);

/** The popup when a round ends, after the confetti on a win. */
const endDialog = (page: Page) =>
  page.getByRole('dialog', { name: /^(You won!|Game over|Gewonnen!|Spiel beendet)$/ });

async function closeEnd(page: Page) {
  await endDialog(page)
    .getByRole('button', { name: /^(See result|Ergebnis ansehen)$/ })
    .click();
  await expect(endDialog(page)).toHaveCount(0);
}

for (const theme of ['light', 'dark']) {
  test.describe(theme, () => {
    const answer = ANSWER;
    const wrong = wrongFor(answer);

    test('first load and header menus', async ({ page }) => {
      await open(page, theme);
      await settle(page);
      await shot(page, `${theme}-load`);
      await page.getByRole('button', { name: 'Change language' }).click();
      await settle(page);
      await shot(page, `${theme}-language`);
    });

    test('help', async ({ page }) => {
      await open(page, theme);
      await page.getByRole('button', { name: 'Help & About' }).click();
      await settle(page);
      await shot(page, `${theme}-help`);
    });

    test('empty stats', async ({ page }) => {
      await open(page, theme);
      await page.getByRole('button', { name: 'Open stats' }).click();
      await settle(page);
      await shot(page, `${theme}-stats-empty`);
    });

    test('stats with history', async ({ page }) => {
      await open(page, theme, { history: true });
      await page.getByRole('button', { name: 'Open stats' }).click();
      // The world map loads when first looked at.
      await page.locator('path.country').first().waitFor();
      await settle(page);
      await shot(page, `${theme}-stats`);
      await page.getByRole('button', { name: 'Reset' }).click();
      await settle(page);
      await shot(page, `${theme}-stats-reset`);
    });

    test('suggestions and mid-game', async ({ page }) => {
      await open(page, theme);
      await page.getByRole('combobox', { name: 'Country' }).fill('ger');
      await settle(page);
      await shot(page, `${theme}-suggestions`);
      await guess(page, wrong[0]!);
      await guess(page, wrong[1]!);
      await settle(page);
      await shot(page, `${theme}-playing`);
      await page.locator('.guess-row').first().click();
      await settle(page);
      await shot(page, `${theme}-row-open`);
    });

    test('toasts', async ({ page }) => {
      await open(page, theme);
      await guess(page, wrong[0]!);
      await page.getByRole('combobox', { name: 'Country' }).fill(wrong[0]!);
      await page.getByRole('combobox', { name: 'Country' }).press('Escape');
      await page.getByRole('button', { name: 'Guess', exact: true }).click();
      await page.getByText('Already guessed').waitFor();
      await settle(page);
      // What the screen shows: the toast sits at its bottom.
      await shot(page, `${theme}-toast`, false);
    });

    test('win and share', async ({ page }) => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'share', { value: undefined });
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: () => Promise.reject(new Error('no')) },
        });
      });
      await open(page, theme);
      await guess(page, wrong[0]!);
      await guess(page, answer);
      await endDialog(page).waitFor();
      // A win is not a toast, but it is still said.
      await expect(page.getByTestId('announcer')).toContainText('You won!');
      await settle(page);
      await expect(page.locator('.mantine-Notification-root')).toHaveCount(0);
      await shot(page, `${theme}-popup`, false);
      await closeEnd(page);
      await settle(page);
      await shot(page, `${theme}-won`);
      await page.getByRole('button', { name: 'Share result' }).click();
      await settle(page);
      await shot(page, `${theme}-share-fallback`);
    });

    test('loss', async ({ page }) => {
      await open(page, theme);
      for (const name of wrong.slice(0, 6)) await guess(page, name);
      await closeEnd(page);
      await settle(page);
      await dismissToasts(page);
      await shot(page, `${theme}-lost`);
    });

    test('christmas', async ({ page }) => {
      await open(page, theme, { day: CHRISTMAS });
      await settle(page);
      await shot(page, `${theme}-christmas`);
    });
  });
}

const violations = async (page: Page) =>
  (
    await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
  ).violations.flatMap((v) =>
    v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.failureSummary}`),
  );

for (const theme of ['light', 'dark']) {
  test(`${theme}: passes an accessibility check`, async ({ page }) => {
    await open(page, theme, { history: true });
    const check = async () => {
      await settle(page);
      expect(await violations(page)).toEqual([]);
    };
    await check();
    for (const button of ['Help & About', 'Open stats']) {
      await page.getByRole('button', { name: button }).click();
      await check();
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'hidden' });
    }
    await page.getByRole('combobox', { name: 'Country' }).fill('ger');
    await check();
    await guess(page, wrongFor(ANSWER)[0]!);
    await page.locator('.guess-row').first().click();
    await check();
    await guess(page, ANSWER);
    await endDialog(page).waitFor();
    await check();
    await closeEnd(page);
    await check();
  });
}

// DESIGN.md: on a 360x640 screen, play needs the clues and the input without
// scrolling, and the end needs the result and Share. German is the longest.
for (const language of ['en', 'de']) {
  test(`${language}: everything needed fits a small phone`, async ({
    page,
  }) => {
    await page.setViewportSize(SMALL_PHONE);
    await page.addInitScript(
      (value) => localStorage.setItem('statle-lang', value),
      language,
    );
    await open(page, 'light');
    // The names of the buttons and the input are translated.
    const input = page.getByRole('combobox');
    const clues = page.locator('.mantine-Card-root').first();
    await expectWithoutScrolling(page, clues, input);

    const send = async (name: string, rows: number) => {
      await input.fill(name);
      await input.press('Enter');
      await expect(page.locator('.guess-row')).toHaveCount(rows);
    };
    const names =
      language === 'en'
        ? ['Chad', 'Peru', 'Nepal', 'Cuba', 'Fiji']
        : ['Tschad', 'Peru', 'Nepal', 'Kuba', 'Fidschi'];
    for (const [i, name] of names.entries()) await send(name, i + 1);
    // The fullest the clue card gets while playing.
    await expectWithoutScrolling(page, clues, input);

    await send(language === 'en' ? ANSWER : 'Belarus', 6);
    await closeEnd(page);
    const result = page.locator('section[aria-label]');
    await result.waitFor();
    await expectWithoutScrolling(
      page,
      result.getByRole('heading', { level: 2 }),
      result.getByRole('button').first(),
    );
  });
}

test('share text', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: (text: string) => {
          (window as unknown as { copied: string }).copied = text;
          return Promise.resolve();
        },
      },
    });
  });
  await open(page, 'light');
  const answer = ANSWER;
  await guess(page, wrongFor(answer)[0]!);
  await guess(page, answer);
  await closeEnd(page);
  await page.getByRole('button', { name: 'Share result' }).click();
  await page.getByText('Copied results to clipboard!').waitFor();
  const copied = await page.evaluate(
    () => (window as unknown as { copied: string }).copied,
  );
  expect(copied).toMatchSnapshot('share.txt');
});

test('the stored data keeps its shape', async ({ page }) => {
  await open(page, 'light', { history: true });
  const answer = ANSWER;
  await guess(page, answer);
  await endDialog(page).waitFor();
  const stored = await page.evaluate(() =>
    Object.fromEntries(
      Object.keys(localStorage)
        .sort()
        .map((key) => [
          key,
          localStorage.getItem(key)!.replace(/"finishedAt":\d+/g, '"at":0'),
        ]),
    ),
  );
  expect(JSON.stringify(stored, null, 1)).toMatchSnapshot('storage.json');
});

for (const [name, spoil] of [
  [
    'blocked',
    () =>
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('blocked', 'SecurityError');
        },
      }),
  ],
  [
    'full',
    () => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
    },
  ],
  [
    'damaged',
    () =>
      localStorage.setItem(
        'statleHistory.v1',
        '{"v":1,"items":[null,{"date":"2026-12-22"}]}',
      ),
  ],
] as const) {
  test(`the game opens and plays with browser storage ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page, 'light');
    await page.addInitScript(spoil);
    await page.reload();
    await guess(page, wrongFor(ANSWER)[0]!);
    await guess(page, ANSWER);
    await closeEnd(page);
    await page.getByRole('button', { name: 'Open stats' }).click();
    await expect(page.getByRole('dialog', { name: 'Statistics' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

/** Sums the layout shifts from now on, as Google's CLS does. */
const watchShifts = (page: Page) =>
  page.evaluate(() => {
    const seen = window as unknown as { shift: number };
    seen.shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const { value, hadRecentInput } = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
        };
        if (!hadRecentInput) seen.shift += value;
      }
    }).observe({ type: 'layout-shift' });
  });

const shifted = (page: Page) =>
  page.evaluate(() => (window as unknown as { shift: number }).shift);

test('the result does not count as a layout shift', async ({ page }) => {
  await open(page, 'light');
  await guess(page, wrongFor(ANSWER)[0]!);
  const input = page.getByRole('combobox', { name: 'Country' });
  await input.fill(ANSWER);
  await input.press('Escape');
  await watchShifts(page);
  await page.getByRole('button', { name: 'Guess', exact: true }).click();
  await page.getByRole('region', { name: 'Game result' }).waitFor();
  // Past the next frame, when a shift would be reported.
  await page.waitForTimeout(300);
  expect(await shifted(page)).toBeLessThan(0.1);
});

test('a globe that arrives late moves nothing, and one that never does loses nothing', async ({
  page,
}) => {
  let arrive = () => {};
  const late = new Promise<void>((resolve) => (arrive = resolve));
  await page.route('**/globe-journey-*.js', async (route) => {
    await late;
    await route.continue();
  });
  // For the replay button, which only a loaded globe enables.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await open(page, 'light');
  await guess(page, ANSWER);
  await closeEnd(page);
  const replay = page.getByRole('button', { name: 'Replay journey' });
  await expect(replay).toBeDisabled();
  await watchShifts(page);
  arrive();
  await expect(replay).toBeEnabled();
  await page.waitForTimeout(300);
  expect(await shifted(page)).toBeLessThan(0.01);

  await page.unroute('**/globe-journey-*.js');
  await page.route('**/globe-journey-*.js', (route) => route.abort());
  await page.reload();
  await expect(page.getByRole('region', { name: 'Game result' })).toBeVisible();
  await expect(replay).toBeDisabled();
});

test('the About section waits below the first screen, in every language', async ({
  page,
}) => {
  await open(page, 'light');
  const about = page.locator('.about-section');
  await expect(about.getByRole('heading', { name: 'About Statle' })).toBeVisible();
  await expect(about.getByRole('link')).toHaveCount(4);
  const top = await about.evaluate((el) => el.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(page.viewportSize()!.height);
  const english = await about.innerText();
  for (const [language, title] of [
    ['es', 'Sobre Statle'],
    ['fr', 'À propos de Statle'],
    ['de', 'Über Statle'],
  ]) {
    await page.evaluate((l) => localStorage.setItem('statle-lang', l!), language);
    await page.reload();
    await expect(about.getByRole('heading', { name: title })).toBeVisible();
    const lines = (await about.innerText()).split('\n').filter(Boolean);
    // Only the games' names are the same.
    const same = lines.filter((line) => english.split('\n').includes(line));
    expect(same).toHaveLength(1);
  }
});
