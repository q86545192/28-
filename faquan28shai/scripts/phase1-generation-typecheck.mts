import { buildAnalysisPrompt, buildImageGenPrompt } from "../src/lib/generation/prompts.ts";
import {
  analyzeImage,
  generateBackground,
  generatePoster,
  parseGenerationRequest,
  type GenerationClient,
} from "../src/lib/generation/service.ts";
import { composePoster } from "../src/lib/generation/compose.ts";
import type { AnalysisResult, GenerationInput } from "../src/types/generation.ts";

const input: GenerationInput = {
  sceneId: "product-show",
  imageBase64: "ZmFrZS1pbWFnZQ==",
  brandName: "Glow Lab",
  contact: "wechat: glowlab",
  customInput: "Hydration first",
  style: "professional",
};

const analysis: AnalysisResult = {
  slogan: "Glow every day",
  subtitle: "Hydration-led poster direction",
  cta: "Talk now",
  colorScheme: {
    primary: "#112233",
    secondary: "#f5f5f5",
    accent: "#ff6600",
  },
  imagePrompt: "Decorative poster backdrop with a centered blank photo zone.",
};

const analysisOnlyClient: GenerationClient = {
  chat: {
    completions: {
      create: async () => ({
        choices: [{ message: { content: JSON.stringify(analysis) } }],
      }),
    },
  },
};

const imageOnlyClient: GenerationClient = {
  chat: {
    completions: {
      create: async () => ({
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
    },
  },
};

let pipelineCallCount = 0;
const pipelineClient: GenerationClient = {
  chat: {
    completions: {
      create: async () => {
        pipelineCallCount += 1;
        if (pipelineCallCount === 1) {
          return {
            choices: [{ message: { content: JSON.stringify(analysis) } }],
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
};

const parsed = parseGenerationRequest({
  sceneId: "product-show",
  imageBase64: "ZmFrZQ==",
  style: "professional",
});

const tinySvgBase64 = Buffer.from(
  [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1">',
    '<rect width="1" height="1" fill="#f5f5f5"/>',
    "</svg>",
  ].join(""),
).toString("base64");

const analysisPrompt: string = buildAnalysisPrompt(input);
const imagePrompt: string = buildImageGenPrompt(analysis);
const analysisResultPromise: Promise<AnalysisResult> = analyzeImage(analysisOnlyClient, input);
const backgroundPromise: Promise<string> = generateBackground(imageOnlyClient, analysis);
const draftPromise = generatePoster(pipelineClient, parsed).then((draft) => draft.backgroundBase64);
const composedPromise: Promise<string> = composePoster(tinySvgBase64, tinySvgBase64, analysis, {
  contact: "wechat: glowlab",
});

void analysisPrompt;
void imagePrompt;

async function main(): Promise<void> {
  await Promise.all([analysisResultPromise, backgroundPromise, draftPromise, composedPromise]);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
