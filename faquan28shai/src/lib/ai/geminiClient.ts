import OpenAI from "openai";

const DEFAULT_EZMODEL_BASE_URL = "https://www.ezmodel.cloud/v1";
const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-image-preview";

export class GeminiConfigError extends Error {}

export function createGeminiClient(
  env: NodeJS.ProcessEnv = process.env,
): OpenAI {
  const apiKey = env.EZMODEL_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiConfigError("EZMODEL_API_KEY is not configured.");
  }

  const baseURL = env.EZMODEL_BASE_URL?.trim() || DEFAULT_EZMODEL_BASE_URL;

  return new OpenAI({
    apiKey,
    baseURL,
  });
}

export function getModelId(env: NodeJS.ProcessEnv = process.env): string {
  return env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
}
