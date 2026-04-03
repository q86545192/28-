import assert from "node:assert/strict";

import {
  getCopyGuideErrorAction,
  getCopyGuideSubmitState,
  getCopyStyleLabel,
  toCopyCardItems,
} from "../src/components/copywriting/model.ts";
import { requestCopywriting } from "../src/components/copywriting/client.ts";

assert.deepEqual(getCopyGuideSubmitState("  hydration   glow serum  ", false), {
  canSubmit: true,
  buttonLabel: "生成话术",
  normalizedKeywords: "hydration glow serum",
});

assert.deepEqual(getCopyGuideSubmitState("   ", false), {
  canSubmit: false,
  buttonLabel: "生成话术",
  normalizedKeywords: "",
});

assert.deepEqual(getCopyGuideSubmitState("hydration", true), {
  canSubmit: false,
  buttonLabel: "生成中...",
  normalizedKeywords: "hydration",
});

assert.deepEqual(getCopyGuideErrorAction("  hydration  ", false), {
  canRetry: true,
  buttonLabel: "重试",
});

assert.deepEqual(getCopyGuideErrorAction("   ", false), {
  canRetry: false,
  buttonLabel: "重试",
});

assert.equal(getCopyStyleLabel("professional"), "专业");
assert.equal(getCopyStyleLabel("friendly"), "亲和");
assert.equal(getCopyStyleLabel("fun"), "趣味");

assert.deepEqual(
  toCopyCardItems([
    { style: "fun", text: "Hydration tonight, glow by morning." },
    {
      style: "professional",
      text: "Highlights the hydration and radiance benefits for a polished post.",
    },
  ]),
  [
    {
      style: "fun",
      styleLabel: "趣味",
      text: "Hydration tonight, glow by morning.",
    },
    {
      style: "professional",
      styleLabel: "专业",
      text: "Highlights the hydration and radiance benefits for a polished post.",
    },
  ],
);

const fetchCalls = [];
const payload = await requestCopywriting(
  async (input, init) => {
    fetchCalls.push({ input, init });
    return Response.json({
      copies: [
        { style: "professional", text: "Professional copy." },
        { style: "friendly", text: "Friendly copy." },
        { style: "fun", text: "Playful copy." },
      ],
    });
  },
  {
    sceneId: "product-show",
    keywords: "  hydration   glow serum  ",
  },
);

assert.deepEqual(payload, {
  copies: [
    { style: "professional", text: "Professional copy." },
    { style: "friendly", text: "Friendly copy." },
    { style: "fun", text: "Playful copy." },
  ],
});

assert.equal(fetchCalls.length, 1);
assert.equal(fetchCalls[0].input, "/api/copywriting");
assert.equal(fetchCalls[0].init.method, "POST");
assert.equal(fetchCalls[0].init.headers["content-type"], "application/json");
assert.deepEqual(JSON.parse(fetchCalls[0].init.body), {
  sceneId: "product-show",
  keywords: "hydration glow serum",
});

await assert.rejects(
  () =>
    requestCopywriting(
      async () => {
        throw new Error("fetch should not run for empty keywords");
      },
      {
        sceneId: "product-show",
        keywords: "   ",
      },
    ),
  /Enter product keywords before generating copy\./,
);

await assert.rejects(
  () =>
    requestCopywriting(
      async () =>
        Response.json(
          {
            error: "EZMODEL_API_KEY is not configured.",
          },
          { status: 500 },
        ),
      {
        sceneId: "product-show",
        keywords: "hydration glow",
      },
    ),
  /EZMODEL_API_KEY/,
);

await assert.rejects(
  () =>
    requestCopywriting(
      async () =>
        Response.json(
          {
            error: "Upstream request failed.",
          },
          { status: 502 },
        ),
      {
        sceneId: "product-show",
        keywords: "hydration glow",
      },
    ),
  /temporarily unavailable/i,
);

await assert.rejects(
  () =>
    requestCopywriting(
      async () =>
        Response.json(
          {
            copies: [{ style: "professional", text: 123 }],
          },
          { status: 200 },
        ),
      {
        sceneId: "product-show",
        keywords: "hydration glow",
      },
    ),
  /invalid result/i,
);

await assert.rejects(
  () =>
    requestCopywriting(
      async () => new Promise(() => {}),
      {
        sceneId: "product-show",
        keywords: "hydration glow",
      },
      {
        timeoutMs: 5,
      },
    ),
  /timed out/i,
);

console.log("copywriting panel verification passed");
