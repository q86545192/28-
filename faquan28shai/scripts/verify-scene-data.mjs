import assert from "node:assert/strict";

import { categories } from "../src/data/categories.ts";
import { scenes } from "../src/data/scenes.ts";

const expectedCategoryOrder = [
  "product",
  "sales",
  "review",
  "team",
  "personal",
  "marketing",
];

const expectedCategoryNames = new Map([
  ["product", "产品展示类"],
  ["sales", "销售成果类"],
  ["review", "用户口碑类"],
  ["team", "团队运营类"],
  ["personal", "个人品牌类"],
  ["marketing", "营销互动类"],
]);

const expectedCounts = new Map([
  ["product", 5],
  ["sales", 5],
  ["review", 2],
  ["team", 5],
  ["personal", 5],
  ["marketing", 5],
]);

assert.deepEqual(
  categories.map((category) => category.id),
  expectedCategoryOrder,
  "Category order mismatch",
);
assert.equal(categories.length, 6, "Category count mismatch");
assert.equal(scenes.length, 27, "Scene count mismatch");

const sceneIds = new Set();
for (const scene of scenes) {
  assert.ok(!sceneIds.has(scene.id), `Duplicate scene id: ${scene.id}`);
  sceneIds.add(scene.id);
  assert.equal(scene.templateCount, 0, `templateCount must be 0 for ${scene.id}`);
  assert.deepEqual(
    scene.copywritingSamples,
    [],
    `copywritingSamples must be empty for ${scene.id}`,
  );
}

assert.ok(!sceneIds.has("recommendation-show"), "recommendation-show should be removed");

const goodReviewScene = scenes.find((scene) => scene.id === "good-review");
assert.equal(goodReviewScene?.name, "晒推荐");

const agentShowScene = scenes.find((scene) => scene.id === "agent-show");
assert.equal(agentShowScene?.name, "晒团队");
assert.ok(!agentShowScene?.description.includes("代理"));

for (const scene of scenes) {
  assert.notEqual(scene.name, "晒好评", "legacy scene name should be removed");
  assert.notEqual(scene.name, "晒代理", "legacy scene name should be removed");
}

for (const category of categories) {
  assert.equal(
    category.name,
    expectedCategoryNames.get(category.id),
    `Unexpected category name for ${category.id}`,
  );

  const expectedCount = expectedCounts.get(category.id);
  assert.notEqual(expectedCount, undefined, `Missing expected count for ${category.id}`);
  assert.equal(category.scenes.length, expectedCount, `Scene count mismatch for ${category.id}`);

  const filteredScenes = scenes.filter((scene) => scene.category === category.id);
  assert.deepEqual(
    category.scenes.map((scene) => scene.id),
    filteredScenes.map((scene) => scene.id),
    `Derived category scenes mismatch for ${category.id}`,
  );

  assert.ok(
    !category.description.includes("好评"),
    `Category description should not include legacy wording: ${category.id}`,
  );
  assert.ok(
    !category.description.includes("代理"),
    `Category description should not include legacy wording: ${category.id}`,
  );

  for (const scene of category.scenes) {
    assert.equal(scene.category, category.id, `Scene ${scene.id} mapped to wrong category`);
  }
}

const distribution = expectedCategoryOrder
  .map((categoryId) => `${categoryId}:${expectedCounts.get(categoryId)}`)
  .join(", ");

console.log(`Verified scene data: categories=${categories.length}, scenes=${scenes.length}`);
console.log(`Distribution: ${distribution}`);
