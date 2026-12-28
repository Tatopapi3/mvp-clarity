import { describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

// With VITE_AUTH_ENABLED on, the app behaves like before the demo: a signed-out visitor sees the sign-in screen.
vi.mock("@/lib/config", () => ({ AUTH_ENABLED: true, DEMO_MODE: false, parseAuthFlag: () => true }));
vi.mock("@/contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: null, session: null, loading: false, signIn: vi.fn(), signUp: vi.fn(), signOut: vi.fn() }),
}));

import App from "@/App";

describe("the app with accounts switched on", () => {
  it("shows sign-in, not the demo", async () => {
    window.history.pushState({}, "", "/");
    render(<App />);
    expect(await screen.findByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /try the demo/i })).toBeNull();
    expect(screen.queryByText("Demo")).toBeNull();
    cleanup();
  });
});
