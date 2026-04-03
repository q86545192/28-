import { sceneInputSchemas } from "../src/data/scenes.ts";
import type {
  AnalysisResult,
  GenerationInput,
  GenerationSceneId,
  PosterResult,
  SceneInputSchema,
} from "../src/types/generation.ts";

const schemaMap: Record<GenerationSceneId, SceneInputSchema> = sceneInputSchemas;

const input: GenerationInput = {
  sceneId: "product-show",
  imageBase64: "ZmFrZS1pbWFnZQ==",
  brandName: "Glow Lab",
  contact: "wechat: glowlab",
  customInput: "light, long lasting",
  style: "professional",
};

const analysis: AnalysisResult = {
  slogan: "Light and easy",
  subtitle: "Poster copy generated from product image analysis",
  cta: "Contact now",
  colorScheme: {
    primary: "#111111",
    secondary: "#f5f5f5",
    accent: "#ff6600",
  },
  imagePrompt: "A 3:4 decorative poster background with a centered blank photo area.",
};

const result: PosterResult = {
  sceneId: input.sceneId,
  posterBase64: "ZmFrZS1wb3N0ZXI=",
  analysis,
};

void schemaMap;
void result;
