import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import * as UserRoleModule from "../hooks/useUserRole";

/**
 * Category 1: Home page.
 *
 * "Home page" here means whichever screen App renders at "/" for the
 * current auth state — the Landing page when signed out, the Garden
 * when signed in. There's no separate marketing homepage.
 */

function mockAuth(user: { id: string; email: string } | null) {
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: user as any,
    loading: false,
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
  });
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

describe("Home page", () => {
  it("loads without throwing and shows the landing page when signed out", () => {
    mockAuth(null);
    expect(() => render(<App />)).not.toThrow();
    expect(screen.getByText(/memory gardens/i)).toBeInTheDocument();
  });

  it("shows the main title, sub-copy, and entry button on the landing page", () => {
    mockAuth(null);
    render(<App />);

    expect(screen.getByRole("heading", { name: /memories aren.t filed/i })).toBeInTheDocument();
    expect(screen.getByText(/wander a shared garden/i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in with google to enter/i }),
    ).toBeInTheDocument();
  });

  it("shows the garden's navigation (name, view tabs, count, account menu) when signed in", async () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    render(<App />);

    await screen.findByTestId("garden");
    expect(screen.getByText("Memory Gardens")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /my garden/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /shared garden/i })).toBeInTheDocument();
    expect(screen.getByText(/0 memories/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /account menu/i })).toBeInTheDocument();
  });

  it("the account menu's admin/tests links point to the correct pages when visible", async () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    vi.spyOn(UserRoleModule, "useUserRole").mockReturnValue({
      role: "admin",
      isAdmin: true,
      canAccessTests: true,
      loading: false,
    });
    const user = userEvent.setup();
    render(<App />);

    await screen.findByTestId("garden");
    await user.click(screen.getByRole("button", { name: /account menu/i }));

    expect(screen.getByRole("menuitem", { name: /admin menu/i })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("menuitem", { name: /tests menu/i })).toHaveAttribute("href", "/tests");
  });

  it("the restricted-access screen's link back to the garden points at \"/\"", () => {
    mockAuth({ id: "test-user-id", email: "test@example.com" });
    vi.spyOn(UserRoleModule, "useUserRole").mockReturnValue({
      role: null,
      isAdmin: false,
      canAccessTests: false,
      loading: false,
    });
    window.history.pushState({}, "", "/admin");
    render(<App />);

    expect(screen.getByRole("link", { name: /back to the garden/i })).toHaveAttribute("href", "/");
  });
});
