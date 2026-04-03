import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageJson = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);

assert.equal(
  packageJson.dependencies?.["@anthropic-ai/sdk"],
  undefined,
  "package.json should not keep @anthropic-ai/sdk.",
);

assert.equal(
  existsSync(new URL("../src/lib/copywriting/anthropicClient.ts", import.meta.url)),
  false,
  "anthropicClient.ts should be removed.",
);

async function collectSourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectSourceFiles(fullPath)));
      continue;
    }

    if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) {
      files.push(fullPath);
    }
  }

  return files;
}

const sourceRoot = fileURLToPath(new URL("../src", import.meta.url));
const sourceFiles = await collectSourceFiles(sourceRoot);

for (const filePath of sourceFiles) {
  const content = await readFile(filePath, "utf8");
  assert.equal(
    /anthropic/i.test(content),
    false,
    `Unexpected anthropic reference in ${filePath}`,
  );
}

console.log("anthropic cleanup verification passed");
