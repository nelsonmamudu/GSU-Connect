import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import { applyDisplayPrefs } from '../../src/lib/displayPrefs';
import { SettingsView } from '../../src/components/SettingsView';
import { ToastProvider } from '../../src/components/system/Toast';

applyDisplayPrefs();

const me = {
  uid: 'fixture-a',
  fullName: 'Amina Bello',
  role: 'student',
  status: 'approved',
  level: '200',
  department: 'Environmental Management',
  blockedUsers: [],
};

function Fixture() {
  const [themePref, setThemePref] = useState('light');
  const [theme, setTheme] = useState('light');
  return (
    <main className="mx-auto max-w-[480px] p-4">
      <div data-testid="glass-probe" className="glass mb-3 rounded-full p-2">
        Probe
      </div>
      <div data-testid="glass-strong-probe" className="glass-strong mb-3 rounded-full p-2">
        Strong probe
      </div>
      <div data-testid="glass-bar-probe" className="glass-bar mb-3 rounded-full p-2">
        Bar probe
      </div>
      <SettingsView
        page="appearance"
        currentUser={me}
        theme={theme}
        themePreference={themePref}
        onSelectTheme={(p) => {
          setThemePref(p);
          const d = p === 'dark';
          setTheme(d ? 'dark' : 'light');
          document.documentElement.classList.toggle('dark', d);
        }}
        onToggleTheme={() => {
          const next = theme === 'dark' ? 'light' : 'dark';
          setTheme(next);
          setThemePref(next);
          document.documentElement.classList.toggle('dark', next === 'dark');
        }}
        onNavigate={() => {}}
      />
    </main>
  );
}

createRoot(document.getElementById('root')).render(<ToastProvider><Fixture /></ToastProvider>);
