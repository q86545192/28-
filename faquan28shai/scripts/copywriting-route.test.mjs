import assert from "node:assert/strict";

import { GeminiConfigError } from "../src/lib/ai/geminiClient.ts";
import { handleCopywritingRoute } from "../src/lib/copywriting/handler.ts";
import { CopywritingUpstreamError } from "../src/lib/copywriting/service.ts";

function createRequest(body) {
  return new Request("http://localhost:3000/api/copywriting", {
    method: "POST",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

const invalidJsonResponse = await handleCopywritingRoute(
  new Request("http://localhost:3000/api/copywriting", {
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

const missingKeywordsResponse = await handleCopywritingRoute(
  createRequest({
    sceneId: "product-show",
    keywords: "   ",
  }),
  {
    clientFactory: () => {
      throw new Error("clientFactory should not run for invalid input");
    },
  },
);

assert.equal(missingKeywordsResponse.status, 400);
assert.match((await missingKeywordsResponse.json()).error, /keywords/i);

const missingConfigResponse = await handleCopywritingRoute(
  createRequest({
    sceneId: "product-show",
    keywords: "面膜 补水 美白",
  }),
  {
    clientFactory: () => {
      throw new GeminiConfigError("EZMODEL_API_KEY is not configured.");
    },
  },
);

assert.equal(missingConfigResponse.status, 500);
assert.match((await missingConfigResponse.json()).error, /configured/i);

const upstreamFailureResponse = await handleCopywritingRoute(
  createRequest({
    sceneId: "product-show",
    keywords: "面膜 补水 美白",
  }),
  {
    clientFactory: () => ({
      chat: {
        completions: {
          create: async () => {
            throw new CopywritingUpstreamError("Upstream request failed.");
          },
        },
      },
    }),
  },
);

assert.equal(upstreamFailureResponse.status, 502);
assert.match((await upstreamFailureResponse.json()).error, /upstream/i);

const successResponse = await handleCopywritingRoute(
  createRequest({
    sceneId: "product-show",
    keywords: "面膜 补水 美白",
    style: "fun",
  }),
  {
    clientFactory: () => ({
      chat: {
        completions: {
          create: async () => ({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    copies: [
                      {
                        style: "professional",
                        text: "专业表达，突出补水美白卖点✨",
                      },
                      {
                        style: "friendly",
                        text: "轻松分享这款面膜的补水美白体验呀💧",
                      },
                      {
                        style: "fun",
                        text: "补水和美白一起出圈，今晚主打一个会发光😄",
                      },
                    ],
                  }),
                },
              },
            ],
          }),
        },
      },
    }),
  },
);

assert.equal(successResponse.status, 200);
assert.deepEqual(await successResponse.json(), {
  copies: [
    {
      style: "fun",
      text: "补水和美白一起出圈，今晚主打一个会发光😄",
    },
    {
      style: "professional",
      text: "专业表达，突出补水美白卖点✨",
    },
    {
      style: "friendly",
      text: "轻松分享这款面膜的补水美白体验呀💧",
    },
  ],
});

console.log("copywriting route verification passed");
