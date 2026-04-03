# Progress

## 2026-04-03（Phase4）

### Completed（Phase4）
- **4.1** 删除模板选择页与组件：`create/[sceneId]/templates/page.tsx`、`template-select/TemplatePicker.tsx`、`template-select/model.ts`；移除空目录 `template-select`。
- **4.2** 删除旧结果链路：`result/[templateId]/page.tsx`、`PosterPreview`、`ResultShell`、`ResultActions`、`actionsModel`、`model.ts`、`ResultCopywriting.tsx`；移除空目录 `components/result`。
- **4.3** 删除模板与画布基础设施：`data/templates.ts`、`lib/canvas/*`（`templateLoader`、`fabricHelper`、`exporter`）、`generation/fieldSchema.ts`、`generation/fieldLabels.ts`、`types/template.ts`、`lib/fabric-probe.ts`、`types/type-probe-v2.ts`；移除空目录 `lib/canvas`。
- **4.4** `npm uninstall fabric`，`package.json` / lockfile 已去除 fabric。
- **4.5** `Scene` / `scenes` 已无 `templateCount`、`copywritingSamples`（Phase0 已对齐，本阶段未再改数据形状）。
- **4.6** 删除 `public/templates/` 下全部模板 JSON。
- **配套**：`model.ts` 中 `buildCreateSceneHref` 指向 `/create/[sceneId]`（替代原 `buildCreateTemplatesHref`）；`tsconfig.phase3.json` 去掉已删路由；`create-entry-model.test.mjs`、`phase-6-3-mobile-adaptation.test.mjs` 改为断言新页面与 `CopyGuide`；新增 `scripts/phase4-dead-code-cleanup.test.mjs`（全量 `tsc`、无 fabric、`public/templates` 为空或不存在）。
- **脚本清理**：删除依赖已移除模块的测试（如 `result-model`、`template-picker`、`field-schema`、`fabric-*`、`generation-*.test.mjs` 旧版、`result-actions`、`exporter` 等），避免与海报管线并存时误跑失败。

### Red-Green Verification（Phase4）
- **Red（清理前）**：`node scripts/phase4-dead-code-cleanup.test.mjs` — 断言失败：全项目 `tsc --noEmit` 因旧 `result` / `fieldSchema` / `type-probe-v2` 等报错退出码非 0。
- **Green（清理后）**：
  - `node scripts/phase4-dead-code-cleanup.test.mjs`
  - `npx tsc --noEmit --pretty false`（若本地存在**删路由前**生成的 `.next`，可能残留旧类型缓存；已用删 `.next` 或 `next build` 再跑 `tsc` 验证）
  - `npx next build`
  - 回归：`node scripts/phase0-generation-schema.test.mjs`、`phase1-generation-*.test.mjs`、`phase1-generation-typecheck.mts`、`phase2-generation-store.test.mjs`、`phase3-generation-client.test.mjs`、`create-entry-model.test.mjs`、`phase-6-1-retire-legacy-flow.test.mjs`、`phase-6-2-resilience.test.mjs`、`phase-6-3-mobile-adaptation.test.mjs`
- **说明**：`phase4` 脚本内通过 `node node_modules/typescript/lib/tsc.js` 调用编译器，避免 Windows 下 `spawn npx` 无 shell 时 `status` 为 `null`。

### Current Status
- Phase4 完成：全项目类型检查与生产构建通过；权威自动化验证以 `phase0`–`phase4` 脚本 + `phase-6-*` 为准。
- 下一步为实施计划 **Phase5**（端到端与场景/错误手测）。

---

## 2026-04-03（Phase3）

### Completed（Phase3）
- **3.1** `faquan28shai/src/app/page.tsx`：仅展示 3 个主场景大卡，`SceneSelector` 点选后跳转 `/create/[sceneId]`；移除上传、风格、侧栏与「下一步：选择模板」。
- **3.2** 新建 `faquan28shai/src/app/create/[sceneId]/page.tsx`：校验 `sceneId`，按 `sceneInputSchemas` 渲染图床与动态表单项（`sellingPoints` → store `customInput`）、`StyleSelector`、「生成海报」；调用新 `requestPosterGeneration` 成功后跳转 `/result`。
- **3.3** 重写 `faquan28shai/src/components/create/generationClient.ts`：去掉 `templateId`；请求体仅 `sceneId` + `imageBase64` 等；校验 `posterBase64` + `analysis`；默认超时 `DEFAULT_POSTER_GENERATION_TIMEOUT_MS = 60000`；导出供测试使用。
- **3.4** 新建 `faquan28shai/src/app/result/page.tsx`：从 store 读 `posterBase64` / `analysis` / `sceneId`，无则重定向 `/`；3:4 展示、下载 PNG、`重新生成` 回 `/create/[sceneId]`；`CopyGuide` 初始关键词由 `analysis` 拼接。
- **3.5** `GenerationLoading.tsx` 配套文案；`getGenerationLoadingLabel` 分档 0–5s / 5–15s / 15s+。
- **兼容（已由 Phase4 收尾）**：曾用 `templates` / `result/[templateId]` 重定向；Phase4 已删除这些路由文件，仅保留 `/create/[sceneId]` 与 `/result`。
- **辅助**：`model.ts` / `SceneSelector` / `ImageUploader` / `StyleSelector` 增加可选文案 props；新增 `scripts/phase3-generation-client.test.mjs`、`tsconfig.phase3.json`。

### Red-Green Verification（Phase3）
- **Red（实现前）**：`node --experimental-strip-types scripts/phase3-generation-client.test.mjs` — 报错模块未导出 `DEFAULT_POSTER_GENERATION_TIMEOUT_MS`（当前实现与断言不一致）。
- **Green（实现后）**：
  - `node --experimental-strip-types scripts/phase3-generation-client.test.mjs`
  - `node --experimental-strip-types scripts/phase2-generation-store.test.mjs`
  - `npx tsc --pretty false -p tsconfig.phase3.json`

### Current Status（历史快照）
- Phase3 自动化脚本与 `tsconfig.phase3.json` 范围编译为绿；全项目 `tsc` 已在 **Phase4** 清理后通过（见本节上方 Phase4）。

---

## 2026-04-03

### Completed（Phase2）
- 实施计划 **Phase2 Step 2.1**：重写 `faquan28shai/src/stores/generationStore.ts`，状态改为海报管线：`posterBase64`、`analysis: AnalysisResult | null`；移除 `templateId`、`result`（旧 `PosterResultPayload`）、`setTemplateId`；`setResult` 接受 `PosterResult`；`setSceneId` 仅切换场景并清空生成结果。
- 新增 `faquan28shai/tsconfig.phase2.json`（仅 `generationStore` + `types/generation`）与 `faquan28shai/scripts/phase2-generation-store.test.mjs`。

### Red-Green Verification（Phase2）
- **Red**：在旧 store 上运行 `node --experimental-strip-types scripts/phase2-generation-store.test.mjs`，断言失败：`posterBase64` 为 `undefined`（期望 `null`）。
- **Green**：
  - `node --experimental-strip-types scripts/phase2-generation-store.test.mjs`
  - `npx tsc --pretty false -p tsconfig.phase2.json`

### Current Status（历史快照）
- Phase2 自动化脚本与范围编译均为绿；后续 Phase3/4 已接续完成（见上方章节）。

---

## 2026-04-03（Phase1 记录）

### Completed
- 实施计划 **Phase1**（新后端双步 AI + Sharp 合成）：`prompts.ts`、`service.ts`、新建 `compose.ts`、重写 `handler.ts`，`generate-poster` 路由增加 `maxDuration`。
- 依赖：`sharp` 与 `@types/sharp` 已在仓库中；`node -e "import('sharp')..."` 可正常加载。

### Red-Green Verification（Phase1）
- Green（实现后一次性验证通过）：
  - `npx tsc --pretty false -p tsconfig.phase1.json`
  - `node --experimental-strip-types scripts/phase1-generation-prompts.test.mjs`
  - `node --experimental-strip-types scripts/phase1-generation-parser.test.mjs`
  - `node --experimental-strip-types scripts/phase1-generation-service.test.mjs`
  - `node --experimental-strip-types scripts/phase1-generation-compose.test.mjs`
  - `node --experimental-strip-types scripts/phase1-generation-route.test.mjs`
  - `node --experimental-strip-types scripts/phase1-generation-typecheck.mts`（已修正 mock，使分析/生图/合成链可完整执行）
- 说明：本会话在已有 Phase1 测试脚本前提下直接落地实现；若需严格「先红灯再绿」，应对照上述命令在删实现或改断言后复跑记录。

### Current Status（历史快照）
- Phase1 自动化脚本与 `tsconfig.phase1.json` 范围编译均为绿。
- 当时全项目 `tsc --noEmit` 仍会因未改造的模板流前端而失败；Phase2 store 已随后完成（见本节上方）。

## 2026-04-02

### Completed
- Finished implementation plan `Phase0`.
- Replaced template-centric generation contracts in `src/types/generation.ts`.
- Added `sceneInputSchemas` for `product-show`, `agent-show`, and `good-review`.
- Removed `templateCount` and `copywritingSamples` from `src/types/scene.ts`.

### Red-Green Verification
- Red: `cmd /c npx tsc --pretty false -p tsconfig.phase0.json`
  - Failed as expected before implementation because `sceneInputSchemas`, `AnalysisResult`, `PosterResult`, and `SceneInputSchema` did not exist, and `GenerationInput` still required `templateId`.
- Red: `node --experimental-strip-types scripts/phase0-generation-schema.test.mjs`
  - Failed as expected before implementation because `sceneInputSchemas` was not exported.
- Green: `cmd /c npx tsc --pretty false -p tsconfig.phase0.json`
  - Passed after Phase0 changes.
- Green: `node --experimental-strip-types scripts/phase0-generation-schema.test.mjs`
  - Passed after Phase0 changes.

### Remaining Breakpoints For Next Phase（历史快照）
- `src/components/create/generationClient.ts`
- `src/components/result/*`
- `src/lib/generation/fieldSchema.ts`
- `src/stores/generationStore.ts`
- `src/types/type-probe-v2.ts`

Phase1 已完成：`prompts.ts`、`service.ts` 不再走模板链路；`fieldSchema.ts` 等仍可能被其他未删代码引用，待 Phase4 清理。
