# Architecture

## Target Poster Pipeline

### Frontend flow
- `/`
  - Scene selection only.
- `/create/[sceneId]`
  - Collect image, shared optional fields, scene-specific inputs, and style.
- `/result`
  - Display final generated poster image.

### Backend flow
1. Analysis step
   - Input: user image, `sceneId`, optional business inputs, style.
   - Output: `AnalysisResult`.
2. Background generation step
   - Input: analysis-derived prompt and color scheme.
   - Output: generated background image.
3. Composition step
   - Input: generated background, original user image, analysis copy.
   - Output: final poster image.

## Phase0 Contracts Implemented

### `src/types/generation.ts`
- `GenerationInput`
  - Removed `templateId`.
  - Kept `sceneId`, `imageBase64`, `brandName`, `contact`, `customInput`, and `style`.
- `SceneInputSchema`
  - Describes per-scene dynamic form fields.
- `AnalysisResult`
  - Normalizes the analysis-stage output into `slogan`, `subtitle`, `cta`, `colorScheme`, and `imagePrompt`.
- `PosterResult`
  - Normalizes the final API/store payload into `sceneId`, `posterBase64`, and `analysis`.

### `src/data/scenes.ts`
- Added `sceneInputSchemas` for the three supported generation scenes.
- `product-show`
  - Fields: image, brandName, sellingPoints, contact.
- `agent-show`
  - Fields: image, brandName, contact.
- `good-review`
  - Fields: image, brandName, contact.

### `src/types/scene.ts`
- Removed template-era summary fields from `Scene`.
- `Scene` now represents only static scene metadata used for listing and routing.

## Phase1 Backend Implemented

### `src/lib/generation/prompts.ts`
- `buildAnalysisPrompt` — 场景化中文指令，要求模型返回 `AnalysisResult` 形状的严格 JSON（含 `colorScheme` 与英文 `imagePrompt`）。
- `buildImageGenPrompt` — 基于分析结果构造英文生图提示，约束 1080×1440、中央留白、可渲染 slogan/subtitle/cta，并禁止真实照片内容。

### `src/lib/generation/service.ts`
- `parseGenerationRequest` — 校验 `sceneId`、`imageBase64`、`style`；不再要求 `templateId`。
- `parseAnalysisResponse` / `extractInlineImageBase64` — 解析分析 JSON 与 Gemini/OpenAI 兼容响应中的 `inlineData` 图片。
- `analyzeImage` — 图文多模态调用（用户图 + 分析提示）。
- `generateBackground` — 纯文本调用（生图提示）。
- `generatePoster` — 编排：分析 → 背景图，返回 `sceneId`、`backgroundBase64`、`analysis`。

### `src/lib/generation/compose.ts`
- `composePoster` — Sharp：背景缩放到 1080×1440，用户图居中区域合成，SVG 叠加热区文案与可选联系方式，输出 PNG base64。

### `src/lib/generation/handler.ts` 与 `src/app/api/generate-poster/route.ts`
- 处理流程：`generatePoster` → `composePoster`。
- 成功响应：`{ sceneId, posterBase64, analysis }`（`analysis` 为完整 `AnalysisResult`）。
- 依赖注入：`composePosterImpl` 供路由测试替换实现。
- `maxDuration = 60`，适配双次上游调用与合成耗时。

## Phase2 Store Implemented

### `faquan28shai/src/stores/generationStore.ts`
- **状态**：保留 `uploadedImage`、`imagePreviewUrl`、`brandName`、`contact`、`customInput`、`sceneId`、`style`、`status`、`errorMessage`；新增 `posterBase64: string | null`、`analysis: AnalysisResult | null`。
- **已移除**：`templateId`、`result`（旧画布字段载荷）、`setTemplateId`。
- **行为**：`setImage` / `setFormData` / `setSceneId` / `setStyle` 在变更时清空 `posterBase64` 与 `analysis` 并重置错误态；`setResult(PosterResult)` 写入 `sceneId`、`posterBase64`、`analysis`；`clearResult` 仅清空生成产物与相关状态。

### 验证范围
- `scripts/phase2-generation-store.test.mjs` + `tsconfig.phase2.json` 覆盖 store 与 `src/types/generation.ts`。

## Phase3 Frontend Implemented

### 路由与页面（`faquan28shai`）
- **`/`** — `src/app/page.tsx`：仅场景选择（3 卡），进入 `/create/[sceneId]`。
- **`/create/[sceneId]`** — `src/app/create/[sceneId]/page.tsx`：按 `sceneInputSchemas` 动态表单 + 风格 + 生成；成功写入 `PosterResult` 至 store 并跳转 `/result`。
- **`/result`** — `src/app/result/page.tsx`：展示 base64 PNG、下载、重新生成、内联 `CopyGuide`（关键词来自 `analysis`）。
- **已移除路由**：模板时代的 `/create/[sceneId]/templates` 与 `/result/[templateId]` 已在 Phase4 删除；统一使用 `/create/[sceneId]` 与 `/result`。

### `src/components/create/generationClient.ts`
- `requestPosterGeneration`：POST `/api/generate-poster`，无 `templateId`；返回 `PosterResult`；默认超时 60s。
- `getGenerationLoadingLabel`：5s / 15s 两档阈值，对应分析 → 生图 → 合成文案。

### `src/components/create/model.ts`
- `buildCreateSceneHref(sceneId)` → `/create/[sceneId]`（海报管线下不再存在 `/templates` 子路径）。
- `getCreateNextStepState` 等辅助函数仍可用于「有图 + 有场景」时的跳转 href 推导。

### 创建页辅助组件
- `SceneSelector` / `ImageUploader` / `StyleSelector` / `getCreateScenes`（`model.ts`）支持可选标题文案；`CreateSceneCard` 不再含 `templateCount`。

### 验证范围
- `scripts/phase3-generation-client.test.mjs` + `tsconfig.phase3.json`（含新页面、`generationClient`、话术相关组件与 `singleFlight` 等依赖）。

## Phase4 死代码清理（已完成）

### 已移除
- **路由**：`/create/[sceneId]/templates`、`/result/[templateId]` 对应页面与相关重定向文件。
- **UI**：`template-select`、`result` 下画布预览、导出与旧话术包装组件（新结果页内联 `CopyGuide`）。
- **数据与类型**：`data/templates.ts`、`types/template.ts`、`types/type-probe-v2.ts`。
- **画布与模板解析**：`lib/canvas/*`、`generation/fieldSchema.ts`、`generation/fieldLabels.ts`、`lib/fabric-probe.ts`。
- **依赖与静态资源**：`fabric`；`public/templates/` 下 JSON 模板。
- **空目录**：`components/template-select`、`components/result`、`lib/canvas`（删除文件后已移除）。

### 全项目验证
- `scripts/phase4-dead-code-cleanup.test.mjs`：全量 `tsc --noEmit`、`package.json` 无 `fabric`、`public/templates` 为空或不存在。
- 与 Next 协同：删除动态路由后若 `.next` 为旧产物，可能出现指向已删页面的类型桩错误；执行 `next build` 或清空 `.next` 后再跑 `tsc` 即可。

### 权威测试脚本（阶段化）
- Phase0：`phase0-generation-schema.test.mjs`
- Phase1：`phase1-generation-*.test.mjs`、`phase1-generation-typecheck.mts`
- Phase2：`phase2-generation-store.test.mjs`
- Phase3：`phase3-generation-client.test.mjs`
- Phase4：`phase4-dead-code-cleanup.test.mjs`
- 另有 `phase-6-*`、`create-entry-model.test.mjs` 等横切检查；已删除依赖旧模板 API 的 `generation-*.test.mjs`（非 phase 前缀）等脚本，避免与当前管线冲突。
