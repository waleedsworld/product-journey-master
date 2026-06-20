import { describe, it, expect } from "vitest";
import {
  hexToHSL,
  isColorTooLight,
  getContrastingTextColor,
  ensureColorContrast,
} from "./colorUtils";

describe("hexToHSL", () => {
  it("converts pure white to full lightness", () => {
    expect(hexToHSL("#ffffff")).toEqual({ h: 0, s: 0, l: 100 });
  });

  it("converts pure black to zero lightness", () => {
    expect(hexToHSL("#000000")).toEqual({ h: 0, s: 0, l: 0 });
  });

  it("accepts hex without a leading hash", () => {
    expect(hexToHSL("ffffff")).toEqual({ h: 0, s: 0, l: 100 });
  });

  it("is case-insensitive", () => {
    expect(hexToHSL("#FFFFFF")).toEqual(hexToHSL("#ffffff"));
  });

  it("computes the correct hue for pure red", () => {
    const hsl = hexToHSL("#ff0000");
    expect(hsl.h).toBe(0);
    expect(hsl.s).toBe(100);
    expect(hsl.l).toBe(50);
  });

  it("computes the correct hue for pure green", () => {
    expect(hexToHSL("#00ff00").h).toBe(120);
  });

  it("computes the correct hue for pure blue", () => {
    expect(hexToHSL("#0000ff").h).toBe(240);
  });

  it("handles the brand blue (#2563eb)", () => {
    const hsl = hexToHSL("#2563eb");
    // ~221deg, high saturation, mid lightness
    expect(hsl.h).toBeGreaterThan(210);
    expect(hsl.h).toBeLessThan(230);
    expect(hsl.s).toBeGreaterThan(70);
  });

  it("returns a zeroed result for invalid input", () => {
    expect(hexToHSL("not-a-color")).toEqual({ h: 0, s: 0, l: 0 });
    expect(hexToHSL("#fff")).toEqual({ h: 0, s: 0, l: 0 });
    expect(hexToHSL("")).toEqual({ h: 0, s: 0, l: 0 });
  });
});

describe("isColorTooLight", () => {
  it("flags white as too light", () => {
    expect(isColorTooLight("#ffffff")).toBe(true);
  });

  it("does not flag black", () => {
    expect(isColorTooLight("#000000")).toBe(false);
  });

  it("does not flag a mid-tone blue", () => {
    expect(isColorTooLight("#2563eb")).toBe(false);
  });

  it("flags a very light gray", () => {
    expect(isColorTooLight("#f8fafc")).toBe(true);
  });
});

describe("getContrastingTextColor", () => {
  it("returns dark text on a light background", () => {
    expect(getContrastingTextColor("#ffffff")).toBe("#1A1F2C");
  });

  it("returns light text on a dark background", () => {
    expect(getContrastingTextColor("#000000")).toBe("#FFFFFF");
  });

  it("returns light text on the brand blue", () => {
    expect(getContrastingTextColor("#2563eb")).toBe("#FFFFFF");
  });
});

describe("ensureColorContrast", () => {
  it("keeps a valid hex color", () => {
    expect(ensureColorContrast("#123456", "#000000")).toBe("#123456");
  });

  it("falls back when the color is empty", () => {
    expect(ensureColorContrast("", "#2563eb")).toBe("#2563eb");
  });

  it("falls back when the color is undefined", () => {
    expect(ensureColorContrast(undefined, "#2563eb")).toBe("#2563eb");
  });

  it("falls back when the color is not a hex value", () => {
    expect(ensureColorContrast("rgb(0,0,0)", "#2563eb")).toBe("#2563eb");
  });
});
