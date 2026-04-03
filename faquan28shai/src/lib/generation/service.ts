import { getModelId } from "../ai/geminiClient.ts";
import type {
  AnalysisResult,
  GenerationInput,
  GenerationSceneId,
  GenerationStyle,
} from "../../types/generation.ts";

import { buildAnalysisPrompt, buildImageGenPrompt } from "./prompts.ts";

export const GENERATION_MODEL = getModelId();

const generationSceneIds = new Set<GenerationSceneId>([
  "product-show",
  "agent-show",
  "good-review",
]);
const generationStyles = new Set<GenerationStyle>([
  "professional",
  "friendly",
  "fun",
]);

export type GenerationMessageContent =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export type GenerationCreateParams = {
  model: string;
  temperature: number;
  messages: Array<{
    role: "user";
    content: GenerationMessageContent[];
  }>;
};

export type GenerationCompletion = {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
  candidates?: Array<{
    content?: {
      parts?: unknown;
    };
  }>;
};

export type GenerationClient = {
  chat: {
    completions: {
      create: (params: GenerationCreateParams) => Promise<GenerationCompletion>;
    };
  };
};

export class GenerationInputError extends Error {}

export class GenerationConfigError extends Error {}

export class GenerationUpstreamError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isGenerationSceneId(value: unknown): value is GenerationSceneId {
  return typeof value === "string" && generationSceneIds.has(value as GenerationSceneId);
}

function isGenerationStyle(value: unknown): value is GenerationStyle {
  return typeof value === "string" && generationStyles.has(value as GenerationStyle);
}

function normalizeOptionalText(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim();
  return normalized ? normalized : undefined;
}

function mergeTextParts(parts: unknown): string | undefined {
  if (!Array.isArray(parts)) {
    return undefined;
  }

  const merged = parts
    .map((part) => {
      if (typeof part === "string") {
        return part;
      }

      if (!isRecord(part) || typeof part.text !== "string") {
        return "";
      }

      return part.text;
    })
    .join("")
    .trim();

  return merged || undefined;
}

function readMessageContent(completion: GenerationCompletion): string {
  const content = completion.choices?.[0]?.message?.content;
  if (typeof content === "string" && content.trim()) {
    return content;
  }

  if (Array.isArray(content)) {
    const choiceText = mergeTextParts(content);
    if (choiceText) {
      return choiceText;
    }
  }

  const parts = completion.candidates?.[0]?.content?.parts;
  if (parts !== undefined) {
    const candidateText = mergeTextParts(parts);
    if (candidateText) {
      return candidateText;
    }
  }

  const snapshot = JSON.stringify(completion, null, 2).slice(0, 500);
  throw new GenerationUpstreamError(
    `Upstream response did not return message content. Response snapshot: ${snapshot}`,
  );
}

export function extractJsonFromResponse(rawText: string): string {
  const unfenced = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");

  if (start === -1 || end === -1 || end < start) {
    throw new GenerationUpstreamError("Upstream response did not contain JSON.");
  }

  return unfenced.slice(start, end + 1);
}

function requireNonEmptyString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new GenerationUpstreamError(`Upstream analysis response missing valid ${field}.`);
  }

  return value.trim();
}

export function parseAnalysisResponse(rawText: string): AnalysisResult {
  let jsonPayload: string;
  try {
    jsonPayload = extractJsonFromResponse(rawText);
  } catch (error) {
    if (error instanceof GenerationUpstreamError) {
      throw error;
    }

    throw new GenerationUpstreamError("Upstream response returned invalid JSON.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonPayload);
  } catch {
    throw new GenerationUpstreamError("Upstream response returned invalid JSON.");
  }

  if (!isRecord(parsed)) {
    throw new GenerationUpstreamError("Upstream analysis response returned invalid payload.");
  }

  if (!isRecord(parsed.colorScheme)) {
    throw new GenerationUpstreamError("Upstream analysis response missing colorScheme.");
  }

  return {
    slogan: requireNonEmptyString(parsed.slogan, "slogan"),
    subtitle: requireNonEmptyString(parsed.subtitle, "subtitle"),
    cta: requireNonEmptyString(parsed.cta, "cta"),
    colorScheme: {
      primary: requireNonEmptyString(parsed.colorScheme.primary, "colorScheme.primary"),
      secondary: requireNonEmptyString(parsed.colorScheme.secondary, "colorScheme.secondary"),
      accent: requireNonEmptyString(parsed.colorScheme.accent, "colorScheme.accent"),
    },
    imagePrompt: requireNonEmptyString(parsed.imagePrompt, "imagePrompt"),
  };
}

function extractBase64FromDataUrl(url: string): string | undefined {
  const trimmed = url.trim();
  const match = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,([\s\S]+)$/i.exec(trimmed);
  if (!match?.[1]) {
    return undefined;
  }

  const payload = match[1].trim().replace(/\s/g, "");
  return payload || undefined;
}

/** Some OpenAI-compatible Gemini proxies return images as `![alt](data:image/jpeg;base64,...)` in message.content. */
function extractBase64FromMarkdownImage(text: string): string | undefined {
  const match =
    /!\[[^\]]*\]\(\s*data:image\/(?:png|jpeg|jpg|webp|gif);base64,\s*([A-Za-z0-9+/=\s]+)\s*\)/i.exec(
      text,
    );
  if (!match?.[1]) {
    return undefined;
  }

  const payload = match[1].replace(/\s/g, "").trim();
  return payload || undefined;
}

function readInlineDataPayload(inline: unknown): string | undefined {
  if (!isRecord(inline)) {
    return undefined;
  }

  const data = inline.data;
  if (typeof data === "string" && data.trim()) {
    return data.trim();
  }

  return undefined;
}

function extractImageFromGeminiParts(parts: unknown): string | undefined {
  if (!Array.isArray(parts)) {
    return undefined;
  }

  for (const part of parts) {
    if (!isRecord(part)) {
      continue;
    }

    const inline = part.inlineData ?? part.inline_data;
    const payload = readInlineDataPayload(inline);
    if (payload) {
      return payload;
    }
  }

  return undefined;
}

function extractImageFromOpenAIMessageContent(content: unknown): string | undefined {
  if (typeof content === "string") {
    const fromMarkdown = extractBase64FromMarkdownImage(content);
    if (fromMarkdown) {
      return fromMarkdown;
    }

    return extractBase64FromDataUrl(content);
  }

  if (!Array.isArray(content)) {
    return undefined;
  }

  for (const item of content) {
    if (typeof item === "string") {
      const fromMarkdown = extractBase64FromMarkdownImage(item);
      if (fromMarkdown) {
        return fromMarkdown;
      }

      const fromDataUrl = extractBase64FromDataUrl(item);
      if (fromDataUrl) {
        return fromDataUrl;
      }

      continue;
    }

    if (!isRecord(item)) {
      continue;
    }

    if (item.type === "text" && typeof item.text === "string") {
      const fromMarkdown = extractBase64FromMarkdownImage(item.text);
      if (fromMarkdown) {
        return fromMarkdown;
      }
    }

    if (item.type === "image_url" && isRecord(item.image_url)) {
      const url = item.image_url.url;
      if (typeof url === "string") {
        const fromDataUrl = extractBase64FromDataUrl(url);
        if (fromDataUrl) {
          return fromDataUrl;
        }
      }
    }

    const nestedParts = extractImageFromGeminiParts([item]);
    if (nestedParts) {
      return nestedParts;
    }

    const inline = item.inlineData ?? item.inline_data;
    const fromInline = readInlineDataPayload(inline);
    if (fromInline) {
      return fromInline;
    }
  }

  return undefined;
}

export function extractInlineImageBase64(completion: GenerationCompletion): string {
  const candidateList = completion.candidates;
  if (Array.isArray(candidateList)) {
    for (const candidate of candidateList) {
      if (!isRecord(candidate)) {
        continue;
      }

      const parts = candidate.content?.parts;
      const fromParts = extractImageFromGeminiParts(parts);
      if (fromParts) {
        return fromParts;
      }
    }
  }

  const choiceList = completion.choices;
  if (Array.isArray(choiceList)) {
    for (const choice of choiceList) {
      if (!isRecord(choice)) {
        continue;
      }

      const message = choice.message;
      if (!isRecord(message)) {
        continue;
      }

      const fromMessage = extractImageFromOpenAIMessageContent(message.content);
      if (fromMessage) {
        return fromMessage;
      }
    }
  }

  const snapshot = JSON.stringify(completion, null, 2).slice(0, 800);
  throw new GenerationUpstreamError(
    `Upstream image response did not return image parts. Response snapshot: ${snapshot}`,
  );
}

export function parseGenerationRequest(body: unknown): GenerationInput {
  if (!isRecord(body)) {
    throw new GenerationInputError("Request body must be a JSON object.");
  }

  if (!isGenerationSceneId(body.sceneId)) {
    throw new GenerationInputError("sceneId is invalid.");
  }

  if (typeof body.imageBase64 !== "string" || body.imageBase64.trim().length === 0) {
    throw new GenerationInputError("imageBase64 is required.");
  }

  if (!isGenerationStyle(body.style)) {
    throw new GenerationInputError("style must be professional, friendly, or fun.");
  }

  return {
    sceneId: body.sceneId,
    imageBase64: body.imageBase64.trim(),
    brandName: normalizeOptionalText(body.brandName),
    contact: normalizeOptionalText(body.contact),
    customInput: normalizeOptionalText(body.customInput),
    style: body.style,
  };
}

export async function analyzeImage(
  client: GenerationClient,
  input: GenerationInput,
): Promise<AnalysisResult> {
  const prompt = buildAnalysisPrompt({
    sceneId: input.sceneId,
    brandName: input.brandName,
    contact: input.contact,
    customInput: input.customInput,
    style: input.style,
  });

  const completion = await client.chat.completions.create({
    model: GENERATION_MODEL,
    temperature: 0.4,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: {
              url: `data:image/png;base64,${input.imageBase64}`,
            },
          },
        ],
      },
    ],
  });

  return parseAnalysisResponse(readMessageContent(completion));
}

export async function generateBackground(
  client: GenerationClient,
  analysis: AnalysisResult,
  userImageBase64: string,
): Promise<string> {
  const prompt = buildImageGenPrompt(analysis);
  const completion = await client.chat.completions.create({
    model: GENERATION_MODEL,
    temperature: 0.4,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          {
            type: "image_url",
            image_url: { url: `data:image/png;base64,${userImageBase64}` },
          },
        ],
      },
    ],
  });

  return extractInlineImageBase64(completion);
}

export async function generatePoster(
  client: GenerationClient,
  input: GenerationInput,
): Promise<{
  sceneId: GenerationSceneId;
  backgroundBase64: string;
  analysis: AnalysisResult;
}> {
  if (!generationSceneIds.has(input.sceneId)) {
    throw new GenerationInputError("sceneId is invalid.");
  }

  try {
    const analysis = await analyzeImage(client, input);
    const backgroundBase64 = await generateBackground(client, analysis, input.imageBase64);

    return {
      sceneId: input.sceneId,
      backgroundBase64,
      analysis,
    };
  } catch (error) {
    if (
      error instanceof GenerationInputError ||
      error instanceof GenerationConfigError ||
      error instanceof GenerationUpstreamError
    ) {
      throw error;
    }

    if (error instanceof Error) {
      throw new GenerationUpstreamError(error.message);
    }

    throw new GenerationUpstreamError("Failed to generate poster.");
  }
}
