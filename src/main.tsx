import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import {
  applyBrandTheme,
  applyColorMode,
  getStoredColorMode,
  getStoredThemeColor,
} from '@/shared/utils/cn';

applyBrandTheme(getStoredThemeColor());
applyColorMode(getStoredColorMode());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
