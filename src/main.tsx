import React from 'react';
import ReactDOM from 'react-dom/client';
import { GameProviders } from '@joewdavies/minigame-kit';
import App from './App.tsx';
import './App.css';
import { game } from './game';
import { translations } from './i18n/translations';
import { dedupeStatleHistoryV1 } from './services/migrations';

dedupeStatleHistoryV1();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GameProviders config={game} translations={translations}>
      <App />
    </GameProviders>
  </React.StrictMode>,
);
