/**
 * Pure colour helpers used by the theme/colour-scheme system.
 *
 * Extracted from ColorSchemeProvider so the logic can be unit-tested and reused
 * without pulling in React. All functions are side-effect free.
 */

export interface HSL {
  h: number;
  s: number;
  l: number;
}

/**
 * Convert a 6-digit hex colour (with or without a leading `#`) to HSL.
 * Returns `{ h: 0, s: 0, l: 0 }` for anything that isn't a valid hex triplet.
 */
export const hexToHSL = (hex: string): HSL => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { h: 0, s: 0, l: 0 };

  let r = parseInt(result[1], 16);
  let g = parseInt(result[2], 16);
  let b = parseInt(result[3], 16);

  r /= 255;
  g /= 255;
  b /= 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max === min) {
    h = 0;
    s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
};

/** True when a colour's lightness is high enough to read as "light". */
export const isColorTooLight = (color: string): boolean => {
  const hsl = hexToHSL(color);
  return hsl.l > 70;
};

/** Pick a dark or light foreground colour that contrasts with `bgColor`. */
export const getContrastingTextColor = (bgColor: string): string => {
  const hsl = hexToHSL(bgColor);
  return hsl.l > 60 ? "#1A1F2C" : "#FFFFFF";
};

/**
 * Return `color` if it looks like a hex value, otherwise fall back to
 * `fallbackColor`. Guards against empty/undefined values from stored content.
 */
export const ensureColorContrast = (
  color: string | undefined,
  fallbackColor: string
): string => {
  return color && color.startsWith("#") ? color : fallbackColor;
};
