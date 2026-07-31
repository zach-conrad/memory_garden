import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";

/**
 * Category 2: User account.
 *
 * This app only supports Google OAuth (see AuthContext.tsx) — there is no
 * email/password signup, login, or "invalid credentials" flow anywhere in
 * the codebase, so those specific cases aren't testable and are skipped
 * rather than faked. What's covered instead is the sign-in entry point and
 * sign-out, which are the account actions that actually exist.
 */

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

describe("User account", () => {
  it("starts Google sign-in when the landing page's entry button is clicked", async () => {
    const signInWithGoogle = vi.fn();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: null,
      loading: false,
      signInWithGoogle,
      signOut: vi.fn(),
    });

    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole("button", { name: /sign in with google to enter/i }));

    expect(signInWithGoogle).toHaveBeenCalledTimes(1);
  });

  it("signs the user out from the account menu", async () => {
    const signOut = vi.fn();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "test-user-id", email: "test@example.com" } as any,
      loading: false,
      signInWithGoogle: vi.fn(),
      signOut,
    });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByTestId("garden");
    await user.click(screen.getByRole("button", { name: /account menu/i }));
    await user.click(screen.getByRole("menuitem", { name: /sign out/i }));

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  // Account creation, email/password login, and invalid-login-credentials
  // are not covered here: this app has no such flow to test (see file
  // header comment above).
});
