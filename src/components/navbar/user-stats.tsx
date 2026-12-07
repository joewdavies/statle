import { ActionIcon, Alert, Button, Card, FileButton, Flex, Group, Modal, Text, VisuallyHidden } from "@mantine/core";
import { useDisclosure, useReducedMotion } from "@mantine/hooks";
import { IconChartBar } from "@tabler/icons-react";
import { useMemo, useRef, useState } from "react";
import CountUp from "react-countup";
import { useUserStats } from "../../hooks/useUserStats";
import { MAX_GUESSES } from "../../constants";
import { WorldMap } from "./world-map";
import { countriesMap, getCountryName } from "../../data/countries/countries";
import { useLanguage } from "../../hooks/useLanguage";
import { InvalidStatsBackupError, UserStatsService, type GameResult } from "../../services/userStats";
import type { Language } from "../../i18n/translations";
import classes from "./user-stats.module.css";

const RECENT_LIMIT = 5;
const MAX_BACKUP_SIZE = 10 * 1024 * 1024;

function formatDate(dateStr: string, language: Language) {
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!Number.isNaN(date.getTime())) {
      return new Intl.DateTimeFormat(language, { day: "numeric", month: "short", year: "numeric" }).format(date);
    }
  }
  return dateStr;
}

function getHistoryCountryName(code: string, fallback: string, language: Language) {
  const country = countriesMap.get(code);
  return country ? getCountryName(country, language) : fallback;
}

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read backup"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read backup"));
    reader.readAsText(file);
  });
}

function StatCard({ label, value, suffix = "", language }: {
  label: string;
  value: number | null;
  suffix?: string;
  language: Language;
}) {
  const reducedMotion = useReducedMotion();
  const format = (number: number) => new Intl.NumberFormat(language, { maximumFractionDigits: 0 }).format(number) + suffix;
  const finalValue = value === null ? "—" : format(value);

  return (
    <Card withBorder p="xs">
      <Flex direction="column" align="center" justify="center" gap={4} h="100%">
        <Text size="xl" fw={700}>
          <VisuallyHidden>{finalValue}</VisuallyHidden>
          <span aria-hidden="true">
            {value === null || reducedMotion ? finalValue : (
              <CountUp end={value} duration={0.8} formattingFn={format} />
            )}
          </span>
        </Text>
        <Text size="xs" c="dimmed" ta="center">{label}</Text>
      </Flex>
    </Card>
  );
}

export function UserStats() {
  const [opened, { open, close }] = useDisclosure(false);
  const [view, setView] = useState<"stats" | "clear" | "restore">("stats");
  const [backup, setBackup] = useState<GameResult[] | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const fileResetRef = useRef<() => void>(null);
  const { history, userStats, clear, replaceHistory } = useUserStats(MAX_GUESSES);
  const { t, language } = useLanguage();

  const wonCountries = useMemo(() => {
    const unique = new Map<string, string>();
    for (const game of history) {
      if (game.result === "won") {
        const code = game.countryCode.toUpperCase();
        const canonical = code === "UK" ? "GB" : code === "GR" ? "EL" : code;
        unique.set(canonical, getHistoryCountryName(canonical, game.countryName, language));
      }
    }
    return [...unique.entries()].sort((a, b) => a[1].localeCompare(b[1], language));
  }, [history, language]);
  const correctCodes = useMemo(() => wonCountries.map(([code]) => code), [wonCountries]);
  const wins = history.filter((game) => game.result === "won");
  const average = wins.length
    ? new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(
      wins.reduce((sum, game) => sum + game.guessCount, 0) / wins.length
    )
    : null;
  const distMax = Math.max(1, ...userStats.guessDistribution);
  const recent = [...history].reverse();
  const visibleGames = showAll ? recent : recent.slice(0, RECENT_LIMIT);

  const closeModal = () => {
    setView("stats");
    setBackup(null);
    setMessage(null);
    setShowAll(false);
    close();
  };

  const exportHistory = () => {
    try {
      const file = new Blob([UserStatsService.exportBackup()], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "statle-history.json";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (error) {
      console.error("Could not export Statle history", error);
      setMessage({ type: "error", text: t("Could not export history. Please try again.") });
    }
  };

  const selectBackup = async (file: File | null) => {
    if (!file) return;
    setMessage(null);
    try {
      if (file.size > MAX_BACKUP_SIZE) throw new InvalidStatsBackupError();
      const games = UserStatsService.parseBackup(await readFile(file));
      setBackup(games);
      setView("restore");
    } catch (error) {
      console.error("Could not read Statle history backup", error);
      setMessage({
        type: "error",
        text: error instanceof InvalidStatsBackupError
          ? t("This is not a valid Statle history backup.")
          : t("Could not read the backup. Please try again."),
      });
    } finally {
      fileResetRef.current?.();
    }
  };

  const confirmRestore = () => {
    if (!backup) return;
    try {
      replaceHistory(backup);
      setBackup(null);
      setView("stats");
      setShowAll(false);
      setMessage({ type: "success", text: t("History restored.") });
    } catch (error) {
      console.error("Could not restore Statle history", error);
      setMessage({ type: "error", text: t("Could not restore history. Your existing history was not replaced.") });
    }
  };

  return (
    <>
      <Modal
        opened={opened}
        onClose={closeModal}
        title={view === "clear" ? t("Reset saved stats?") : view === "restore" ? t("Restore history?") : t("User Stats")}
        centered
        size="lg"
        padding="md"
      >
        {message && (
          <Alert mb="sm" color={message.type === "error" ? "red" : "green"} role={message.type === "error" ? "alert" : "status"}>
            {message.text}
          </Alert>
        )}
        {view === "clear" ? (
          <Flex direction="column" gap="md">
            <Text>{t("This permanently deletes your saved game history and statistics from this device. Your current daily game progress will remain.")}</Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setView("stats")}>{t("Cancel")}</Button>
              <Button color="red" onClick={() => {
                try {
                  clear();
                  setView("stats");
                } catch (error) {
                  console.error("Could not clear Statle history", error);
                  setMessage({ type: "error", text: t("Could not delete history. Please try again.") });
                }
              }}>{t("Delete history")}</Button>
            </Group>
          </Flex>
        ) : view === "restore" ? (
          <Flex direction="column" gap="md">
            <Text>{t("Restoring replaces all saved game history on this browser. Current daily progress and settings are not included. Export your current history first if you want to keep it.")}</Text>
            <Text size="sm">{t("Games in backup:")} {backup?.length}</Text>
            <Group justify="flex-end">
              <Button variant="default" onClick={() => { setBackup(null); setView("stats"); }}>{t("Cancel")}</Button>
              <Button color="red" onClick={confirmRestore}>{t("Replace history")}</Button>
            </Group>
          </Flex>
        ) : (
          <Flex direction="column" gap="sm">
            <div className={classes.summary}>
              <StatCard label={t("Played")} value={userStats.played} language={language} />
              <StatCard label={t("Win rate")} value={userStats.played ? Math.round(userStats.winRate * 100) : null} suffix="%" language={language} />
              <StatCard label={t("Current streak")} value={userStats.currentStreak} language={language} />
              <StatCard label={t("Max streak")} value={userStats.maxStreak} language={language} />
            </div>
            <Text size="xs" c="dimmed">
              {t("Win rate is wins divided by games played. A streak counts consecutive local days won; a loss or missed day ends it.")}
            </Text>
            {history.length === 0 ? (
              <Card withBorder p="md">
                <Text fw={600}>{t("No games yet.")}</Text>
                <Text size="sm" c="dimmed">{t("Complete a daily game to see your stats here.")}</Text>
              </Card>
            ) : (
              <>
                <Card withBorder p="sm">
                  <Text fw={600} size="sm">{t("Countries You’ve Guessed Correctly")}</Text>
                  <Text size="sm" c="dimmed">{t("Unique countries won:")} {wonCountries.length}</Text>
                  {wonCountries.length === 0 ? (
                    <Text size="sm" mt="xs">{t("Win a game to start your map.")}</Text>
                  ) : (
                    <>
                      <WorldMap correctCodes={correctCodes} />
                      <Text size="xs" c="dimmed">{t("Green: won · Grey: not yet won")}</Text>
                      <details className={classes.countryList}>
                        <summary>{t("View countries won")}</summary>
                        <ul>
                          {wonCountries.map(([code, name]) => <li key={code}>{name}</li>)}
                        </ul>
                      </details>
                    </>
                  )}
                </Card>
                <Card withBorder p="sm">
                  <Text fw={600} size="sm">{t("Wins by number of guesses")}</Text>
                  {average === null ? (
                    <Text size="sm" c="dimmed" mt="xs">{t("Your wins will appear here.")}</Text>
                  ) : (
                    <>
                      <Text size="sm" c="dimmed">{t("Average guesses per win:")} {average}</Text>
                      <div className={classes.distribution} role="list">
                        {userStats.guessDistribution.map((count, i) => (
                          <div key={i} className={classes.distributionRow} role="listitem"
                            aria-label={t("{guesses} guesses: {wins} wins").replace("{guesses}", String(i + 1)).replace("{wins}", String(count))}>
                            <span aria-hidden="true">{i + 1}</span>
                            <div className={classes.barTrack} aria-hidden="true">
                              <div className={classes.barFill} style={{ width: `${(count / distMax) * 100}%` }} />
                            </div>
                            <span aria-hidden="true">{count}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </Card>
                <Card withBorder p="sm">
                  <Text fw={600} size="sm">{t("Recent games")}</Text>
                  <ul className={classes.history}>
                    {visibleGames.map((game, index) => (
                      <li key={`${game.date}-${game.finishedAt}-${index}`} className={classes.historyItem}>
                        <time dateTime={game.date}>{formatDate(game.date, language)}</time>
                        <strong>{getHistoryCountryName(game.countryCode, game.countryName, language)}</strong>
                        <span>{game.result === "won" ? `✅ ${t("Won")}` : `❌ ${t("Lost")}`}</span>
                        <span>{t("Guesses")}: {game.guessCount}</span>
                      </li>
                    ))}
                  </ul>
                  {recent.length > RECENT_LIMIT && (
                    <Button variant="subtle" size="xs" onClick={() => setShowAll((value) => !value)}>
                      {showAll ? t("Show less") : t("Show all games")}
                    </Button>
                  )}
                </Card>
              </>
            )}
            <Card withBorder p="sm">
              <Text fw={600} size="sm">{t("Your data")}</Text>
              <Text size="xs" c="dimmed" mt={4}>
                {t("History is stored in this browser, not synced. Clearing site data or ending private browsing can delete it.")}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                {t("Backups contain game history and guesses, not daily progress or settings.")}
              </Text>
              <Group gap="xs" mt="sm">
                <Button variant="default" size="xs" onClick={exportHistory}>{t("Export history")}</Button>
                <FileButton onChange={selectBackup} accept="application/json,.json" resetRef={fileResetRef}>
                  {(props) => <Button {...props} variant="default" size="xs">{t("Restore backup")}</Button>}
                </FileButton>
                <Button variant="subtle" color="red" size="xs" onClick={() => { setMessage(null); setView("clear"); }}>{t("Reset")}</Button>
              </Group>
            </Card>
          </Flex>
        )}
      </Modal>
      <ActionIcon onClick={open} size="lg" variant="default" aria-label={t("Open stats")}>
        <IconChartBar stroke={1.5} />
      </ActionIcon>
    </>
  );
}
