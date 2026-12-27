'use client';
import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [theme, setTheme] = useState('dark');
  useEffect(() => setTheme(document.documentElement.dataset.theme || 'dark'), []);
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <button className="small theme" onClick={() => {
      document.documentElement.dataset.theme = next;
      localStorage.setItem('theme', next);
      setTheme(next);
    }}>
      {next === 'light' ? 'Light' : 'Dark'} theme
    </button>
  );
}
