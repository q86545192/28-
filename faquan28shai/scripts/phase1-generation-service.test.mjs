import assert from "node:assert/strict";

import {
  GENERATION_MODEL,
  GenerationInputError,
  GenerationUpstreamError,
  generatePoster,
  parseGenerationRequest,
} from "../src/lib/generation/service.ts";

const parsedRequest = parseGenerationRequest({
  sceneId: "product-show",
  imageBase64: "ZmFrZS1pbWFnZQ==",
  brandName: "  Glow Lab  ",
  contact: "  wechat: glowlab  ",
  customInput: "  突出补水修护  ",
  style: "friendly",
});

assert.deepEqual(parsedRequest, {
  sceneId: "product-show",
  imageBase64: "ZmFrZS1pbWFnZQ==",
  brandName: "Glow Lab",
  contact: "wechat: glowlab",
  customInput: "突出补水修护",
  style: "friendly",
});

assert.throws(
  () =>
    parseGenerationRequest({
      sceneId: "missing-scene",
      imageBase64: "ZmFrZQ==",
      style: "professional",
    }),
  /sceneId/i,
);

assert.throws(
  () =>
    parseGenerationRequest({
      sceneId: "product-show",
      imageBase64: "   ",
      style: "professional",
    }),
  /imageBase64/i,
);

assert.throws(
  () =>
    parseGenerationRequest({
      sceneId: "product-show",
      imageBase64: "ZmFrZQ==",
      style: "wild",
    }),
  /style/i,
);

const capturedParams = [];
const fakeClient = {
  chat: {
    completions: {
      create: async (params) => {
        capturedParams.push(params);

        if (capturedParams.length === 1) {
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
                    imagePrompt:
                      "A glossy poster background with serum droplets and a centered blank photo area.",
                  }),
                },
              },
            ],
          };
        }

        if (capturedParams.length === 2) {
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
        }

        throw new Error("unexpected extra call");
      },
    },
  },
};

const generatedPayload = await generatePoster(fakeClient, parsedRequest);

assert.equal(capturedParams.length, 2);
assert.equal(capturedParams[0].model, GENERATION_MODEL);
assert.equal(capturedParams[0].messages[0].role, "user");
assert.match(capturedParams[0].messages[0].content[0].text, /product-show/);
assert.match(capturedParams[0].messages[0].content[0].text, /wechat: glowlab/);
assert.match(capturedParams[0].messages[0].content[0].text, /friendly/i);
assert.equal(
  capturedParams[0].messages[0].content[1].image_url.url,
  "data:image/png;base64,ZmFrZS1pbWFnZQ==",
);
assert.match(capturedParams[1].messages[0].content[0].text, /1080x1440/);
assert.match(capturedParams[1].messages[0].content[0].text, /#112233/);
assert.deepEqual(generatedPayload, {
  sceneId: "product-show",
  backgroundBase64: "YmFja2dyb3VuZA==",
  analysis: {
    slogan: "玻尿酸修护",
    subtitle: "敏感肌也能放心用",
    cta: "现在咨询",
    colorScheme: {
      primary: "#112233",
      secondary: "#f5f5f5",
      accent: "#ff6600",
    },
    imagePrompt:
      "A glossy poster background with serum droplets and a centered blank photo area.",
  },
});

await assert.rejects(
  () =>
    generatePoster(
      {
        chat: {
          completions: {
            create: async () => ({
              choices: [
                {
                  message: {
                    content: JSON.stringify({
                      slogan: "缺字段",
                    }),
                  },
                },
              ],
            }),
          },
        },
      },
      parsedRequest,
    ),
  GenerationUpstreamError,
);

await assert.rejects(
  () =>
    generatePoster(
      {
        chat: {
          completions: {
            create: async (params) => {
              if (params.messages[0].content.length > 1) {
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
                      parts: [{ text: "still no image" }],
                    },
                  },
                ],
              };
            },
          },
        },
      },
      parsedRequest,
    ),
  GenerationUpstreamError,
);

await assert.rejects(
  () =>
    generatePoster(fakeClient, {
      ...parsedRequest,
      sceneId: "missing-scene",
    }),
  GenerationInputError,
);

console.log("phase1 generation service verification passed");
