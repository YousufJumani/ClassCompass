import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'attendance:theme:v1';

const lightTheme = {
  mode: 'light',
  bg: '#f8fafc',
  bgSecondary: '#f1f5f9',
  card: '#fff',
  text: '#1e293b',
  textSecondary: '#64748b',
  textMuted: '#94a3b8',
  border: '#e2e8f0',
  primary: '#6366f1',
  primaryBg: '#f0f9ff',
  primaryLight: '#c7d2fe',
  success: '#10b981',
  successBg: '#d1fae5',
  danger: '#ef4444',
  dangerBg: '#fee2e2',
  warning: '#f59e0b',
  warningBg: '#fef3c7',
  purple: '#7c3aed',
  purpleBg: '#f3e8ff',
};

const darkTheme = {
  mode: 'dark',
  bg: '#0f172a',
  bgSecondary: '#1e293b',
  card: '#1e293b',
  text: '#f1f5f9',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  border: '#334155',
  primary: '#818cf8',
  primaryBg: '#1e1b4b',
  primaryLight: '#312e81',
  success: '#34d399',
  successBg: '#064e3b',
  danger: '#f87171',
  dangerBg: '#7f1d1d',
  warning: '#fbbf24',
  warningBg: '#78350f',
  purple: '#a78bfa',
  purpleBg: '#2e1065',
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(false);
  const theme = isDark ? darkTheme : lightTheme;

  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then(val => {
      if (val === 'dark') setIsDark(true);
    }).catch(() => {});
  }, []);

  const toggleTheme = () => {
    const newValue = !isDark;
    setIsDark(newValue);
    AsyncStorage.setItem(THEME_KEY, newValue ? 'dark' : 'light').catch(() => {});
  };

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
