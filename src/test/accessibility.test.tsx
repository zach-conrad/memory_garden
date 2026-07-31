import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, it, expect, beforeEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";
import { Blossom } from "../components/Blossom";
import type { Memory } from "../types/memory";

/**
 * Category 7: Accessibility.
 */

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  window.history.pushState({}, "", "/");
});

describe("Accessibility", () => {
  it("the landing page's entry button is keyboard-reachable and activatable", async () => {
    const signIn = vi.fn();
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: null,
      loading: false,
      signInWithGoogle: signIn,
      signOut: vi.fn(),
    });

    const user = userEvent.setup();
    render(<App />);

    await user.tab();
    expect(screen.getByRole("button", { name: /sign in with google to enter/i })).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("every field in the memory-planting form has an accessible label", async () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "test-user-id", email: "test@example.com" } as any,
      loading: false,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    });

    const user = userEvent.setup();
    render(<App />);

    const gardenEl = await screen.findByTestId("garden");
    await user.click(gardenEl);

    // getByLabelText throws if no accessible label resolves to the field,
    // so a passing assertion here is itself proof each field is labeled.
    expect(screen.getByLabelText(/^title$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/the memory/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/attach an image/i)).toBeInTheDocument();
  });

  it("a memory's attached image has descriptive alt text, not empty", () => {
    // Rendered directly: the local (no-Supabase) repo this test env falls
    // back to never converts an uploaded File into a URL string, so an
    // image never actually renders through the full app in this
    // environment (see store.ts's getPublicImageUrl) — that's a real repo
    // limitation, not something to test around here. A memory with a
    // string image URL, as Supabase would provide it, is what Blossom
    // actually receives in production.
    const memory: Memory = {
      id: "m1",
      title: "Sunset",
      body: "Orange sky over the hills.",
      author: "Anonymous",
      x: 0,
      y: 0,
      createdAt: new Date().toISOString(),
      isShared: true,
      image: "https://example.com/sunset.png",
    };

    render(<Blossom memory={memory} onOpen={() => {}} />);

    const img = screen.getByRole("button", { name: /open memory: sunset/i }).querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("alt")).toMatch(/sunset/i);
  });

  it("key controls (view tabs, account menu) have clear accessible names", async () => {
    vi.spyOn(AuthContextModule, "useAuth").mockReturnValue({
      user: { id: "test-user-id", email: "test@example.com" } as any,
      loading: false,
      signInWithGoogle: vi.fn(),
      signOut: vi.fn(),
    });

    render(<App />);
    await screen.findByTestId("garden");

    expect(screen.getByRole("tab", { name: /my garden/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /shared garden/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /account menu/i })).toBeInTheDocument();
  });
});
