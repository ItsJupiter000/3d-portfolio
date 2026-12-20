import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';

// Signs and map labels are painted into canvases, so load the fonts first (never wait more than 1.5 s).
const fontsReady = Promise.all([
  document.fonts.load("700 64px 'Bricolage Grotesque Variable'"),
  document.fonts.load("600 32px 'Plus Jakarta Sans Variable'"),
]);
Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
