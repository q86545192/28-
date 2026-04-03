import assert from "node:assert/strict";

import {
  DEFAULT_POSTER_GENERATION_TIMEOUT_MS,
  getGenerationLoadingLabel,
  requestPosterGeneration,
} from "../src/components/create/generationClient.ts";

const analysis = {
  slogan: "主标题",
  subtitle: "副标题",
  cta: "立即咨询",
  colorScheme: {
    primary: "#111111",
    secondary: "#eeeeee",
    accent: "#ff4400",
  },
  imagePrompt: "Decorative background only.",
};

assert.equal(getGenerationLoadingLabel(0), "正在分析图片...");
assert.equal(getGenerationLoadingLabel(4999), "正在分析图片...");
assert.equal(getGenerationLoadingLabel(5000), "正在生成海报设计...");
assert.equal(getGenerationLoadingLabel(14999), "正在生成海报设计...");
assert.equal(getGenerationLoadingLabel(15000), "正在合成最终海报...");

assert.equal(
  DEFAULT_POSTER_GENERATION_TIMEOUT_MS,
  60_000,
  "poster pipeline default timeout should be 60s",
);

const file = new File([new Uint8Array([1, 2, 3])], "x.png", {
  type: "image/png",
});

let capturedInit;
const mockFetch = async (_url, init) => {
  capturedInit = init;
  return new Response(
    JSON.stringify({
      sceneId: "product-show",
      posterBase64: "QUFB",
      analysis,
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
};

const result = await requestPosterGeneration(mockFetch, {
  sceneId: "product-show",
  image: file,
  style: "professional",
});

assert.deepEqual(result, {
  sceneId: "product-show",
  posterBase64: "QUFB",
  analysis,
});

const body = JSON.parse(capturedInit.body);
assert.equal(body.templateId, undefined, "request must not send templateId");
assert.equal(body.sceneId, "product-show");
assert.equal(typeof body.imageBase64, "string");
assert.ok(body.imageBase64.length > 0);

console.log("phase3 generation client verification passed");
