// Bundled with the app so text renders offline and nothing is requested from Google Fonts.
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
// Titles only, in a single weight.
import '@fontsource/fredoka/600.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { createAppDependencies } from './appDependencies';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Missing #root element in index.html');
}

// The service worker keeps the app shell, fonts and viewed map tiles for offline use,
// and updates itself in the background when a new version is published.
void registerSW({ immediate: true });

createRoot(rootElement).render(
  <StrictMode>
    <App dependencies={createAppDependencies()} />
  </StrictMode>,
);
