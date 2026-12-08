/**
 * Generates every brand image ("Field Journal" mark) from the palette in src/lib/brand.ts:
 *   public/logo.svg, src/app/icon0.svg, icon1.png, apple-icon.png, favicon.ico,
 *   public/web-app-manifest-*.png, notification-icon.png, notification-badge.png,
 *   public/contours.svg, src/app/opengraph-image.png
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

/** Ridge lines of the mark, in the 512 box (summit under the flag at x=236). */
const RIDGES = {
  outer: "M84 392 C150 318 190 262 236 262 C276 262 352 330 428 392",
  middle: "M140 392 C186 342 212 314 244 314 C276 314 320 350 368 392",
  inner: "M198 392 C220 372 236 362 256 362 C274 362 292 374 312 392",
};
const FLAG = { pole: "M236 262 V120", cloth: "M236 120 L338 152 L236 186 Z" };

/**
 * The mark ("Field Journal"): a flag planted on a summit, with the ridges behind it.
 * - shape "tile": rounded forest square (logo, favicons, in-app).
 * - shape "bleed": full-bleed square (iOS / Android icons that the OS masks itself).
 * `scale` shrinks the drawing inside the tile (safe zone for maskable icons).
 */
function mark({ shape = "tile" as "tile" | "bleed", scale = 1 } = {}) {
  const t = (256 * (1 - scale)).toFixed(1);
  const bg =
    shape === "tile"
      ? `<rect width="512" height="512" rx="116" fill="${brand.brand}"/>`
      : `<rect width="512" height="512" fill="${brand.brand}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  ${bg}
  <g transform="translate(${t} ${t}) scale(${scale})" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${RIDGES.inner}" stroke="${brand.brandForeground}" stroke-opacity=".38" stroke-width="22"/>
    <path d="${RIDGES.middle}" stroke="${brand.brandForeground}" stroke-opacity=".6" stroke-width="24"/>
    <path d="${RIDGES.outer}" stroke="${brand.brandForeground}" stroke-width="28"/>
    <path d="${FLAG.pole}" stroke="${brand.brandForeground}" stroke-width="16"/>
    <path d="${FLAG.cloth}" fill="${brand.brandAccent}" stroke="${brand.brandAccent}" stroke-width="8"/>
  </g>
</svg>`;
}

/** Monochrome silhouette for the Android notification badge (only alpha is used). */
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" transform="translate(-20 30) scale(1.08)">
    <path d="${RIDGES.outer}" stroke-width="46"/>
    <path d="${RIDGES.middle}" stroke-width="36"/>
    <path d="${FLAG.pole}" stroke-width="30"/>
    <path d="${FLAG.cloth}" fill="#fff" stroke-width="14"/>
  </g>
</svg>`;

/** Topographic contour lines: a closed, wobbly loop around (cx, cy). */
function contour(cx: number, cy: number, r: number, seed: number) {
  const pts = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const wobble = 1 + 0.09 * Math.sin(3 * a + seed) + 0.05 * Math.cos(5 * a + seed * 1.7);
    return [cx + Math.cos(a) * r * 1.35 * wobble, cy + Math.sin(a) * r * wobble] as const;
  });
  // Closed Catmull-Rom spline through the points, as cubic Béziers.
  const p = (i: number) => pts[(i + pts.length) % pts.length];
  let d = `M${p(0)[0].toFixed(1)} ${p(0)[1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

/** A topographic map: nested contours around one or two summits. */
function topo(width: number, height: number, color: string, peaks: { x: number; y: number; rings: number; gap: number }[]) {
  const paths = peaks.flatMap(({ x, y, rings, gap }, k) =>
    Array.from({ length: rings }, (_, i) => {
      const opacity = (0.55 - (i / rings) * 0.4).toFixed(2);
      return `<path d="${contour(x, y, gap * (i + 1), k * 2.3 + i * 0.35)}" stroke="${color}" stroke-opacity="${opacity}" stroke-width="1.5"/>`;
    }),
  );
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" xmlns="http://www.w3.org/2000/svg">
${paths.join("\n")}
</svg>
`;
}

/** Contour map behind the forest login panel. */
const contours = topo(900, 900, brand.brandForeground, [
  { x: 640, y: 300, rings: 11, gap: 34 },
  { x: 150, y: 780, rings: 7, gap: 38 },
]);

/** 1200×630 social preview card: paper, the tile, a serif wordmark and a ruled tagline. */
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${brand.surface}"/>
  <g transform="translate(520 -120)" fill="none">${topo(900, 900, brand.brand, [{ x: 560, y: 330, rings: 10, gap: 36 }]).replace(/<\/?svg[^>]*>/g, "").replace(/stroke-opacity="([\d.]+)"/g, (_, o) => `stroke-opacity="${(Number(o) * 0.35).toFixed(2)}"`)}</g>
  <g transform="translate(96 195) scale(0.47)">${mark().replace(/<\/?svg[^>]*>/g, "")}</g>
  <text x="380" y="318" font-family="Fraunces" font-weight="600" font-size="132" letter-spacing="-2" fill="${brand.brand}">Scoutly</text>
  <text x="384" y="380" font-family="Geist" font-weight="400" font-size="34" fill="${brand.brandDeep}" fill-opacity=".85">Lead referrals &amp; payouts for field scouts</text>
  <rect x="384" y="404" width="96" height="5" rx="2.5" fill="${brand.brandAccent}"/>
  <text x="384" y="462" font-family="Geist Mono" font-size="22" letter-spacing="1" fill="${brand.inkSoft}">NEXT.JS · tRPC · DRIZZLE · POSTGRES · BASE UI</text>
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
out("src/app/apple-icon.png", await png(mark({ shape: "bleed", scale: 0.9 }), 180));
out("public/web-app-manifest-192x192.png", await png(mark({ shape: "bleed", scale: 0.78 }), 192));
out("public/web-app-manifest-512x512.png", await png(mark({ shape: "bleed", scale: 0.78 }), 512));
out("public/notification-icon.png", await png(mark(), 192));
out("public/notification-badge.png", await png(badge, 96));
out("public/contours.svg", contours);
out(
  "src/app/favicon.ico",
  ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(mark(), size) })))),
);
out("src/app/opengraph-image.png", await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toBuffer());
