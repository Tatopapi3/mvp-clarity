import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { THEME_KEY, ThemeContext, readTheme, resolveDark, systemPrefersDark, type ThemeChoice } from "./theme-core";

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(readTheme);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const on = () => setSystemDark(mq.matches);
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, []);

  const isDark = resolveDark(choice, systemDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const setChoice = useCallback((c: ThemeChoice) => {
    setChoiceState(c);
    try { localStorage.setItem(THEME_KEY, c); } catch { /* private mode */ }
  }, []);

  const toggle = useCallback(() => setChoice(isDark ? "light" : "dark"), [isDark, setChoice]);

  const value = useMemo(() => ({ choice, isDark, setChoice, toggle }), [choice, isDark, setChoice, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
