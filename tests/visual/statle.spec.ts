import { expect, test, type Page } from '@playwright/test';
import { countries } from '../../src/data/countries/countries';

// Every screen and state of the game, on fixed days.
const DAY = '2026-02-10T12:00:00+01:00';
const CHRISTMAS = '2026-12-10T12:00:00+01:00';

// Statle's daily pick, repeated here: its own module imports JSON, which the
// test runner cannot load. A wrong copy fails the "win" screenshot.
function answerOn(iso: string) {
  const date = new Date(iso);
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
  let h = 1779033703 ^ key.length;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  let t = (((h ^ (h >>> 16)) >>> 0) + 0x9e3779b9) | 0;
  t = Math.imul(t ^ (t >>> 15), 1 | t);
  t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
  const random = ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  return countries[Math.floor(random * countries.length)]!;
}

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
  await page.getByRole('textbox', { name: 'Country' }).waitFor();
}

const shot = async (page: Page, name: string) => {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`, {
    fullPage: true,
    stylePath: new URL('./screenshot.css', import.meta.url).pathname.slice(
      process.platform === 'win32' ? 1 : 0,
    ),
  });
};

const made = new WeakMap<Page, number>();

async function guess(page: Page, name: string) {
  const count = (made.get(page) ?? 0) + 1;
  made.set(page, count);
  const input = page.getByRole('textbox', { name: 'Country' });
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

for (const theme of ['light', 'dark']) {
  test.describe(theme, () => {
    const answer = answerOn(DAY).name;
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
      await settle(page);
      await shot(page, `${theme}-stats`);
      await page.getByRole('button', { name: 'Reset' }).click();
      await settle(page);
      await shot(page, `${theme}-stats-reset`);
    });

    test('suggestions and mid-game', async ({ page }) => {
      await open(page, theme);
      await page.getByRole('textbox', { name: 'Country' }).fill('ger');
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
      await page.getByRole('textbox', { name: 'Country' }).fill(wrong[0]!);
      await page.getByRole('textbox', { name: 'Country' }).press('Escape');
      await page.getByRole('button', { name: 'Guess', exact: true }).click();
      await page.getByText('Already guessed').waitFor();
      await settle(page);
      await shot(page, `${theme}-toast`);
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
      await page.getByRole('button', { name: 'Share result' }).waitFor();
      await settle(page);
      await dismissToasts(page);
      await shot(page, `${theme}-won`);
      await page.getByRole('button', { name: 'Share result' }).click();
      await settle(page);
      await shot(page, `${theme}-share-fallback`);
    });

    test('loss', async ({ page }) => {
      await open(page, theme);
      for (const name of wrong.slice(0, 6)) await guess(page, name);
      await page.getByRole('button', { name: 'Share result' }).waitFor();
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
  const answer = answerOn(DAY).name;
  await guess(page, wrongFor(answer)[0]!);
  await guess(page, answer);
  await page.getByRole('button', { name: 'Share result' }).click();
  await page.getByText('Copied results to clipboard!').waitFor();
  const copied = await page.evaluate(
    () => (window as unknown as { copied: string }).copied,
  );
  expect(copied).toMatchSnapshot('share.txt');
});

test('the stored data keeps its shape', async ({ page }) => {
  await open(page, 'light', { history: true });
  const answer = answerOn(DAY).name;
  await guess(page, answer);
  await page.getByRole('button', { name: 'Share result' }).waitFor();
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

test('countries exist for the fixed days', () => {
  expect(countries.length).toBeGreaterThan(190);
});
