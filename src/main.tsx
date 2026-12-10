import { createRoot } from 'react-dom/client';

// Import polyfills first
import './lib/polyfills.ts';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import App from './App.tsx';
import './index.css';
import { TV_MODE } from './lib/tvMode';

import '@fontsource/vt323';

// TV mode (?tv=1): no mouse cursor and a big focus ring, see index.css
if (TV_MODE) document.documentElement.classList.add('tv-mode');

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
