import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import { SetPasswordScreen } from '../../src/components/AuthScreen';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SetPasswordScreen onComplete={() => undefined} />
  </React.StrictMode>,
);
