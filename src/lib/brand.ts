/**
 * Scoutly brand palette: the ONE place to change the app's colours.
 *
 * - UI: the root layout turns these into CSS variables (`--brand`, `--success`, ...) and Tailwind
 *   exposes them as utilities (`bg-brand`, `text-success`, `border-brand-soft`, ...). See globals.css.
 * - Browser chrome: `themeColor` (layout metadata) and the PWA manifest (app/manifest.ts).
 * - Images: logo, favicons, app icons and the social card are generated from these values:
 *   run `bun run brand:images` after changing them.
 */
export const brand = {
  /** Main brand colour ("Signal" coral): primary buttons, active navigation, highlights. */
  brand: "#FF5B49",
  /** Text/icons placed ON the brand colour (ink reads better on coral than white). */
  brandForeground: "#13111C",
  /** Darker coral: brand-coloured text on light backgrounds, hover states. */
  brandStrong: "#C2341F",
  /** Ink: the darkest brand shade (login panel, wordmark on light). */
  brandDeep: "#13111C",
  /** Light coral tint: soft backgrounds behind brand-coloured content, zebra rows. */
  brandSoft: "#FFEDEA",
  /** Secondary brand colour ("Iris"): secondary badges and accents. */
  brandAccent: "#7C6CFF",
  /** Lime: small highlights on dark backgrounds only (e.g. the social card). Never as text on light. */
  highlight: "#CBF23D",

  /** App chrome: header and sidebar background, and the text/icons on it. */
  chrome: "#13111C",
  chromeForeground: "#F2F1F6",

  /** Status colours. */
  success: "#19B159",
  danger: "#D73E5B",
  warning: "#DE5D43",
  info: "#0E9F8E",
  neutral: "#9E9E9E",

  /** Neutrals: page background behind cards ("Fog"), and subtle borders / placeholder icons. */
  surface: "#F2F1F6",
  subtle: "#979797",

  /** Mobile banking provider colours (badges in tables). */
  bankBkash: "#E2136E",
  bankNagad: "#F04E23",
  bankRocket: "#8C3494",
  bankUpay: "#1D4ED8",
} as const;

export type BrandColor = keyof typeof brand;

/** camelCase key -> CSS variable name, e.g. brandStrong -> --brand-strong */
export const cssVarName = (key: BrandColor) => `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** `:root { --brand: ...; ... }` for the root layout. */
export const brandCssVariables = () =>
  `:root{${(Object.keys(brand) as BrandColor[]).map((k) => `${cssVarName(k)}:${brand[k]}`).join(";")}}`;

/** Use a brand colour in inline styles / props, e.g. `style={{ color: brandVar("success") }}`. */
export const brandVar = (key: BrandColor) => `var(${cssVarName(key)})`;

/** A translucent tint of a colour (for badge backgrounds), e.g. `tint(brandVar("success"))`. */
export const tint = (color: string, percent = 10) => `color-mix(in oklch, ${color} ${percent}%, transparent)`;
