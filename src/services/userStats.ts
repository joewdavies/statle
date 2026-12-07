// Simple, versioned, localStorage-backed service for past games

export type GameResult = {
  date: string;                // "YYYY-MM-DD" (seed/day id)
  countryCode: string;
  countryName: string;
  result: "won" | "lost";
  guesses: string[];           // ordered guess names/codes
  guessCount: number;          // number of guesses used
  finishedAt: number;          // epoch ms
};

type HistoryFile = {
  v: 1;
  items: GameResult[];
};

export class InvalidStatsBackupError extends Error {
  constructor() {
    super("Invalid Statle history backup");
    this.name = "InvalidStatsBackupError";
  }
}

const HISTORY_KEY_V1 = "statleHistory.v1";
const LEGACY_KEY = "statleHistory"; // auto-migrate if present

function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const MS_PER_DAY = 86_400_000;

function dayNumber(date: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(0);
  parsed.setUTCFullYear(year, month - 1, day);
  parsed.setUTCHours(0, 0, 0, 0);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }
  return parsed.getTime() / MS_PER_DAY;
}

function readRaw(): HistoryFile {
  // migrate legacy (array only) → v1
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (legacy && !localStorage.getItem(HISTORY_KEY_V1)) {
    try {
      const items = JSON.parse(legacy) as GameResult[];
      const migrated: HistoryFile = { v: 1, items: Array.isArray(items) ? items : [] };
      localStorage.setItem(HISTORY_KEY_V1, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_KEY);
      return migrated;
    } catch {
      // fall through
    }
  }

  const raw = localStorage.getItem(HISTORY_KEY_V1);
  if (!raw) return { v: 1, items: [] };

  try {
    const parsed = JSON.parse(raw);
    if (parsed?.v === 1 && Array.isArray(parsed.items)) return parsed as HistoryFile;
  } catch { }
  // If corrupted, reset:
  return { v: 1, items: [] };
}

function writeRaw(file: HistoryFile) {
  localStorage.setItem(HISTORY_KEY_V1, JSON.stringify(file));
}

function sortByDateAsc(a: GameResult, b: GameResult) {
  if (a.date !== b.date) return a.date.localeCompare(b.date);
  return a.finishedAt - b.finishedAt;
}

function equalGameContent(a: GameResult, b: GameResult) {
  return (
    a.date === b.date &&
    a.countryCode === b.countryCode &&
    a.countryName === b.countryName &&
    a.result === b.result &&
    a.guessCount === b.guessCount &&
    a.guesses.length === b.guesses.length &&
    a.guesses.every((v, i) => v === b.guesses[i])
  );
}

function isGameResult(value: unknown): value is GameResult {
  if (typeof value !== "object" || value === null) return false;
  const game = value as Record<string, unknown>;
  return (
    typeof game.date === "string" &&
    dayNumber(game.date) !== null &&
    typeof game.countryCode === "string" &&
    game.countryCode.trim().length > 0 &&
    game.countryCode.length <= 20 &&
    typeof game.countryName === "string" &&
    game.countryName.trim().length > 0 &&
    game.countryName.length <= 200 &&
    (game.result === "won" || game.result === "lost") &&
    Array.isArray(game.guesses) &&
    game.guesses.length <= 100 &&
    game.guesses.every((guess: unknown) => typeof guess === "string" && guess.length <= 200) &&
    typeof game.guessCount === "number" &&
    Number.isSafeInteger(game.guessCount) &&
    game.guessCount >= 0 &&
    game.guessCount <= 100 &&
    typeof game.finishedAt === "number" &&
    Number.isSafeInteger(game.finishedAt) &&
    game.finishedAt >= 0
  );
}

export const UserStatsService = {
  /** Return full history (sorted ascending by date). */
  getAll(): GameResult[] {
    const f = readRaw();
    return [...f.items].sort(sortByDateAsc);
  },

  /** Append a game; if an *identical* game already exists, keep the one with the latest finishedAt. */
  upsert(game: GameResult) {
    const f = readRaw();

    // Find an existing *identical* record (ignoring finishedAt)
    const idx = f.items.findIndex(g => equalGameContent(g, game));
    if (idx >= 0) {
      // keep the one with the newer finishedAt
      if (game.finishedAt > f.items[idx].finishedAt) {
        f.items[idx] = game;
      }
      writeRaw(f);
      return;
    }

    // Optional tiny debounce: if the *last* game has same content except finishedAt
    const last = f.items[f.items.length - 1];
    if (last && equalGameContent(last, game)) {
      if (game.finishedAt > last.finishedAt) f.items[f.items.length - 1] = game;
      writeRaw(f);
      return;
    }

    // Otherwise, append
    f.items.push(game);
    writeRaw(f);
  },

  /** Convenience for building a game record quickly. */
  buildRecord({
    countryCode,
    countryName,
    result,
    guesses,
    finishedAt = Date.now(),
    date = todayStr(),
  }: Partial<GameResult> & Pick<GameResult, "countryCode" | "countryName" | "result" | "guesses">): GameResult {
    return {
      date,
      countryCode,
      countryName,
      result,
      guesses,
      guessCount: guesses.length,
      finishedAt,
    };
  },

  removeByDate(date: string) {
    const f = readRaw();
    f.items = f.items.filter((g) => g.date !== date);
    writeRaw(f);
  },

  clear() {
    writeRaw({ v: 1, items: [] });
  },

  exportBackup(): string {
    return JSON.stringify({ format: "statle-history", version: 1, games: UserStatsService.getAll() }, null, 2);
  },

  parseBackup(raw: string): GameResult[] {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      if (error instanceof SyntaxError) throw new InvalidStatsBackupError();
      throw error;
    }

    if (typeof data !== "object" || data === null) throw new InvalidStatsBackupError();
    const backup = data as Record<string, unknown>;
    if (
      backup.format !== "statle-history" ||
      backup.version !== 1 ||
      !Array.isArray(backup.games) ||
      backup.games.length > 10000 ||
      !backup.games.every(isGameResult)
    ) {
      throw new InvalidStatsBackupError();
    }
    return backup.games;
  },

  replaceHistory(games: GameResult[]) {
    if (!games.every(isGameResult) || games.length > 10000) throw new InvalidStatsBackupError();
    writeRaw({ v: 1, items: games });
  },

  /** Aggregate stats for UI. */
  getUserStats(maxGuesses: number, now = new Date()) {
    const list = UserStatsService.getAll();
    const played = list.length;
    const wins = list.filter((g) => g.result === "won").length;
    const winRate = played ? wins / played : 0;

    const dailyResults: Array<{ day: number | null; result: GameResult["result"] }> = [];
    for (const game of list) {
      const day = dayNumber(game.date);
      const previous = dailyResults[dailyResults.length - 1];
      if (day !== null && previous?.day === day) {
        previous.result = game.result;
      } else {
        dailyResults.push({ day, result: game.result });
      }
    }

    let consecutiveWins = 0;
    let max = 0;
    let previousDay: number | null = null;
    for (const result of dailyResults) {
      if (result.day === null) {
        consecutiveWins = 0;
        previousDay = null;
        continue;
      }

      if (result.result === "won") {
        consecutiveWins =
          previousDay !== null && result.day === previousDay + 1
            ? consecutiveWins + 1
            : 1;
        max = Math.max(max, consecutiveWins);
      } else {
        consecutiveWins = 0;
      }
      previousDay = result.day;
    }

    const latestDay = dailyResults[dailyResults.length - 1];
    const today = dayNumber(todayStr(now));
    const currentStreak =
      latestDay?.result === "won" &&
      latestDay.day !== null &&
      today !== null &&
      (latestDay.day === today || latestDay.day === today - 1)
        ? consecutiveWins
        : 0;

    // guess distribution (wins only)
    const dist = new Array(Math.max(1, maxGuesses)).fill(0);
    for (const g of list) {
      if (g.result === "won" && g.guessCount >= 1 && g.guessCount <= dist.length) {
        dist[g.guessCount - 1] += 1;
      }
    }

    return {
      played,
      wins,
      winRate,
      currentStreak,
      maxStreak: max,
      guessDistribution: dist,
      lastGame: list[list.length - 1] ?? null,
    };
  },
};
