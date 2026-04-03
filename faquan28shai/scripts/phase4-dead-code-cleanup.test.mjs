import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, "..");

const tscJs = path.join(projectRoot, "node_modules", "typescript", "lib", "tsc.js");
const tsc = spawnSync(
  process.execPath,
  [tscJs, "--noEmit", "--pretty", "false"],
  {
    cwd: projectRoot,
    encoding: "utf8",
  },
);
assert.equal(
  tsc.status,
  0,
  `全项目 tsc --noEmit 应通过（Phase4 清理后）。\nstdout:\n${tsc.stdout}\nstderr:\n${tsc.stderr}`,
);

const pkg = JSON.parse(
  await readFile(path.join(projectRoot, "package.json"), "utf8"),
);
assert.equal(
  pkg.dependencies?.fabric,
  undefined,
  "package.json 不应再声明 fabric 依赖",
);

const templatesDir = path.join(projectRoot, "public", "templates");
if (existsSync(templatesDir)) {
  const entries = readdirSync(templatesDir, { withFileTypes: true });
  const nonEmpty = entries.some((e) => {
    if (e.isFile()) return true;
    const sub = path.join(templatesDir, e.name);
    try {
      return readdirSync(sub).length > 0;
    } catch {
      return true;
    }
  });
  assert.equal(
    nonEmpty,
    false,
    "public/templates 应为空目录或已删除（无模板 JSON 残留）",
  );
}

console.log("phase4 dead code cleanup verification passed");
