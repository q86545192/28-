import assert from "node:assert/strict";

import { composePoster } from "../src/lib/generation/compose.ts";

function readPngDimensions(base64) {
  const buffer = Buffer.from(base64, "base64");
  const signature = Array.from(buffer.subarray(0, 8));

  assert.deepEqual(signature, [137, 80, 78, 71, 13, 10, 26, 10]);

  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

const backgroundSvg = Buffer.from(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1">',
    '<rect width="1" height="1" fill="#f5f5f5"/>',
    '</svg>',
  ].join(""),
).toString("base64");

const userImageSvg = Buffer.from(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1">',
    '<rect width="1" height="1" fill="#112233"/>',
    '</svg>',
  ].join(""),
).toString("base64");

const composed = await composePoster(
  backgroundSvg,
  userImageSvg,
  {
    slogan: "玻尿酸修护",
    subtitle: "敏感肌也能放心用",
    cta: "现在咨询",
    colorScheme: {
      primary: "#112233",
      secondary: "#f5f5f5",
      accent: "#ff6600",
    },
    imagePrompt: "Decorative backdrop.",
  },
  {
    contact: "wechat: glowlab",
  },
);

assert.ok(composed.length > 0);
assert.deepEqual(readPngDimensions(composed), {
  width: 1080,
  height: 1440,
});

console.log("phase1 generation compose verification passed");
