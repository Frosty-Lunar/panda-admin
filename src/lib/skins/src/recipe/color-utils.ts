/** Minimal color math for recipe compiler (no TinyColor runtime dep). */

interface Rgb {
  b: number;
  g: number;
  r: number;
}

interface Hsl {
  h: number;
  l: number;
  s: number;
}

function clamp(n: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, n));
}

function normalizeHex(input: string): string {
  let hex = input.trim().replace('#', '');
  if (hex.length === 3) {
    hex = [...hex].map((c) => c + c).join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(`Invalid hex color: ${input}`);
  }
  return `#${hex.toUpperCase()}`;
}

function hexToRgb(hex: string): Rgb {
  const h = normalizeHex(hex).slice(1);
  return {
    r: Number.parseInt(h.slice(0, 2), 16),
    g: Number.parseInt(h.slice(2, 4), 16),
    b: Number.parseInt(h.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: Rgb): string {
  const to = (n: number) =>
    Math.round(clamp(n, 0, 255))
      .toString(16)
      .padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

function rgbToHsl({ r, g, b }: Rgb): Hsl {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  if (max === min) {
    return { h: 0, s: 0, l };
  }
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case gg: {
      h = (bb - rr) / d + 2;
      break;
    }
    case rr: {
      h = (gg - bb) / d + (gg < bb ? 6 : 0);
      break;
    }
    default: {
      h = (rr - gg) / d + 4;
    }
  }
  h /= 6;
  return { h: h * 360, s, l };
}

function hue2rgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb({ h, s, l }: Hsl): Rgb {
  const hh = ((h % 360) + 360) % 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hk = hh / 360;
  return {
    r: Math.round(hue2rgb(p, q, hk + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hk) * 255),
    b: Math.round(hue2rgb(p, q, hk - 1 / 3) * 255),
  };
}

function mixHex(a: string, b: string, weight = 0.5): string {
  const w = clamp(weight);
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex({
    r: A.r * (1 - w) + B.r * w,
    g: A.g * (1 - w) + B.g * w,
    b: A.b * (1 - w) + B.b * w,
  });
}

function adjustLightness(hex: string, delta: number): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  hsl.l = clamp(hsl.l + delta);
  return rgbToHex(hslToRgb(hsl));
}

function adjustSaturation(hex: string, delta: number): string {
  const hsl = rgbToHsl(hexToRgb(hex));
  hsl.s = clamp(hsl.s + delta);
  return rgbToHex(hslToRgb(hsl));
}

/** `hsl(H S% L%)` for preferences.theme.color* */
function hexToHslPreference(hex: string): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return `hsl(${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%)`;
}

/** `H S% L%` for CSS variables / inline shell */
function hexToHslCssVar(hex: string): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  const a = Math.round(clamp(alpha) * 1000) / 1000;
  return `rgb(${r} ${g} ${b} / ${a})`;
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const linearize = (channel: number) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function isDarkHex(hex: string): boolean {
  return relativeLuminance(hex) < 0.4;
}

/** Readable foreground on a solid background. */
function contrastText(
  bgHex: string,
  light = '#FAFAFA',
  dark = '#1F1F1F',
): string {
  return isDarkHex(bgHex) ? light : dark;
}

/**
 * Soften pure neon / oversaturated brands for admin soft-depth.
 * frontend-design: avoid default "near-black + acid accent" unless explicit neon brief.
 */
function harmonizeBrandHex(
  hex: string,
  options?: { allowNeon?: boolean },
): string {
  try {
    const hsl = rgbToHsl(hexToRgb(normalizeHex(hex)));
    if (options?.allowNeon) {
      return normalizeHex(hex);
    }
    // Cap extreme saturation on mid-lightness hues (pure #00FFFF, electric pink…)
    if (hsl.s > 0.82 && hsl.l > 0.28 && hsl.l < 0.78) {
      hsl.s = 0.58;
      // Slightly deepen so primary isn't a laser on dark pages
      if (hsl.l > 0.55) hsl.l = 0.5;
    } else if (hsl.s > 0.72) {
      hsl.s = 0.64;
    }
    return rgbToHex(hslToRgb(hsl));
  } catch {
    return hex;
  }
}

/**
 * Soften base/container/text so dark themes don't look like pure #000 + #fff + neon.
 */
function harmonizeSurfaceHex(
  hex: string,
  role: 'bg' | 'container' | 'text',
  isDark: boolean,
): string {
  try {
    const n = normalizeHex(hex);
    const hsl = rgbToHsl(hexToRgb(n));
    if (isDark) {
      if (role === 'bg' && hsl.l < 0.04) {
        return '#0B0F14';
      }
      if (role === 'container' && hsl.l > 0.9) {
        // White containers on dark page → lifted charcoal
        return '#151A22';
      }
      if (role === 'text' && hsl.l > 0.96) {
        return '#E6EAF0';
      }
    } else {
      if (role === 'bg' && hsl.l > 0.98 && hsl.s < 0.05) {
        return '#F5F7FA';
      }
      if (role === 'text' && hsl.l < 0.05) {
        return '#1F2933';
      }
    }
    return n;
  } catch {
    return hex;
  }
}

function wantsNeonBrief(prompt?: string): boolean {
  if (!prompt) return false;
  return /霓虹|neon|荧光|matrix|赛博青|电光|acid|镭射/i.test(prompt);
}

export {
  adjustLightness,
  adjustSaturation,
  contrastText,
  harmonizeBrandHex,
  harmonizeSurfaceHex,
  hexToHslCssVar,
  hexToHslPreference,
  hexToRgb,
  isDarkHex,
  mixHex,
  normalizeHex,
  rgbToHex,
  wantsNeonBrief,
  withAlpha,
};
