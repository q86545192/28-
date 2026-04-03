import { getModelId } from "../ai/geminiClient.ts";

import { categories } from "../../data/categories.ts";
import { scenes } from "../../data/scenes.ts";

export const COPYWRITING_MODEL = getModelId();

const DEFAULT_STYLE_ORDER = ["professional", "friendly", "fun"] as const;
const CATEGORY_TEMPLATE_FOCUS = {
  product: "围绕主图、价格、核心卖点和使用场景来组织表达。",
  sales: "围绕成交信号、真实记录、热度证明和感谢反馈来组织表达。",
  review: "围绕用户评价、复购信号、推荐关系和可信反馈来组织表达。",
  team: "围绕团队实力、成长状态、授权证明和活动氛围来组织表达。",
  personal: "围绕真实日常、成长状态、信任感和个人表达来组织表达。",
  marketing: "围绕活动亮点、节日氛围、互动引导和转化提醒来组织表达。",
} as const;

type DefaultStyle = (typeof DEFAULT_STYLE_ORDER)[number];

type ScenePromptContext = {
  sceneId: string;
  sceneName: string;
  sceneDescription: string;
  categoryName: string;
  categoryDescription: string;
  templateFocus: string;
};

export type CopyStyle = DefaultStyle;

export type CopywritingRequestInput = {
  sceneId: string;
  keywords: string;
  style?: CopyStyle;
};

export type CopywritingCopy = {
  style: CopyStyle;
  text: string;
};

export type CopywritingPayload = {
  copies: CopywritingCopy[];
};

export type CopywritingCreateParams = {
  model: string;
  temperature: number;
  messages: Array<{
    role: "system" | "user";
    content: string;
  }>;
};

export type CopywritingCompletion = {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
};

export type CopywritingClient = {
  chat: {
    completions: {
      create: (params: CopywritingCreateParams) => Promise<CopywritingCompletion>;
    };
  };
};

export class CopywritingInputError extends Error {}

export class CopywritingConfigError extends Error {}

export class CopywritingUpstreamError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCopyStyle(value: unknown): value is CopyStyle {
  return typeof value === "string" && DEFAULT_STYLE_ORDER.includes(value as CopyStyle);
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function clipCopyText(text: string): string {
  return normalizeText(text).slice(0, 200);
}

function getOrderedStyles(preferredStyle?: CopyStyle): CopyStyle[] {
  if (!preferredStyle) {
    return [...DEFAULT_STYLE_ORDER];
  }

  return [
    preferredStyle,
    ...DEFAULT_STYLE_ORDER.filter((style) => style !== preferredStyle),
  ];
}

function getScenePromptContext(sceneId: string): ScenePromptContext {
  const scene = scenes.find((candidate) => candidate.id === sceneId);
  if (!scene) {
    throw new CopywritingInputError(`Unknown sceneId "${sceneId}".`);
  }

  const category = categories.find((candidate) => candidate.id === scene.category);
  if (!category) {
    throw new CopywritingInputError(`Unknown category for sceneId "${sceneId}".`);
  }

  return {
    sceneId: scene.id,
    sceneName: scene.name,
    sceneDescription: scene.description,
    categoryName: category.name,
    categoryDescription: category.description,
    templateFocus: CATEGORY_TEMPLATE_FOCUS[scene.category],
  };
}

function extractJsonBlock(rawText: string): string {
  const unfenced = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");

  if (start === -1 || end === -1 || end < start) {
    throw new CopywritingUpstreamError("Upstream response did not contain JSON.");
  }

  return unfenced.slice(start, end + 1);
}

function normalizePayloadCopies(
  copies: unknown,
  preferredStyle?: CopyStyle,
): CopywritingPayload {
  if (!Array.isArray(copies)) {
    throw new CopywritingUpstreamError("Upstream response did not return copies.");
  }

  const copyMap = new Map<CopyStyle, string>();

  for (const candidate of copies) {
    if (!isRecord(candidate) || !isCopyStyle(candidate.style)) {
      throw new CopywritingUpstreamError("Upstream response returned an invalid style.");
    }

    if (typeof candidate.text !== "string") {
      throw new CopywritingUpstreamError("Upstream response returned a non-text copy.");
    }

    copyMap.set(candidate.style, clipCopyText(candidate.text));
  }

  const orderedStyles = getOrderedStyles(preferredStyle);
  if (!orderedStyles.every((style) => copyMap.has(style))) {
    throw new CopywritingUpstreamError("Upstream response missed one or more styles.");
  }

  return {
    copies: orderedStyles.map((style) => ({
      style,
      text: copyMap.get(style) ?? "",
    })),
  };
}

function buildSystemPrompt(
  context: ScenePromptContext,
  orderedStyles: CopyStyle[],
): string {
  return [
    "你是一个资深中文朋友圈营销文案助手。",
    `当前场景：${context.sceneName}（${context.sceneId}）。`,
    `场景说明：${context.sceneDescription}`,
    `分类：${context.categoryName}。${context.categoryDescription}`,
    `模板表达重点：${context.templateFocus}`,
    `必须输出 3 条文案，风格依次覆盖：${orderedStyles.join(", ")}。`,
    "每条文案都必须和当前场景强相关，不能串到别的场景。",
    "每条文案都要自然带上合适的 emoji。",
    "每条文案长度必须不超过 200 个字符。",
    "只返回 JSON，不要返回 Markdown，不要解释。",
    'JSON 格式必须是：{"copies":[{"style":"professional","text":"..."},{"style":"friendly","text":"..."},{"style":"fun","text":"..."}]}。',
  ].join("\n");
}

function buildUserPrompt(
  context: ScenePromptContext,
  input: CopywritingRequestInput,
  orderedStyles: CopyStyle[],
): string {
  return [
    `请基于“${context.sceneName}”场景生成朋友圈文案。`,
    `产品/主题关键词：${input.keywords}`,
    `优先风格顺序：${orderedStyles.join(", ")}。`,
    "文案要能直接配合当前海报发布，语气自然、明确、有转化感。",
  ].join("\n");
}

function readMessageContent(completion: CopywritingCompletion): string {
  const content = completion.choices?.[0]?.message?.content;
  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    const merged = content
      .filter((part) => isRecord(part) && part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("")
      .trim();

    if (merged) {
      return merged;
    }
  }

  throw new CopywritingUpstreamError("Upstream response did not return message content.");
}

export function parseCopywritingRequest(body: unknown): CopywritingRequestInput {
  if (!isRecord(body)) {
    throw new CopywritingInputError("Request body must be a JSON object.");
  }

  if (typeof body.sceneId !== "string" || body.sceneId.trim().length === 0) {
    throw new CopywritingInputError("sceneId is required.");
  }

  if (typeof body.keywords !== "string" || body.keywords.trim().length === 0) {
    throw new CopywritingInputError("keywords is required.");
  }

  if (body.style !== undefined && !isCopyStyle(body.style)) {
    throw new CopywritingInputError("style must be professional, friendly, or fun.");
  }

  const sceneId = body.sceneId.trim();
  getScenePromptContext(sceneId);

  return {
    sceneId,
    keywords: normalizeText(body.keywords),
    style: body.style,
  };
}

export function buildCopywritingPrompt(
  input: CopywritingRequestInput,
): { system: string; user: string } {
  const context = getScenePromptContext(input.sceneId);
  const orderedStyles = getOrderedStyles(input.style);

  return {
    system: buildSystemPrompt(context, orderedStyles),
    user: buildUserPrompt(context, input, orderedStyles),
  };
}

export function extractCopywritingPayload(
  rawText: string,
  preferredStyle?: CopyStyle,
): CopywritingPayload {
  const jsonBlock = extractJsonBlock(rawText);

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonBlock);
  } catch {
    throw new CopywritingUpstreamError("Upstream response returned invalid JSON.");
  }

  if (!isRecord(parsed)) {
    throw new CopywritingUpstreamError("Upstream response returned an invalid payload.");
  }

  return normalizePayloadCopies(parsed.copies, preferredStyle);
}

export async function generateCopywriting(
  client: CopywritingClient,
  input: CopywritingRequestInput,
): Promise<CopywritingPayload> {
  const prompt = buildCopywritingPrompt(input);

  try {
    const completion = await client.chat.completions.create({
      model: COPYWRITING_MODEL,
      temperature: 0.8,
      messages: [
        {
          role: "system",
          content: prompt.system,
        },
        {
          role: "user",
          content: prompt.user,
        },
      ],
    });
    const rawText = readMessageContent(completion);

    return extractCopywritingPayload(rawText, input.style);
  } catch (error) {
    if (
      error instanceof CopywritingInputError ||
      error instanceof CopywritingConfigError ||
      error instanceof CopywritingUpstreamError
    ) {
      throw error;
    }

    if (error instanceof Error) {
      throw new CopywritingUpstreamError(error.message);
    }

    throw new CopywritingUpstreamError("Failed to generate copywriting.");
  }
}
