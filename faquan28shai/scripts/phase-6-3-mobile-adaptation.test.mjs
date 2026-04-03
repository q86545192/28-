import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");

async function readSource(relativePath) {
  return readFile(path.join(projectRoot, relativePath), "utf8");
}

const resultPageSource = await readSource("src/app/result/page.tsx");
assert.match(resultPageSource, /w-full[^"\n]*sm:w-auto/);

const copyGuideSource = await readSource("src/components/copywriting/CopyGuide.tsx");
assert.match(copyGuideSource, /sm:grid-cols-2 xl:grid-cols-3/);
assert.match(copyGuideSource, /fixed inset-x-4 bottom-4/);
assert.match(copyGuideSource, /sm:left-auto sm:right-4/);

console.log("phase 6.3 mobile adaptation verification passed");
