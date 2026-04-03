import assert from "node:assert/strict";

import {
  GeminiConfigError,
  createGeminiClient,
  getModelId,
} from "../src/lib/ai/geminiClient.ts";

const DEFAULT_BASE_URL = "https://www.ezmodel.cloud";
const DEFAULT_MODEL = "gemini-3.1-flash-image-preview";

assert.equal(
  getModelId({ GEMINI_MODEL: "gemini-2.5-pro" }),
  "gemini-2.5-pro",
);
assert.equal(getModelId({}), DEFAULT_MODEL);

const client = createGeminiClient({
  EZMODEL_API_KEY: "test-key",
});

assert.equal(client.baseURL, DEFAULT_BASE_URL);
assert.equal(typeof client.chat.completions.create, "function");

const customBaseUrlClient = createGeminiClient({
  EZMODEL_API_KEY: "test-key",
  EZMODEL_BASE_URL: "https://proxy.example.com/v1",
});

assert.equal(customBaseUrlClient.baseURL, "https://proxy.example.com/v1");

assert.throws(
  () =>
    createGeminiClient({
      EZMODEL_API_KEY: "   ",
    }),
  GeminiConfigError,
);

console.log("gemini client verification passed");
