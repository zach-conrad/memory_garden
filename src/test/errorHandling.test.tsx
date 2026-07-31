import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import { repo } from "../lib/store";

/**
 * Category 8: Error handling.
 *
 * This app has no direct network/fetch calls of its own to intercept —
 * everything goes through the repo layer (src/lib/store.ts). A dropped
 * connection or a failed API request both surface the same way here: a
 * rejected repo call. Mocking repo.list/repo.add to reject is this app's
 * accurate equivalent of "the request failed," and lets us verify the
 * user sees a real error message rather than a blank screen or a crash.
 */

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: { id: "test-user-id", email: "test@example.com" } as any,
    loading: false,
    signInWithGoogle: vi.fn(),
    signOut: vi.fn(),
  });
});

describe("Error handling", () => {
  it("shows a friendly error, not a blank page, when loading memories fails", async () => {
    vi.spyOn(repo, "list").mockRejectedValueOnce(new Error("network unreachable"));

    render(<App />);

    expect(
      await screen.findByText(/the garden could not be loaded\. refresh to try again\./i),
    ).toBeInTheDocument();
    // The rest of the UI is still there — this isn't a blank page.
    expect(screen.getByTestId("garden")).toBeInTheDocument();
    expect(screen.getByText("Memory Gardens")).toBeInTheDocument();
  });

  it("shows a friendly error, not a blank page, when saving a memory fails", async () => {
    vi.spyOn(repo, "add").mockRejectedValueOnce(new Error("network unreachable"));

    const user = userEvent.setup();
    render(<App />);

    const gardenEl = await screen.findByTestId("garden");
    await user.click(gardenEl);
    await user.type(screen.getByLabelText(/title/i), "Lost connection");
    await user.type(screen.getByLabelText(/the memory/i), "This one shouldn't save.");
    await user.click(screen.getByRole("button", { name: /plant memory/i }));

    expect(
      await screen.findByText(/the memory could not be planted\. try again\./i),
    ).toBeInTheDocument();
    // No blossom was planted, and the form is still usable (not disabled forever).
    expect(screen.queryByRole("button", { name: /open memory:/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /plant memory/i })).not.toBeDisabled();
  });
});
