'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

interface AccessibilityContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  largeText: boolean;
  setLargeText: (enabled: boolean) => void;
  toggleLargeText: () => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  toggleHighContrast: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | undefined>(undefined);

export function ThemeAccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('sanidhyam-theme');
      const savedLargeText = localStorage.getItem('sanidhyam-large-text') === 'true';
      const savedHighContrast = localStorage.getItem('sanidhyam-high-contrast') === 'true';
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setTheme(savedTheme);
      }
      setLargeText(savedLargeText);
      setHighContrast(savedHighContrast);
    } catch {
      // Ignore storage access errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', highContrast ? 'light' : theme);
    root.setAttribute('data-contrast', highContrast ? 'high' : 'normal');
    root.setAttribute('data-large-text', largeText ? 'true' : 'false');
    try {
      localStorage.setItem('sanidhyam-theme', theme);
      localStorage.setItem('sanidhyam-large-text', String(largeText));
      localStorage.setItem('sanidhyam-high-contrast', String(highContrast));
    } catch {
      // Ignore storage write errors
    }
  }, [theme, largeText, highContrast, hydrated]);

  const toggleTheme = useCallback(() => {
    setHighContrast(false);
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const toggleLargeText = useCallback(() => setLargeText((prev) => !prev), []);
  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      if (next) setTheme('light');
      return next;
    });
  }, []);

  return (
    <AccessibilityContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        largeText,
        setLargeText,
        toggleLargeText,
        highContrast,
        setHighContrast,
        toggleHighContrast,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useAccessibility must be used within ThemeAccessibilityProvider');
  }
  return ctx;
}
