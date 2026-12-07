/* eslint-disable react-refresh/only-export-components */
import {
  GameConfigContext,
  LanguageProvider as KitLanguageProvider,
} from '@joewdavies/minigame-kit';
import { game } from '../game';
import { translations } from '../i18n/translations';

export { useLanguage } from '@joewdavies/minigame-kit';

/** Statle's configuration and strings, as the app root provides them. */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  return (
    <GameConfigContext.Provider value={game}>
      <KitLanguageProvider game={game.id} translations={translations}>
        {children}
      </KitLanguageProvider>
    </GameConfigContext.Provider>
  );
}
