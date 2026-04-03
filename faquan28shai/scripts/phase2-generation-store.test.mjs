import assert from "node:assert/strict";

import { createGenerationStore } from "../src/stores/generationStore.ts";

const analysis = {
  slogan: "主标题",
  subtitle: "副标题",
  cta: "立即咨询",
  colorScheme: {
    primary: "#111111",
    secondary: "#eeeeee",
    accent: "#ff4400",
  },
  imagePrompt: "Decorative background only.",
};

const store = createGenerationStore();
const initial = store.getState();

assert.equal(
  initial.posterBase64,
  null,
  "default posterBase64 should be null",
);
assert.equal(initial.analysis, null, "default analysis should be null");
assert.equal(
  Object.prototype.hasOwnProperty.call(initial, "templateId"),
  false,
  "state must not expose templateId",
);
assert.equal(
  typeof initial.setTemplateId,
  "undefined",
  "setTemplateId must be removed",
);
assert.equal(
  Object.prototype.hasOwnProperty.call(initial, "result"),
  false,
  "old result payload field must be removed",
);

store.getState().setResult({
  sceneId: "product-show",
  posterBase64: "cG9zdGVy",
  analysis,
});

const after = store.getState();
assert.equal(after.posterBase64, "cG9zdGVy");
assert.deepEqual(after.analysis, analysis);
assert.equal(after.sceneId, "product-show");
assert.equal(after.status, "idle");
assert.equal(after.errorMessage, null);

store.getState().setSceneId("agent-show");
assert.equal(store.getState().sceneId, "agent-show");
assert.equal(store.getState().posterBase64, null);
assert.equal(store.getState().analysis, null);

console.log("phase2 generation store verification passed");
