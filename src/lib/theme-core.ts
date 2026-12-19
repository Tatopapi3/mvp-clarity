import { createContext, useContext } from "react";

export type ThemeChoice = "light" | "dark" | "system";
export const THEME_KEY = "mvp-clarity-theme";

export const systemPrefersDark = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export function readTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" || v === "system" ? v : "system";
  } catch {
    return "system";
  }
}

export const resolveDark = (choice: ThemeChoice, systemDark: boolean) => choice === "dark" || (choice === "system" && systemDark);

export interface ThemeContextValue {
  choice: ThemeChoice;
  isDark: boolean;
  setChoice: (c: ThemeChoice) => void;
  /** Flip between light and dark (leaves "system" the first time it is used). */
  toggle: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
