import assert from "node:assert/strict";

import { GeminiConfigError } from "../src/lib/ai/geminiClient.ts";
import { handleGeneratePosterRoute } from "../src/lib/generation/handler.ts";
import { GenerationUpstreamError } from "../src/lib/generation/service.ts";

function createRequest(body) {
  return new Request("http://localhost:3000/api/generate-poster", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

const invalidJsonResponse = await handleGeneratePosterRoute(
  new Request("http://localhost:3000/api/generate-poster", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: "{bad-json",
  }),
  {
    clientFactory: () => {
      throw new Error("clientFactory should not run for invalid JSON");
    },
  },
);

assert.equal(invalidJsonResponse.status, 400);
assert.match((await invalidJsonResponse.json()).error, /json/i);

const missingImageResponse = await handleGeneratePosterRoute(
  createRequest({
    sceneId: "product-show",
    imageBase64: "   ",
    style: "professional",
  }),
  {
    clientFactory: () => {
      throw new Error("clientFactory should not run for invalid input");
    },
  },
);

assert.equal(missingImageResponse.status, 400);
assert.match((await missingImageResponse.json()).error, /imageBase64/i);

const missingConfigResponse = await handleGeneratePosterRoute(
  createRequest({
    sceneId: "product-show",
    imageBase64: "ZmFrZQ==",
    style: "professional",
  }),
  {
    clientFactory: () => {
      throw new GeminiConfigError("EZMODEL_API_KEY is not configured.");
    },
  },
);

assert.equal(missingConfigResponse.status, 500);
assert.match((await missingConfigResponse.json()).error, /configured/i);

const upstreamFailureResponse = await handleGeneratePosterRoute(
  createRequest({
    sceneId: "product-show",
    imageBase64: "ZmFrZQ==",
    style: "professional",
  }),
  {
    clientFactory: () => ({
      chat: {
        completions: {
          create: async () => {
            throw new GenerationUpstreamError("Upstream request failed.");
          },
        },
      },
    }),
  },
);

assert.equal(upstreamFailureResponse.status, 502);
assert.match((await upstreamFailureResponse.json()).error, /upstream/i);

const composeCalls = [];
let callCount = 0;
const successResponse = await handleGeneratePosterRoute(
  createRequest({
    sceneId: "product-show",
    imageBase64: "ZmFrZQ==",
    brandName: "Glow Lab",
    contact: "wechat: glowlab",
    customInput: "突出补水修护",
    style: "friendly",
  }),
  {
    clientFactory: () => ({
      chat: {
        completions: {
          create: async () => {
            callCount += 1;

            if (callCount === 1) {
              return {
                choices: [
                  {
                    message: {
                      content: JSON.stringify({
                        slogan: "玻尿酸修护",
                        subtitle: "敏感肌也能放心用",
                        cta: "现在咨询",
                        colorScheme: {
                          primary: "#112233",
                          secondary: "#f5f5f5",
                          accent: "#ff6600",
                        },
                        imagePrompt: "Decorative backdrop.",
                      }),
                    },
                  },
                ],
              };
            }

            return {
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        inlineData: {
                          mimeType: "image/png",
                          data: "YmFja2dyb3VuZA==",
                        },
                      },
                    ],
                  },
                },
              ],
            };
          },
        },
      },
    }),
    composePosterImpl: async (
      backgroundBase64,
      userImageBase64,
      analysis,
      options,
    ) => {
      composeCalls.push({
        backgroundBase64,
        userImageBase64,
        analysis,
        options,
      });
      return "ZmluYWwtcG9zdGVy";
    },
  },
);

assert.equal(successResponse.status, 200);
assert.deepEqual(await successResponse.json(), {
  sceneId: "product-show",
  posterBase64: "ZmluYWwtcG9zdGVy",
  analysis: {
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
});

assert.deepEqual(composeCalls, [
  {
    backgroundBase64: "YmFja2dyb3VuZA==",
    userImageBase64: "ZmFrZQ==",
    analysis: {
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
    options: {
      contact: "wechat: glowlab",
    },
  },
]);

console.log("phase1 generation route verification passed");
