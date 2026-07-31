import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import { repo } from "../lib/store";
import type { Memory } from "../types/memory";

/**
 * Category 4: Form validation.
 *
 * Covers the memory-planting form, the only user-input form in the app.
 * There's no date or email field anywhere to validate, so those two
 * specific cases are skipped rather than tested against fields that don't
 * exist.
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

async function openPlantForm() {
  const user = userEvent.setup();
  render(<App />);
  const gardenEl = await screen.findByTestId("garden");
  await user.click(gardenEl);
  return user;
}

describe("Form validation", () => {
  it("rejects submitting with a missing title/story and shows a clear error", async () => {
    const user = await openPlantForm();

    await user.click(screen.getByRole("button", { name: /plant memory/i }));

    expect(
      screen.getByText(/a memory needs at least a title and a story/i),
    ).toBeInTheDocument();
    // Nothing was planted.
    expect(screen.queryByRole("button", { name: /open memory:/i })).not.toBeInTheDocument();
  });

  it("rejects an invalid image file type with a clear error", async () => {
    await openPlantForm();

    // userEvent.upload() filters by the input's `accept` attribute, same
    // as a real file picker would — it won't even attempt to select a
    // .txt file here. Firing the change event directly is how a
    // mismatched file reaches the input in practice (e.g. drag-and-drop,
    // which doesn't respect `accept`), and is what actually exercises the
    // component's own validation.
    const input = screen.getByLabelText(/attach an image/i) as HTMLInputElement;
    const badFile = new File(["not an image"], "notes.txt", { type: "text/plain" });
    Object.defineProperty(input, "files", { value: [badFile], configurable: true });
    fireEvent.change(input);

    expect(screen.getByText(/images must be a jpg or png file/i)).toBeInTheDocument();
  });

  it("rejects an oversized image file with a clear error", async () => {
    const user = await openPlantForm();

    const big = new Uint8Array(6 * 1024 * 1024); // 6MB, over the 5MB limit
    const bigFile = new File([big], "huge.png", { type: "image/png" });
    await user.upload(screen.getByLabelText(/attach an image/i), bigFile);

    expect(screen.getByText(/images must be 5mb or smaller/i)).toBeInTheDocument();
  });

  it("disables the submit button while saving to prevent a duplicate submission", async () => {
    // The local repo's save resolves near-instantly, which would make the
    // in-flight "saving" state disappear before we could ever observe it.
    // Holding the save open with a controllable promise is what lets this
    // test actually see — and click against — that in-flight state.
    let resolveAdd!: (memory: Memory) => void;
    const addSpy = vi.spyOn(repo, "add").mockReturnValue(
      new Promise((resolve) => {
        resolveAdd = resolve;
      }),
    );

    const user = await openPlantForm();
    await user.type(screen.getByLabelText(/title/i), "One and only");
    await user.type(screen.getByLabelText(/the memory/i), "Just this once.");

    const submitBtn = screen.getByRole("button", { name: /plant memory/i });
    await user.click(submitBtn);

    const savingBtn = await screen.findByRole("button", { name: /planting…/i });
    expect(savingBtn).toBeDisabled();

    // A disabled button can't be clicked again by a real user; confirm it
    // truly didn't register a second submission while saving was in flight.
    await user.click(savingBtn);
    expect(addSpy).toHaveBeenCalledTimes(1);

    resolveAdd({
      id: "m1",
      title: "One and only",
      body: "Just this once.",
      author: "Anonymous",
      x: 0,
      y: 0,
      createdAt: new Date().toISOString(),
      isShared: true,
      image: null,
    });

    await screen.findByRole("button", { name: /open memory: one and only/i });
    expect(addSpy).toHaveBeenCalledTimes(1);
  });

  // Invalid dates and invalid emails aren't covered here: the memory form
  // has no date field, and no form in this app collects an email address.
});
