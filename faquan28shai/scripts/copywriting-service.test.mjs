import assert from "node:assert/strict";

import {
  COPYWRITING_MODEL,
  buildCopywritingPrompt,
  extractCopywritingPayload,
  generateCopywriting,
  parseCopywritingRequest,
} from "../src/lib/copywriting/service.ts";

const parsedRequest = parseCopywritingRequest({
  sceneId: "product-show",
  keywords: "  面膜 补水 美白  ",
  style: "friendly",
});

assert.deepEqual(parsedRequest, {
  sceneId: "product-show",
  keywords: "面膜 补水 美白",
  style: "friendly",
});

assert.throws(
  () => parseCopywritingRequest({ sceneId: "product-show", keywords: "" }),
  /keywords/i,
);

assert.throws(
  () => parseCopywritingRequest({ sceneId: "missing-scene", keywords: "面膜" }),
  /sceneId/i,
);

const prompt = buildCopywritingPrompt(parsedRequest);
assert.match(prompt.system, /晒产品/);
assert.match(prompt.system, /展示产品主图、价格和核心卖点/);
assert.match(prompt.system, /professional/);
assert.match(prompt.system, /friendly/);
assert.match(prompt.system, /fun/);
assert.match(prompt.user, /面膜 补水 美白/);
assert.match(prompt.user, /friendly/);

const extractedPayload = extractCopywritingPayload(
  [
    "```json",
    '{"copies":[',
    '{"style":"professional","text":"专业推荐，面膜补水美白一步到位✨"},',
    '{"style":"friendly","text":"今天继续认真护肤，这款面膜补水美白很在线呀💧"},',
    '{"style":"fun","text":"补水美白双开挂，今晚让肌肤也赢麻了😄"}',
    "]}",
    "```",
  ].join("\n"),
  "friendly",
);

assert.deepEqual(
  extractedPayload.copies.map((copy) => copy.style),
  ["friendly", "professional", "fun"],
);
assert.ok(extractedPayload.copies.every((copy) => copy.text.length <= 200));

let capturedParams;

const fakeClient = {
  chat: {
    completions: {
      create: async (params) => {
        capturedParams = params;

        return {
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
        };
      },
    },
  },
};

const generatedPayload = await generateCopywriting(fakeClient, parsedRequest);

assert.equal(capturedParams.model, COPYWRITING_MODEL);
assert.equal(capturedParams.messages[0].role, "system");
assert.equal(capturedParams.messages[1].role, "user");
assert.match(capturedParams.messages[0].content, /晒产品/);
assert.match(capturedParams.messages[1].content, /面膜 补水 美白/);
assert.deepEqual(
  generatedPayload.copies.map((copy) => copy.style),
  ["friendly", "professional", "fun"],
);

console.log("copywriting service verification passed");
