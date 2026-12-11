import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import {
  applyGlassMode,
  getGlassMode,
  readGlassEnvironment,
  readGlassOverride,
} from './utils/glassMode.js';
import { initPointerGlow } from './utils/pointerGlow.js';

// Resolve the glass mode before the first paint so no surface flashes at the wrong fidelity.
let glassStorage = null;
try {
  glassStorage = window.sessionStorage;
} catch {
  glassStorage = null;
}

applyGlassMode(readGlassOverride(window.location.search, glassStorage) || getGlassMode(readGlassEnvironment()));
initPointerGlow();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
