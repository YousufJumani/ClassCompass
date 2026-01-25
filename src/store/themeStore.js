import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const THEME_KEY = 'attendance:theme:v1';

const lightTheme = {
  mode: 'light',
  bg: '#ffffff',
  bgSecondary: '#f7f9f9',
  card: '#ffffff',
  text: '#0f1419',
  textSecondary: '#536471',
  textMuted: '#8b98a5',
  border: '#eff3f4',
  primary: '#1d9bf0',
  primaryBg: '#e8f5fd',
  primaryLight: '#cce8fb',
  success: '#00ba7c',
  successBg: '#e6f7f1',
  danger: '#f4212e',
  dangerBg: '#fde8e9',
  warning: '#ffad1f',
  warningBg: '#fff8e6',
  purple: '#7856ff',
  purpleBg: '#f0ecff',
  // Tab bar specific
  tabBar: '#ffffff',
  tabBorder: '#eff3f4',
};

// Twitter/Spotify style dark theme - true blacks with subtle accents
const darkTheme = {
  mode: 'dark',
  bg: '#000000',
  bgSecondary: '#0a0a0a',
  card: '#121212',
  text: '#e7e9ea',
  textSecondary: '#8b98a5',
  textMuted: '#536471',
  border: '#2f3336',
  primary: '#1d9bf0',
  primaryBg: '#031018',
  primaryLight: '#1a8cd8',
  success: '#00ba7c',
  successBg: '#001a0f',
  danger: '#f4212e',
  dangerBg: '#1a0507',
  warning: '#ffad1f',
  warningBg: '#1a1200',
  purple: '#7856ff',
  purpleBg: '#0f0a1a',
  // Tab bar specific
  tabBar: '#000000',
  tabBorder: '#2f3336',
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
