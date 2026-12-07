import { createContext, useContext, useEffect, useState } from 'react';
import { notifications } from '@mantine/notifications';
import { isChristmas } from '../helpers/isChristmas';
import { useLanguage } from './useLanguage';

const STORAGE_KEY = 'statle:christmas-decorations';

type ChristmasContextValue = {
  inSeason: boolean;
  christmas: boolean;
  setDecorations: (enabled: boolean) => void;
};

const ChristmasContext = createContext<ChristmasContextValue | undefined>(undefined);

export function ChristmasProvider({ children }: { children: React.ReactNode }) {
  const { t } = useLanguage();
  const [initial] = useState(() => {
    try {
      return { enabled: localStorage.getItem(STORAGE_KEY) !== 'off', error: false };
    } catch (error) {
      console.error('Could not read Christmas decorations preference', error);
      return { enabled: false, error: true };
    }
  });
  const [enabled, setEnabled] = useState(initial.enabled);
  const inSeason = isChristmas();

  useEffect(() => {
    if (initial.error) notifications.show({ color: 'red', message: t('Could not read Christmas decoration settings.') });
  // The initial read error only needs to be reported once.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== localStorage) return;
      if (event.key === STORAGE_KEY || event.key === null) {
        setEnabled(event.key === null || event.newValue !== 'off');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const setDecorations = (next: boolean) => {
    try {
      localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
      setEnabled(next);
    } catch (error) {
      console.error('Could not save Christmas decorations preference', error);
      notifications.show({ color: 'red', message: t('Could not save Christmas decoration settings.') });
    }
  };

  return (
    <ChristmasContext.Provider value={{ inSeason, christmas: inSeason && enabled, setDecorations }}>
      {children}
    </ChristmasContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useChristmas() {
  const context = useContext(ChristmasContext);
  if (!context) throw new Error('useChristmas must be used within a ChristmasProvider');
  return context;
}
