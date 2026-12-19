import { afterEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@/lib/theme";
import { readTheme, resolveDark, useTheme } from "@/lib/theme-core";
import { ThemeToggle } from "@/components/ThemeToggle";

afterEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("theme", () => {
  it("resolves light, dark and system choices", () => {
    expect(resolveDark("light", true)).toBe(false);
    expect(resolveDark("dark", false)).toBe(true);
    expect(resolveDark("system", true)).toBe(true);
    expect(resolveDark("system", false)).toBe(false);
  });

  it("falls back to system for missing or garbage saved values", () => {
    expect(readTheme()).toBe("system");
    localStorage.setItem("mvp-clarity-theme", "purple");
    expect(readTheme()).toBe("system");
    localStorage.setItem("mvp-clarity-theme", "dark");
    expect(readTheme()).toBe("dark");
  });

  it("the toggle switches the html class, the label and the saved choice", () => {
    render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
    const btn = screen.getByRole("button", { name: "Switch to dark theme" });
    fireEvent.click(btn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("mvp-clarity-theme")).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(localStorage.getItem("mvp-clarity-theme")).toBe("light");
  });

  it("starts dark when dark was saved", () => {
    localStorage.setItem("mvp-clarity-theme", "dark");
    function Probe() { return <span>{useTheme().isDark ? "dark" : "light"}</span>; }
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByText("dark")).toBeInTheDocument();
    act(() => {});
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });
});
