import { ActionIcon, Box, Flex, Menu, Tooltip } from "@mantine/core";
import { IconLanguage } from "@tabler/icons-react";
import { Logo } from "./logo";
import { ModeToggle } from "./mode-toggle";
import { UserStats } from "./user-stats";
import { About } from "./about";
import { useLanguage } from "../../hooks/useLanguage";
import { useChristmas } from "../../hooks/useChristmas";

export function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const { christmas } = useChristmas();
  const languages = [
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
    { code: 'fr', label: 'Français' },
    { code: 'de', label: 'Deutsch' },
  ] as const;

  return (
    <Box
      w="100%"
      className={christmas ? "statle-navbar christmas-navbar" : "statle-navbar"}
      style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 1fr) auto minmax(0, 1fr)',
        alignItems: 'center',
      }}
    >
      <Flex gap={8} justify="flex-start">
        <About />
        <UserStats />
      </Flex>
      <Logo />
      <Flex gap={8} justify="flex-end">
        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <Tooltip label={t("Change language")} withArrow>
              <ActionIcon
                size="lg"
                variant="default"
                aria-label={t("Change language")}
              >
                <IconLanguage stroke={1.5} />
              </ActionIcon>
            </Tooltip>
          </Menu.Target>
          <Menu.Dropdown>
            {languages.map(({ code, label }) => (
              <Menu.Item
                key={code}
                onClick={() => setLanguage(code)}
                rightSection={language === code ? "✓" : null}
                aria-current={language === code ? "true" : undefined}
              >
                {label}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
        <ModeToggle />
      </Flex>
    </Box>
  );
}
