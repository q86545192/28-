import assert from "node:assert/strict";

import {
  buildAnalysisPrompt,
  buildImageGenPrompt,
} from "../src/lib/generation/prompts.ts";

const productPrompt = buildAnalysisPrompt({
  sceneId: "product-show",
  brandName: "Glow Lab",
  contact: "wechat: glowlab",
  customInput: "突出补水修护",
  style: "professional",
});

assert.match(productPrompt, /product-show/);
assert.match(productPrompt, /Glow Lab/);
assert.match(productPrompt, /wechat: glowlab/);
assert.match(productPrompt, /突出补水修护/);
assert.match(productPrompt, /professional/i);
assert.match(productPrompt, /slogan/);
assert.match(productPrompt, /subtitle/);
assert.match(productPrompt, /cta/);
assert.match(productPrompt, /colorScheme/);
assert.match(productPrompt, /imagePrompt/);
assert.match(productPrompt, /JSON/);

const teamPrompt = buildAnalysisPrompt({
  sceneId: "agent-show",
  brandName: "North Team",
  contact: "wechat: north-team",
  customInput: "突出团队氛围和执行力",
  style: "friendly",
});

assert.match(teamPrompt, /agent-show/);
assert.match(teamPrompt, /friendly/i);
assert.match(teamPrompt, /wechat: north-team/);
assert.match(teamPrompt, /团队/);

const reviewPrompt = buildAnalysisPrompt({
  sceneId: "good-review",
  brandName: "Moly",
  contact: "wechat: moly-service",
  customInput: "强调真实转介绍",
  style: "fun",
});

assert.match(reviewPrompt, /good-review/);
assert.match(reviewPrompt, /fun/i);
assert.match(reviewPrompt, /wechat: moly-service/);
assert.match(reviewPrompt, /隐私/i);

assert.notEqual(productPrompt, teamPrompt);
assert.notEqual(teamPrompt, reviewPrompt);

const imagePrompt = buildImageGenPrompt({
  slogan: "Glass Skin Glow",
  subtitle: "Hydration first visual direction",
  cta: "Talk to us",
  colorScheme: {
    primary: "#112233",
    secondary: "#f5f5f5",
    accent: "#ff6600",
  },
  imagePrompt:
    "A soft decorative background with floating droplets and a centered blank area.",
});

assert.match(imagePrompt, /1080x1440/);
assert.match(imagePrompt, /#112233/);
assert.match(imagePrompt, /#f5f5f5/);
assert.match(imagePrompt, /#ff6600/);
assert.match(imagePrompt, /center/i);
assert.match(imagePrompt, /photograph/i);
assert.match(imagePrompt, /text/i);

assert.throws(
  () =>
    buildAnalysisPrompt({
      sceneId: "missing-scene",
    }),
  /scene/i,
);

console.log("phase1 generation prompts verification passed");
