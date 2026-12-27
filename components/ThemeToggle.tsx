'use client';
import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState('dark');
  useEffect(() => setTheme(document.documentElement.dataset.theme || 'dark'), []);
  return (
    <button className="switch" role="switch" aria-checked={theme === 'dark'} aria-label="Dark theme" title="Dark theme on or off"
      onClick={() => {
        const next = theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        localStorage.setItem('theme', next);
        setTheme(next);
      }}>
      <span aria-hidden="true">☀</span><span aria-hidden="true">☾</span><i />
    </button>
  );
}
