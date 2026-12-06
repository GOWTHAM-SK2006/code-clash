import React, { createContext, useContext, useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'cc_theme';
const ThemeContext = createContext({
  theme: 'dark',
  isLight: false,
  setTheme: () => {},
});

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(getInitialTheme);

  const applyTheme = (nextTheme) => {
    const valid = nextTheme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', valid);
    document.documentElement.style.colorScheme = valid;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, valid);
    } catch {}
  };

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setTheme = (nextTheme) => {
    const valid = nextTheme === 'light' ? 'light' : 'dark';
    applyTheme(valid);
    setThemeState(valid);
  };

  return (
    <ThemeContext.Provider value={{ theme, isLight: theme === 'light', setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

