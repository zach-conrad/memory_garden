import { render, screen } from "@testing-library/react";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import App from "../App";
import * as AuthContextModule from "../context/AuthContext";

/**
 * Category 6: Mobile and desktop layout.
 *
 * jsdom (this test environment) does not perform real CSS layout — it has
 * no visual box model, so it cannot tell you whether text overlaps,
 * whether a button is comfortably tappable, or whether an image visually
 * resizes correctly. Those need a real rendering engine: either manual QA
 * or an automated visual/E2E tool like Playwright. What's verified here is
 * the one thing a unit test honestly can verify: the app renders without
 * throwing at each breakpoint's viewport size (Garden.tsx reads
 * window.innerWidth/innerHeight to size and center the world on mount).
 */

const originalInnerWidth = window.innerWidth;
const originalInnerHeight = window.innerHeight;

function setViewport(width: number, height: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: height });
  window.dispatchEvent(new Event("resize"));
}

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

afterEach(() => {
  setViewport(originalInnerWidth, originalInnerHeight);
});

describe("Mobile and desktop layout", () => {
  it("renders without error at a mobile viewport size (375x812)", async () => {
    setViewport(375, 812);
    expect(() => render(<App />)).not.toThrow();
    await screen.findByTestId("garden");
  });

  it("renders without error at a tablet viewport size (768x1024)", async () => {
    setViewport(768, 1024);
    expect(() => render(<App />)).not.toThrow();
    await screen.findByTestId("garden");
  });

  it("renders without error at a desktop viewport size (1440x900)", async () => {
    setViewport(1440, 900);
    expect(() => render(<App />)).not.toThrow();
    await screen.findByTestId("garden");
  });
});
