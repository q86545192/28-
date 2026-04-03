import assert from "node:assert/strict";

import { scenes } from "../src/data/scenes.ts";

let createModelModule = null;

try {
  createModelModule = await import("../src/components/create/model.ts");
} catch {
  createModelModule = null;
}

assert.equal(
  typeof createModelModule?.getCreateScenes,
  "function",
  "getCreateScenes should be exported.",
);
assert.equal(
  typeof createModelModule?.getStyleOptions,
  "function",
  "getStyleOptions should be exported.",
);
assert.equal(
  typeof createModelModule?.getCreateNextStepState,
  "function",
  "getCreateNextStepState should be exported.",
);
assert.equal(
  typeof createModelModule?.buildCreateSceneHref,
  "function",
  "buildCreateSceneHref should be exported.",
);

const {
  buildCreateSceneHref,
  getCreateNextStepState,
  getCreateScenes,
  getStyleOptions,
} = createModelModule;

assert.deepEqual(
  getCreateScenes(scenes).map((scene) => ({
    id: scene.id,
    name: scene.name,
  })),
  [
    { id: "product-show", name: "晒产品" },
    { id: "agent-show", name: "晒团队" },
    { id: "good-review", name: "晒推荐" },
  ],
);

assert.deepEqual(getStyleOptions(), [
  {
    value: "professional",
    label: "专业",
    description: "更克制，适合正式成交与品牌表达。",
  },
  {
    value: "friendly",
    label: "亲和",
    description: "更自然，适合日常种草与关系维护。",
  },
  {
    value: "fun",
    label: "趣味",
    description: "更轻松，适合拉近距离和提升互动。",
  },
]);

assert.deepEqual(
  getCreateNextStepState({
    uploadedImage: null,
    sceneId: null,
  }),
  {
    canContinue: false,
    href: null,
    disabledReason: "missing-image",
  },
);

assert.deepEqual(
  getCreateNextStepState({
    uploadedImage: new File(["poster"], "poster.png", { type: "image/png" }),
    sceneId: null,
  }),
  {
    canContinue: false,
    href: null,
    disabledReason: "missing-scene",
  },
);

assert.deepEqual(
  getCreateNextStepState({
    uploadedImage: new File(["poster"], "poster.png", { type: "image/png" }),
    sceneId: "product-show",
  }),
  {
    canContinue: true,
    href: "/create/product-show",
    disabledReason: null,
  },
);

assert.equal(buildCreateSceneHref("good-review"), "/create/good-review");

console.log("create entry model verification passed");
