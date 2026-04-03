import {
  normalizeCopywritingKeywords,
  type CopyGuideCopy,
  type CopyStyle,
} from "./model.ts";

export type CopywritingPayload = {
  copies: CopyGuideCopy[];
};

export type CopywritingRequest = {
  sceneId: string;
  keywords: string;
};

export type CopywritingRequestOptions = {
  timeoutMs?: number;
};

type FetchLike = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

const DEFAULT_COPYWRITING_TIMEOUT_MS = 15000;
const COPYWRITING_TIMEOUT_MESSAGE = "AI copywriting request timed out. Please retry.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCopyStyle(value: unknown): value is CopyStyle {
  return value === "professional" || value === "friendly" || value === "fun";
}

function isCopywritingPayload(value: unknown): value is CopywritingPayload {
  if (!isRecord(value) || !Array.isArray(value.copies)) {
    return false;
  }

  return value.copies.every(
    (copy) =>
      isRecord(copy) &&
      isCopyStyle(copy.style) &&
      typeof copy.text === "string",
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
    return "AI service is not configured. Set EZMODEL_API_KEY in .env.local.";
  }

  if (status >= 500) {
    return "AI generation service is temporarily unavailable. Please retry.";
  }

  return message || "AI copywriting generation failed. Please retry.";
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
          reject(new Error(COPYWRITING_TIMEOUT_MESSAGE));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export async function requestCopywriting(
  fetchImpl: FetchLike,
  input: CopywritingRequest,
  options: CopywritingRequestOptions = {},
): Promise<CopywritingPayload> {
  const keywords = normalizeCopywritingKeywords(input.keywords);
  if (!keywords) {
    throw new Error("Enter product keywords before generating copy.");
  }

  const response = await runWithTimeout(
    fetchImpl("/api/copywriting", {
      method: "POST",
      headers: {
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sceneId: input.sceneId,
        keywords,
      }),
    }),
    options.timeoutMs ?? DEFAULT_COPYWRITING_TIMEOUT_MS,
  );
  const body = await readResponseJson(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(body, response.status));
  }

  if (!isCopywritingPayload(body)) {
    throw new Error("AI service returned an invalid result. Please retry.");
  }

  return {
    copies: body.copies.map((copy) => ({
      style: copy.style,
      text: copy.text,
    })),
  };
}