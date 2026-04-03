import assert from "node:assert/strict";

import {
  GenerationUpstreamError,
  extractInlineImageBase64,
  parseAnalysisResponse,
} from "../src/lib/generation/service.ts";

const parsed = parseAnalysisResponse(JSON.stringify({
  slogan: "?????????",
  subtitle: "???§Þ?????????",
  cta: "???????",
  colorScheme: {
    primary: "#112233",
    secondary: "#f5f5f5",
    accent: "#ff6600",
  },
  imagePrompt: "A glossy background with a centered blank photo zone.",
}));

assert.deepEqual(parsed, {
  slogan: "?????????",
  subtitle: "???§Þ?????????",
  cta: "???????",
  colorScheme: {
    primary: "#112233",
    secondary: "#f5f5f5",
    accent: "#ff6600",
  },
  imagePrompt: "A glossy background with a centered blank photo zone.",
});

assert.deepEqual(
  parseAnalysisResponse([
    "```json",
    JSON.stringify({
      slogan: "Glow",
      subtitle: "Hydrate daily",
      cta: "Talk now",
      colorScheme: {
        primary: "#010203",
        secondary: "#fefefe",
        accent: "#ff5500",
      },
      imagePrompt: "Decorative backdrop.",
    }),
    "```",
  ].join("\n")),
  {
    slogan: "Glow",
    subtitle: "Hydrate daily",
    cta: "Talk now",
    colorScheme: {
      primary: "#010203",
      secondary: "#fefefe",
      accent: "#ff5500",
    },
    imagePrompt: "Decorative backdrop.",
  },
);

assert.equal(
  extractInlineImageBase64({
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
  }),
  "YmFja2dyb3VuZA==",
);

assert.equal(
  extractInlineImageBase64({
    candidates: [
      {
        content: {
          parts: [
            {
              inline_data: {
                mime_type: "image/png",
                data: "c25ha2VfY2FzZQ==",
              },
            },
          ],
        },
      },
    ],
  }),
  "c25ha2VfY2FzZQ==",
);

assert.equal(
  extractInlineImageBase64({
    choices: [
      {
        message: {
          content:
            "data:image/png;base64,Y2hvaWNlc19zdHJpbmc=",
        },
      },
    ],
  }),
  "Y2hvaWNlc19zdHJpbmc=",
);

assert.equal(
  extractInlineImageBase64({
    choices: [
      {
        message: {
          content:
            "![image](data:image/jpeg;base64,/9j/4AAQSkZJRg==)",
        },
      },
    ],
  }),
  "/9j/4AAQSkZJRg==",
);

assert.equal(
  extractInlineImageBase64({
    choices: [
      {
        message: {
          content: [
            {
              type: "image_url",
              image_url: {
                url: "data:image/png;base64,YXJyYXlfaW1hZ2U=",
              },
            },
          ],
        },
      },
    ],
  }),
  "YXJyYXlfaW1hZ2U=",
);

assert.throws(
  () => parseAnalysisResponse("no valid json here"),
  GenerationUpstreamError,
);

assert.throws(
  () =>
    parseAnalysisResponse(
      JSON.stringify({
        slogan: "only slogan",
      }),
    ),
  GenerationUpstreamError,
);

assert.throws(
  () =>
    extractInlineImageBase64({
      candidates: [
        {
          content: {
            parts: [{ text: "missing image data" }],
          },
        },
      ],
    }),
  GenerationUpstreamError,
);

console.log("phase1 generation parser verification passed");
