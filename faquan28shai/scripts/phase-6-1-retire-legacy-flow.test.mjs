import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");
const sourceRoot = path.join(projectRoot, "src");

const retiredPaths = [
  "src/app/category/[slug]/page.tsx",
  "src/app/editor/[templateId]/page.tsx",
  "src/components/editor",
  "src/components/scene-grid",
  "src/components/template-list",
  "src/lib/category-template-page.ts",
  "src/lib/route-pages.ts",
  "src/lib/canvas/editorCanvasSync.ts",
  "src/lib/canvas/imageReplacement.ts",
  "src/lib/canvas/mobileViewport.ts",
  "src/stores/editorStore.ts",
  "src/types/editor.ts",
  "src/types/type-probe.ts",
];

for (const relativePath of retiredPaths) {
  const absolutePath = path.join(projectRoot, relativePath);
  assert.equal(
    existsSync(absolutePath),
    false,
    `${relativePath} should be removed in Phase 6.1`,
  );
}

const forbiddenSnippets = [
  "@/components/editor/",
  "@/components/scene-grid/",
  "@/components/template-list/",
  "@/stores/editorStore",
  "@/lib/category-template-page",
  "@/lib/route-pages",
  "/editor/",
  "/category/",
];

function collectFiles(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const absolutePath = path.join(directory, entry);
    const entryStat = statSync(absolutePath);

    if (entryStat.isDirectory()) {
      return collectFiles(absolutePath);
    }

    return absolutePath;
  });
}

for (const sourcePath of collectFiles(sourceRoot)) {
  const source = readFileSync(sourcePath, "utf8");

  for (const snippet of forbiddenSnippets) {
    assert.equal(
      source.includes(snippet),
      false,
      `${path.relative(projectRoot, sourcePath)} still references ${snippet}`,
    );
  }
}

console.log("phase 6.1 legacy flow retirement verification passed");
