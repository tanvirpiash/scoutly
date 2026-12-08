/**
 * Generates every brand image ("Signal" mark) from the palette in src/lib/brand.ts:
 *   public/logo.svg, src/app/icon0.svg, icon1.png, apple-icon.png, favicon.ico,
 *   public/web-app-manifest-*.png, notification-icon.png, notification-badge.png,
 *   public/section-stripes.svg, src/app/opengraph-image.png
 * Run after changing brand colours:  bun run brand:images
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { brand } from "../src/lib/brand";

const root = process.cwd(); // run from the project root (bun run brand:images)
const out = (rel: string, data: Buffer | string) => {
  writeFileSync(path.join(root, rel), data);
  console.log("wrote", rel);
};

/**
 * The mark ("Signal"): a scout (dot) sending out waves.
 * - shape "circle": coral disc on transparency (logo, favicons, in-app).
 * - shape "tile": full-bleed coral square (iOS / Android icons that the OS masks).
 */
function mark({ shape = "circle" as "circle" | "tile", scale = 1 } = {}) {
  const t = (256 * (1 - scale)).toFixed(1);
  const bg =
    shape === "circle"
      ? `<circle cx="256" cy="256" r="256" fill="${brand.brand}"/>`
      : `<rect width="512" height="512" fill="${brand.brand}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  ${bg}
  <g transform="translate(${t} ${t}) scale(${scale})">
    <circle cx="188" cy="324" r="44" fill="${brand.brandForeground}"/>
    <path d="M188 204 A120 120 0 0 1 308 324" fill="none" stroke="${brand.brandForeground}" stroke-width="34" stroke-linecap="round"/>
    <path d="M188 120 A204 204 0 0 1 392 324" fill="none" stroke="${brand.brandForeground}" stroke-width="34" stroke-linecap="round"/>
  </g>
</svg>`;
}

/** Monochrome silhouette for the Android notification badge (only alpha is used). */
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <circle cx="150" cy="362" r="60" fill="#fff"/>
  <path d="M150 210 A152 152 0 0 1 302 362" fill="none" stroke="#fff" stroke-width="52" stroke-linecap="round"/>
  <path d="M150 90 A272 272 0 0 1 422 362" fill="none" stroke="#fff" stroke-width="52" stroke-linecap="round"/>
</svg>`;

/** Signal arcs in the corner of the dark login panel. */
const stripes = `<svg width="431" height="280" viewBox="0 0 431 280" fill="none" xmlns="http://www.w3.org/2000/svg">
<circle cx="0" cy="280" r="150" stroke="${brand.brand}" stroke-opacity="0.55" stroke-width="2"/>
<circle cx="0" cy="280" r="230" stroke="${brand.brand}" stroke-opacity="0.3" stroke-width="2"/>
<circle cx="0" cy="280" r="310" stroke="${brand.brand}" stroke-opacity="0.15" stroke-width="2"/>
</svg>
`;

/** 1200×630 social preview card. */
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="0.18" cy="0.45" r="0.6">
      <stop offset="0" stop-color="${brand.brand}" stop-opacity=".35"/><stop offset="1" stop-color="${brand.brand}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="${brand.brandDeep}"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <g fill="none" stroke="${brand.brand}" stroke-width="2">
    <circle cx="1200" cy="630" r="180" stroke-opacity=".5"/><circle cx="1200" cy="630" r="280" stroke-opacity=".28"/><circle cx="1200" cy="630" r="380" stroke-opacity=".14"/>
  </g>
  <g transform="translate(96 187) scale(0.5)">${mark().replace(/<\/?svg[^>]*>/g, "")}</g>
  <text x="400" y="318" font-family="Space Grotesk, Geist" font-weight="700" font-size="124" fill="${brand.chromeForeground}">Scoutly</text>
  <text x="404" y="382" font-family="Geist" font-weight="400" font-size="36" fill="${brand.chromeForeground}" fill-opacity=".8">Lead referrals &amp; payouts for field scouts</text>
  <text x="404" y="440" font-family="Geist Mono" font-size="24" fill="${brand.highlight}">Next.js · tRPC · Drizzle · Postgres · Base UI</text>
</svg>`;

/** ICO container holding PNG-encoded images (supported by all modern browsers). */
function ico(pngs: { size: number; data: Buffer }[]) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = 6 + dir.length;
  pngs.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...pngs.map((p) => p.data)]);
}

const png = (svg: string, size: number) =>
  sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

out("public/logo.svg", mark());
out("src/app/icon0.svg", mark());
out("src/app/icon1.png", await png(mark(), 96));
out("src/app/apple-icon.png", await png(mark({ shape: "tile", scale: 0.86 }), 180));
out("public/web-app-manifest-192x192.png", await png(mark({ shape: "tile", scale: 0.72 }), 192));
out("public/web-app-manifest-512x512.png", await png(mark({ shape: "tile", scale: 0.72 }), 512));
out("public/notification-icon.png", await png(mark(), 192));
out("public/notification-badge.png", await png(badge, 96));
out("public/section-stripes.svg", stripes);
out(
  "src/app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(mark(), size) })))),
);
out("src/app/opengraph-image.png", await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toBuffer());
