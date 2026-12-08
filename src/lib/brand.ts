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
  /** Main brand colour ("Forest"): primary buttons, active navigation, focus rings. */
  brand: "#1E4032",
  /** Text/icons placed ON the brand colour ("Paper"). */
  brandForeground: "#F3EEE2",
  /** Darker forest: brand-coloured text on light backgrounds, hover states, browser theme colour. */
  brandStrong: "#163024",
  /** Ink: the darkest brand shade (wordmark and headings on paper). */
  brandDeep: "#18201B",
  /** Light forest tint: soft backgrounds behind brand-coloured content, zebra rows. */
  brandSoft: "#E6E9DF",
  /** Secondary brand colour ("Terracotta"): the flag. Badges, accents, the active nav marker. */
  brandAccent: "#D2603A",
  /** Ochre: small highlights (underlines, chart accents, the social card). Never as body text on paper. */
  highlight: "#E9B44C",

  /** App chrome: header and sidebar background ("Forest"), and the text/icons on it. */
  chrome: "#1E4032",
  chromeForeground: "#F3EEE2",

  /** Status colours, muted to sit on paper. */
  success: "#3D7A4F",
  danger: "#B23A2B",
  warning: "#C0841C",
  info: "#3B6C7A",
  neutral: "#948E80",

  /** Neutrals: page background ("Paper"), raised surfaces (cards, tables, dialogs) and hairlines / placeholder icons. */
  surface: "#F3EEE2",
  paper: "#FBF8F1",
  rule: "#E2DACB",
  subtle: "#A49C8C",
  /** Secondary text on paper (captions, labels, placeholders). */
  inkSoft: "#6B6658",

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
