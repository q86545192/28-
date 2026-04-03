import type {
  AnalysisResult,
  GenerationSceneId,
  GenerationStyle,
  PosterResult,
} from "@/types/generation";

export type PosterGenerationRequest = {
  sceneId: GenerationSceneId;
  image: File;
  brandName?: string;
  contact?: string;
  customInput?: string;
  style: GenerationStyle;
};

export type PosterGenerationOptions = {
  timeoutMs?: number;
};

export const DEFAULT_POSTER_GENERATION_TIMEOUT_MS = 60_000;

type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const GENERATION_TIMEOUT_MESSAGE = "AI 生成超时，请重试。";
const GENERATION_NETWORK_MESSAGE = "网络连接已断开，请检查后重试。";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeOptionalText(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function isAnalysisColorScheme(
  value: unknown,
): value is AnalysisResult["colorScheme"] {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.primary === "string" &&
    typeof value.secondary === "string" &&
    typeof value.accent === "string"
  );
}

function isAnalysisResult(value: unknown): value is AnalysisResult {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.slogan === "string" &&
    typeof value.subtitle === "string" &&
    typeof value.cta === "string" &&
    typeof value.imagePrompt === "string" &&
    isAnalysisColorScheme(value.colorScheme)
  );
}

function isPosterApiResult(value: unknown): value is PosterResult {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.sceneId === "string" &&
    typeof value.posterBase64 === "string" &&
    isAnalysisResult(value.analysis)
  );
}

async function readResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function getErrorMessage(body: unknown, status: number): string {
  const message =
    isRecord(body) && typeof body.error === "string" ? body.error : "";

  if (message.includes("EZMODEL_API_KEY")) {
    return "AI 服务未配置，请检查 EZMODEL_API_KEY。";
  }

  if (status >= 500) {
    return "AI 服务暂时不可用，请稍后重试。";
  }

  return message || "海报生成失败，请重试。";
}

function isNetworkFailure(error: unknown): boolean {
  if (error instanceof TypeError) {
    return true;
  }

  if (!(error instanceof Error)) {
    return false;
  }

  return /failed to fetch|fetch failed|network/i.test(error.message);
}

async function runWithTimeout<T>(
  operation: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(GENERATION_TIMEOUT_MESSAGE));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

function toBinaryString(bytes: Uint8Array): string {
  let result = "";

  for (let index = 0; index < bytes.length; index += 0x8000) {
    const chunk = bytes.subarray(index, index + 0x8000);

    for (let chunkIndex = 0; chunkIndex < chunk.length; chunkIndex += 1) {
      result += String.fromCharCode(chunk[chunkIndex] ?? 0);
    }
  }

  return result;
}

export async function fileToBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  return btoa(toBinaryString(new Uint8Array(buffer)));
}

export function getGenerationLoadingLabel(elapsedMs: number): string {
  if (elapsedMs < 5000) {
    return "正在分析图片...";
  }

  if (elapsedMs < 15_000) {
    return "正在生成海报设计...";
  }

  return "正在合成最终海报...";
}

export async function requestPosterGeneration(
  fetchImpl: FetchLike,
  input: PosterGenerationRequest,
  options: PosterGenerationOptions = {},
): Promise<PosterResult> {
  let response: Response;

  try {
    response = await runWithTimeout(
      fileToBase64(input.image).then((imageBase64) =>
        fetchImpl("/api/generate-poster", {
          method: "POST",
          headers: {
            "content-type": "application/json",
          },
          body: JSON.stringify({
            sceneId: input.sceneId,
            imageBase64,
            brandName: normalizeOptionalText(input.brandName),
            contact: normalizeOptionalText(input.contact),
            customInput: normalizeOptionalText(input.customInput),
            style: input.style,
          }),
        }),
      ),
      options.timeoutMs ?? DEFAULT_POSTER_GENERATION_TIMEOUT_MS,
    );
  } catch (error) {
    if (error instanceof Error && error.message === GENERATION_TIMEOUT_MESSAGE) {
      throw error;
    }

    if (isNetworkFailure(error)) {
      throw new Error(GENERATION_NETWORK_MESSAGE);
    }

    throw error;
  }

  const body = await readResponseJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body, response.status));
  }

  if (!isPosterApiResult(body)) {
    throw new Error("AI 返回结果无效，请重试。");
  }

  return {
    sceneId: body.sceneId,
    posterBase64: body.posterBase64,
    analysis: body.analysis,
  };
}
