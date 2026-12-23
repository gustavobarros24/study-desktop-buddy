import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MenuApp } from './MenuApp';
import './menu.css';
import { createSettingsClient } from './settings/settingsClient';
import { SettingsProvider } from './settings/SettingsContext';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element');

const settingsClient = createSettingsClient(window.menuApi.settings);

createRoot(root).render(
  <StrictMode>
    <SettingsProvider client={settingsClient}>
      <MenuApp api={window.menuApi} />
    </SettingsProvider>
  </StrictMode>,
);
