import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import App from "@/App";
import { DEMO_MODE } from "@/lib/config";
import { LOCAL_STORAGE_KEY } from "@/lib/session-store/local";
import { SAMPLES } from "@/data/samples";

const go = (path: string) => window.history.pushState({}, "", path);

describe("the app in demo mode (VITE_AUTH_ENABLED off)", () => {
  beforeEach(() => { localStorage.clear(); go("/"); });
  afterEach(() => cleanup());

  it("is in demo mode by default", () => {
    expect(DEMO_MODE).toBe(true);
  });

  it("opens straight into the demo: no sign-in screen, a clear start, a Demo badge and the notice", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { level: 1, name: /decide what to build first/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try the demo/i })).toBeInTheDocument();
    expect(screen.getByText("Demo")).toBeInTheDocument();
    expect(screen.getByText(/this is a demo: your work stays in this browser; ai suggestions are limited/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /start over/i })).toBeInTheDocument();
    for (const s of SAMPLES) expect(screen.getByText(s.label)).toBeInTheDocument();
    expect(screen.queryByText(/sign in|sign up|log in|password|sign out/i)).toBeNull();
  });

  it("/auth and /reset-password open the demo instead", async () => {
    for (const path of ["/auth", "/reset-password"]) {
      cleanup();
      go(path);
      render(<App />);
      expect(await screen.findByRole("button", { name: /try the demo/i })).toBeInTheDocument();
      expect(window.location.pathname).toBe("/");
    }
  });

  it("an example runs with no AI and the session is saved in this browser", async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: new RegExp(SAMPLES[0].label, "i") }));
    expect(await screen.findByText(SAMPLES[0].lanes[0].targetUser)).toBeInTheDocument();
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) ?? "{}");
      expect(saved.sessions?.[0]?.idea).toBe(SAMPLES[0].idea);
      expect(saved.sessions?.[0]?.current_step).toBe("lane-generation");
    });
    fireEvent.click(screen.getByRole("button", { name: /evaluate tradeoffs/i }));
    expect(await screen.findByRole("heading", { level: 1, name: /compare the tradeoffs/i })).toBeInTheDocument();
  });

  it("Start over returns to the start", async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: /try the demo/i }));
    expect(await screen.findByLabelText(/your idea in one sentence/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^start over$/i }));
    expect(await screen.findByRole("button", { name: /try the demo/i })).toBeInTheDocument();
  });
});
