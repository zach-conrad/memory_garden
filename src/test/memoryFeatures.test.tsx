import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";

/**
 * Category 3: Garden/memory features.
 *
 * This app's "memory" has title, story (body), author, and an optional
 * image — there's no date field (createdAt is set automatically) and no
 * edit or self-service delete feature exists anywhere in the codebase, so
 * those specific cases are skipped rather than tested against behavior
 * that doesn't exist.
 */

function mockSignedIn() {
  vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
    user: { id: "test-user-id", email: "test@example.com" } as any,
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

describe("Garden/memory features", () => {
  it("creates a new memory with title, story, and author, and saves it", async () => {
    mockSignedIn();
    const user = userEvent.setup();
    render(<App />);

    const gardenEl = await screen.findByTestId("garden");
    await user.click(gardenEl);

    await user.type(screen.getByLabelText(/title/i), "Rose Garden");
    await user.type(screen.getByLabelText(/the memory/i), "Planted by the gate.");
    await user.type(screen.getByLabelText(/your name/i), "Casey");
    await user.click(screen.getByRole("button", { name: /plant memory/i }));

    expect(
      await screen.findByRole("button", { name: /open memory: rose garden/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/1 memory/i)).toBeInTheDocument();
  });

  it("attaches an image to a new memory", async () => {
    mockSignedIn();
    const user = userEvent.setup();
    render(<App />);

    const gardenEl = await screen.findByTestId("garden");
    await user.click(gardenEl);

    await user.type(screen.getByLabelText(/title/i), "Beach day");
    await user.type(screen.getByLabelText(/the memory/i), "Sand between our toes.");

    const file = new File(["fake-image-bytes"], "beach.png", { type: "image/png" });
    await user.upload(screen.getByLabelText(/attach an image/i), file);

    // No validation error, and the file input reflects the attached file.
    expect(screen.queryByText(/must be a jpg or png/i)).not.toBeInTheDocument();
    expect((screen.getByLabelText(/attach an image/i) as HTMLInputElement).files?.[0]?.name).toBe(
      "beach.png",
    );

    await user.click(screen.getByRole("button", { name: /plant memory/i }));
    expect(
      await screen.findByRole("button", { name: /open memory: beach day/i }),
    ).toBeInTheDocument();
  });

  it("keeps a saved memory visible after the app remounts (simulated refresh)", async () => {
    mockSignedIn();
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const gardenEl = await screen.findByTestId("garden");
    await user.click(gardenEl);
    await user.type(screen.getByLabelText(/title/i), "Coast drive");
    await user.type(screen.getByLabelText(/the memory/i), "Windows down, radio up.");
    await user.click(screen.getByRole("button", { name: /plant memory/i }));
    await screen.findByRole("button", { name: /open memory: coast drive/i });

    // Simulate a page refresh: tear down and re-render the whole app.
    // Local storage (this test env's repo) isn't cleared between these
    // two renders, matching what a real reload does to persisted data.
    unmount();
    cleanup();
    render(<App />);

    expect(
      await screen.findByRole("button", { name: /open memory: coast drive/i }),
    ).toBeInTheDocument();
  });

  // Editing an existing memory and deleting your own memory aren't covered
  // here: no such feature exists for a regular user in this app today
  // (delete exists only in the admin panel, for any user's memories).
});
