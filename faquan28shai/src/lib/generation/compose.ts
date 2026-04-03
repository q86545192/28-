import sharp from "sharp";

import type { AnalysisResult } from "../../types/generation.ts";

export type ComposePosterOptions = {
  contact?: string;
};

const POSTER_WIDTH = 1080;
const POSTER_HEIGHT = 1440;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Parse a hex color and return rgba with given alpha, e.g. "#112233" → "rgba(17,34,51,0.85)" */
function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Choose white or black text color for best contrast against a hex background */
function contrastTextColor(hex: string): string {
  const clean = hex.replace("#", "");
  const full = clean.length === 3
    ? clean.split("").map((c) => c + c).join("")
    : clean;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  // perceived luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? "#1a1a1a" : "#ffffff";
}

function buildTextOverlaySvg(analysis: AnalysisResult, options: ComposePosterOptions): Buffer {
  const { slogan, subtitle, cta, colorScheme } = analysis;
  const contactLine = options.contact?.trim() ?? "";
  const primary = escapeXml(colorScheme.primary);
  const accent = escapeXml(colorScheme.accent);
  const topBarBg = escapeXml(hexToRgba(colorScheme.primary, 0.82));
  const bottomBarBg = escapeXml(hexToRgba(colorScheme.secondary, 0.88));
  const ctaBg = escapeXml(colorScheme.accent);
  const topTextColor = escapeXml(contrastTextColor(colorScheme.primary));
  const bottomTextColor = escapeXml(contrastTextColor(colorScheme.secondary));
  const ctaTextColor = escapeXml(contrastTextColor(colorScheme.accent));

  const lines = [
    `<svg width="${POSTER_WIDTH}" height="${POSTER_HEIGHT}" xmlns="http://www.w3.org/2000/svg">`,
    `<defs><style type="text/css"><![CDATA[`,
    `text { font-family: "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif; }`,
    `]]></style></defs>`,

    // Top bar background (y 0–200)
    `<rect x="0" y="0" width="${POSTER_WIDTH}" height="200" fill="${topBarBg}" rx="0"/>`,
    // Slogan — vertically centered in top bar
    `<text x="540" y="112" text-anchor="middle" dominant-baseline="middle" font-size="46" font-weight="700" fill="${topTextColor}" letter-spacing="2">${escapeXml(slogan)}</text>`,

    // Bottom bar background (y 1060–1440)
    `<rect x="0" y="1060" width="${POSTER_WIDTH}" height="380" fill="${bottomBarBg}" rx="0"/>`,
    // Subtitle
    `<text x="540" y="1140" text-anchor="middle" dominant-baseline="middle" font-size="28" fill="${bottomTextColor}">${escapeXml(subtitle)}</text>`,

    // CTA pill button (centered, y ~1260)
    `<rect x="240" y="1220" width="600" height="80" rx="40" fill="${ctaBg}"/>`,
    `<text x="540" y="1260" text-anchor="middle" dominant-baseline="middle" font-size="32" font-weight="700" fill="${ctaTextColor}">${escapeXml(cta)}</text>`,
  ];

  if (contactLine) {
    lines.push(
      `<text x="540" y="1380" text-anchor="middle" dominant-baseline="middle" font-size="22" fill="${bottomTextColor}">${escapeXml(contactLine)}</text>`,
    );
  }

  lines.push(`</svg>`);
  return Buffer.from(lines.join(""), "utf-8");
}

const BORDER = 6;   // white border width around user photo
const RADIUS = 20;  // rounded corner radius
const SHADOW_BLUR = 18;
const SHADOW_OFFSET = 10;
const SHADOW_ALPHA = 0.45;

/** Apply rounded-corner mask to an image buffer. Returns a PNG with transparent corners. */
async function applyRoundedCorners(imgBuffer: Buffer, w: number, h: number): Promise<Buffer> {
  const mask = Buffer.from(
    `<svg width="${w}" height="${h}"><rect x="0" y="0" width="${w}" height="${h}" rx="${RADIUS}" ry="${RADIUS}"/></svg>`,
  );
  return sharp(imgBuffer)
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}

/** Create a blurred drop-shadow layer for the photo area. */
function buildShadowSvg(w: number, h: number): Buffer {
  const totalW = w + BORDER * 2 + SHADOW_OFFSET + SHADOW_BLUR * 2;
  const totalH = h + BORDER * 2 + SHADOW_OFFSET + SHADOW_BLUR * 2;
  const rx = RADIUS + BORDER;
  const svg = [
    `<svg width="${totalW}" height="${totalH}" xmlns="http://www.w3.org/2000/svg">`,
    `<defs>`,
    `  <filter id="s" x="-30%" y="-30%" width="160%" height="160%">`,
    `    <feGaussianBlur stdDeviation="${SHADOW_BLUR}"/>`,
    `  </filter>`,
    `</defs>`,
    `<rect x="${SHADOW_BLUR + SHADOW_OFFSET}" y="${SHADOW_BLUR + SHADOW_OFFSET}"`,
    `      width="${w + BORDER * 2}" height="${h + BORDER * 2}"`,
    `      rx="${rx}" ry="${rx}"`,
    `      fill="rgba(0,0,0,${SHADOW_ALPHA})" filter="url(#s)"/>`,
    `</svg>`,
  ].join("");
  return Buffer.from(svg, "utf-8");
}

export async function composePoster(
  backgroundBase64: string,
  userImageBase64: string,
  analysis: AnalysisResult,
  options: ComposePosterOptions = {},
): Promise<string> {
  const backgroundBuffer = Buffer.from(backgroundBase64, "base64");
  const userBuffer = Buffer.from(userImageBase64, "base64");

  const resizedBackground = await sharp(backgroundBuffer)
    .resize(POSTER_WIDTH, POSTER_HEIGHT, { fit: "cover", position: "centre" })
    .png()
    .toBuffer();

  // Photo zone: y 200–1060 (860px tall), leave equal margin on sides
  const PHOTO_ZONE_TOP = 200;
  const PHOTO_ZONE_BOTTOM = 1060;
  const PHOTO_ZONE_H = PHOTO_ZONE_BOTTOM - PHOTO_ZONE_TOP; // 860
  const PHOTO_ZONE_W = POSTER_WIDTH;
  const H_PADDING = 60; // horizontal padding inside photo zone

  const userTargetW = PHOTO_ZONE_W - H_PADDING * 2;
  const userTargetH = PHOTO_ZONE_H - 40; // 20px top/bottom breathing room

  const userResized = await sharp(userBuffer)
    .resize(userTargetW, userTargetH, { fit: "inside" })
    .png()
    .toBuffer();

  const meta = await sharp(userResized).metadata();
  const uw = meta.width ?? userTargetW;
  const uh = meta.height ?? userTargetH;

  // Center photo horizontally; center vertically in the photo zone
  const photoLeft = Math.round((POSTER_WIDTH - uw) / 2);
  const photoTop = PHOTO_ZONE_TOP + Math.round((PHOTO_ZONE_H - uh) / 2);

  // Apply rounded corners to user photo
  const userRounded = await applyRoundedCorners(userResized, uw, uh);

  // White border: create slightly larger white rounded-rect, composite photo on top
  const borderedW = uw + BORDER * 2;
  const borderedH = uh + BORDER * 2;
  const borderMask = Buffer.from(
    `<svg width="${borderedW}" height="${borderedH}">` +
    `<rect x="0" y="0" width="${borderedW}" height="${borderedH}" rx="${RADIUS + BORDER}" ry="${RADIUS + BORDER}"/>` +
    `</svg>`,
  );
  const userWithBorder = await sharp({
    create: { width: borderedW, height: borderedH, channels: 4, background: { r: 255, g: 255, b: 255, alpha: 1 } },
  })
    .composite([
      { input: borderMask, blend: "dest-in" },
      { input: userRounded, left: BORDER, top: BORDER },
    ])
    .png()
    .toBuffer();

  // Shadow layer — positioned so shadow sits behind the bordered photo
  const shadowSvg = buildShadowSvg(uw, uh);
  const shadowLeft = photoLeft - BORDER - SHADOW_BLUR;
  const shadowTop = photoTop - BORDER - SHADOW_BLUR;

  const overlaySvg = buildTextOverlaySvg(analysis, options);

  const output = await sharp(resizedBackground)
    .composite([
      { input: shadowSvg, left: Math.max(0, shadowLeft), top: Math.max(0, shadowTop) },
      { input: userWithBorder, left: photoLeft - BORDER, top: photoTop - BORDER },
      { input: overlaySvg, top: 0, left: 0 },
    ])
    .png()
    .toBuffer();

  return output.toString("base64");
}
