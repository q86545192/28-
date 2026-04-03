# Implementation Plan: AI-Generated Poster Pipeline

## Architecture Overview

**Current flow (to be removed):**
```
/ (upload + scene + style) → /create/[sceneId]/templates (pick template + generate) → /result/[templateId] (canvas render)
```

**New flow:**
```
/ (pick scene) → /create/[sceneId] (upload + dynamic form + style + generate) → /result (show poster image)
```

**Backend pipeline (two API calls, transparent to user):**
```
Step 1 — Analysis API call
  Input:  user image (base64) + scene + form fields + style
  Output: structured JSON { slogan, subtitle, cta, colorScheme, imagePrompt }

Step 2 — Image Generation API call
  Input:  imagePrompt from Step 1 (text only, describes background)
  Output: background image (base64, 3:4 ratio)

Step 3 — Programmatic Composition (server-side, Canvas/Sharp)
  Input:  background image + original user image + text fields from Step 1
  Output: final poster image (base64 PNG, 1080×1440)
```

---

## Scene Input Schemas

| Scene         | Image Label    | Required Fields        | Optional Fields              |
|---------------|----------------|------------------------|------------------------------|
| product-show  | 产品图片       | image                  | brandName, sellingPoints, contact |
| agent-show    | 团队聊天截图   | image                  | brandName, contact           |
| good-review   | 推荐聊天截图   | image                  | brandName, contact           |

---

## Phase 0: New Type Definitions

### Step 0.1 — Create new generation types
**File:** `src/types/generation.ts`
**Action:** Replace all template-related types with new poster pipeline types
- Remove: `TemplateTextFieldSchema`, `TemplateImageSlotSchema`, `TemplateRenderSchema`, `PosterResultPayload` (old)
- Add: `SceneInputSchema` (per-scene field definitions), `AnalysisResult` (Step 1 output), `PosterResult` (final output with base64 image)
- Keep: `GenerationSceneId`, `GenerationStyle`, `GenerationInput` (modified to remove templateId, add new fields)
**Verify:** `npx tsc --noEmit` — expect errors in files that import old types (this is expected, will fix in later steps)

### Step 0.2 — Define scene input schemas in data layer
**File:** `src/data/scenes.ts`
**Action:** Add a `sceneInputSchemas` export mapping each `GenerationSceneId` to its field config (field id, label, placeholder, required, type)
- product-show: `[{ id: "sellingPoints", label: "核心卖点", placeholder: "如：轻薄、续航长", required: false }]`
- agent-show: no extra text fields beyond brandName/contact
- good-review: no extra text fields beyond brandName/contact
- Keep existing `scenes` array but remove `templateCount` and `copywritingSamples` fields from `Scene` type
**Verify:** import the new schema in a scratch test, confirm TypeScript compiles

---

## Phase 1: New Backend — Two-Step AI Pipeline

### Step 1.1 — Write Analysis prompt builder
**File:** `src/lib/generation/prompts.ts`
**Action:** Replace `buildGenerationPrompt` with `buildAnalysisPrompt`
- Remove all template schema references (`schema`, `schemaJson`, `textFields`)
- New prompt instructs AI to analyze the image and return JSON: `{ slogan, subtitle, cta, colorScheme: { primary, secondary, accent }, imagePrompt }`
- `imagePrompt` field should describe a 3:4 decorative poster background with a central blank area for the photo, using the extracted color scheme
- Scene-specific guidance stays (product analysis vs chat screenshot analysis)
- Style tone map stays
- Brand name / contact / custom input injection stays
**Verify:** unit test — call `buildAnalysisPrompt` with mock input, confirm output is a string containing expected keywords (scene name, style, JSON schema description)

### Step 1.2 — Write image generation prompt builder
**File:** `src/lib/generation/prompts.ts`
**Action:** Add `buildImageGenPrompt(analysisResult: AnalysisResult): string`
- Takes the `imagePrompt` and `colorScheme` from Step 1 output
- Constructs a detailed prompt for Gemini image generation
- Specifies: 3:4 aspect ratio (1080×1440), leave center area for photo overlay, include text content (slogan/subtitle/cta) rendered in the image, style matching the color scheme
- Explicit instruction: "Do not include any photograph in the image, only decorative/graphic background elements and text"
**Verify:** unit test — call with mock AnalysisResult, confirm output string contains dimensions and color references

### Step 1.3 — Write new generation service
**File:** `src/lib/generation/service.ts`
**Action:** Rewrite to implement the two-step pipeline
- Remove: all template loading, field schema extraction, field normalization, `extractJsonFromResponse`, `normalizeFields`
- New function: `analyzeImage(client, input) → AnalysisResult` — calls Gemini with image + analysis prompt, parses JSON response
- New function: `generateBackground(client, analysisResult) → string (base64)` — calls Gemini with image generation prompt, extracts base64 image from response
- New function: `generatePoster(client, input) → PosterResult` — orchestrates: analyzeImage → generateBackground → returns both
- Keep: error classes, `parseGenerationRequest` (modified to remove templateId validation)
- Handle Gemini image generation response format: `candidates[0].content.parts` may contain `{ inlineData: { mimeType, data } }` for images
**Verify:** unit test with mocked client — confirm `generatePoster` calls client twice, returns expected shape

### Step 1.4 — Write poster composition service
**File:** `src/lib/generation/compose.ts` (new file)
**Action:** Server-side image composition using Sharp (Node.js image processing)
- Function: `composePoster(backgroundBase64, userImageBase64, analysisResult) → string (base64 PNG)`
- Decode background image (1080×1440)
- Resize user image to fit center area (e.g., 80% width, ~60% height, centered vertically with offset for top text)
- Composite user image onto background with optional rounded corners and shadow
- Overlay text using Sharp's SVG text rendering: slogan (top), subtitle (below image), CTA (bottom), contact (bottom corner)
- Output: 1080×1440 PNG base64
**Verify:** integration test — compose with a 1px colored background + 1px user image + dummy text, verify output dimensions are 1080×1440

### Step 1.5 — Update API route
**File:** `src/app/api/generate-poster/route.ts` and `src/lib/generation/handler.ts`
**Action:** Rewire to new pipeline
- Remove templateId from request validation
- Call `generatePoster` → then `composePoster`
- Response: `{ sceneId, posterBase64, analysis: { slogan, subtitle, cta } }`
- Increase timeout consideration: two AI calls + composition may take longer
**Verify:** `curl` or manual test — POST with sceneId + imageBase64 + style, confirm 200 response with base64 image data

### Step 1.6 — Install Sharp dependency
**Action:** `npm install sharp` and `npm install -D @types/sharp`
**Verify:** `node -e "require('sharp')"` succeeds without error

---

## Phase 2: New Frontend Store

### Step 2.1 — Rewrite generation store
**File:** `src/stores/generationStore.ts`
**Action:** Replace template-centric state with poster pipeline state
- Remove: `templateId`, `result` (old PosterResultPayload with fields)
- Add: `posterBase64: string | null`, `analysis: AnalysisResult | null`
- Keep: `uploadedImage`, `imagePreviewUrl`, `brandName`, `contact`, `customInput`, `sceneId`, `style`, `status`, `errorMessage`
- Update `setResult` to accept new `PosterResult` type
- Remove `setTemplateId`
- `setSceneId` no longer needs to reset templateId
**Verify:** TypeScript compiles, no import errors from store

---

## Phase 3: New Frontend Pages

### Step 3.1 — Rewrite home page as scene selector
**File:** `src/app/page.tsx`
**Action:** Simplify to scene selection only
- Show only the 3 supported scenes as large selectable cards
- No image upload, no form fields, no style selector on this page
- On scene select → navigate to `/create/[sceneId]`
- Remove "下一步：选择模板" button logic
- Remove side panel showing current inputs
- Hide the 24 unsupported scenes entirely
**Verify:** dev server — page shows 3 scene cards, clicking one navigates to `/create/product-show`

### Step 3.2 — Create dynamic input page
**File:** `src/app/create/[sceneId]/page.tsx` (new file)
**Action:** Build the input collection page
- Validate sceneId from route params (redirect to `/` if invalid)
- Render based on scene input schema:
  - Image uploader (required for all scenes, label changes per scene)
  - Brand name input (optional, all scenes)
  - Contact/address input (optional, all scenes)
  - Scene-specific fields (e.g., sellingPoints for product-show)
- Style selector (3 options)
- "Generate poster" button — enabled when image is uploaded
- On click: call generation API, show loading, on success navigate to `/result`
**Verify:** dev server — navigate to `/create/product-show`, see image uploader + brand name + selling points + contact + style + generate button

### Step 3.3 — Write generation client (frontend)
**File:** `src/components/create/generationClient.ts`
**Action:** Rewrite API client
- Remove templateId from request
- New response type: `{ sceneId, posterBase64, analysis }`
- Adjust timeout (suggest 60s for two-step pipeline)
- Update validation to check for posterBase64 instead of fields
**Verify:** TypeScript compiles, matches new API response shape

### Step 3.4 — Create result page
**File:** `src/app/result/page.tsx` (new file, replaces `/result/[templateId]`)
**Action:** Display generated poster
- Read `posterBase64` and `analysis` from store
- If no result → redirect to `/`
- Display poster as `<img src="data:image/png;base64,..." />` in 3:4 container
- Download button: convert base64 to blob, trigger download as PNG
- Regenerate button: navigate back to `/create/[sceneId]` with inputs preserved
- Copywriting section: pass analysis keywords to existing CopyGuide component
**Verify:** dev server — after generation, result page shows poster image with download + regenerate + copywriting

### Step 3.5 — Update GenerationLoading for two-step feedback
**File:** `src/components/create/GenerationLoading.tsx`
**Action:** Update loading messages to reflect new pipeline
- 0-5s: "正在分析图片..."
- 5-15s: "正在生成海报设计..."
- 15s+: "正在合成最终海报..."
**Verify:** dev server — loading modal shows correct stage messages during generation

---

## Phase 4: Delete Dead Code

### Step 4.1 — Remove template selection page
**Files to delete:**
- `src/app/create/[sceneId]/templates/page.tsx`
- `src/components/template-select/TemplatePicker.tsx`
- `src/components/template-select/model.ts`
**Verify:** `npx tsc --noEmit` — no import errors referencing deleted files

### Step 4.2 — Remove old result page
**Files to delete:**
- `src/app/result/[templateId]/page.tsx`
- `src/components/result/PosterPreview.tsx`
- `src/components/result/ResultShell.tsx`
- `src/components/result/ResultActions.tsx`
- `src/components/result/actionsModel.ts`
- `src/components/result/model.ts` (the old one with template logic)
**Verify:** `npx tsc --noEmit` — clean

### Step 4.3 — Remove template and canvas infrastructure
**Files to delete:**
- `src/data/templates.ts`
- `src/lib/canvas/templateLoader.ts`
- `src/lib/canvas/fabricHelper.ts`
- `src/lib/canvas/exporter.ts`
- `src/lib/generation/fieldSchema.ts`
- `src/lib/generation/fieldLabels.ts`
- `src/types/template.ts`
- `src/lib/fabric-probe.ts`
- `src/types/type-probe-v2.ts`
**Verify:** `npx tsc --noEmit` — clean, no unused imports

### Step 4.4 — Remove fabric.js dependency
**Action:** `npm uninstall fabric`
**Verify:** `package.json` no longer references fabric, `npm ls fabric` returns empty

### Step 4.5 — Clean up scenes data
**File:** `src/data/scenes.ts`
**Action:** Remove `templateCount` and `copywritingSamples` from Scene type and data
**File:** `src/types/scene.ts`
**Action:** Remove those fields from the Scene type
**Verify:** `npx tsc --noEmit` — clean

### Step 4.6 — Remove unused public assets
**Action:** Delete template JSON files and thumbnails from `public/` that were used by the old template system
**Verify:** `ls public/templates/` — directory is empty or removed

---

## Phase 5: Integration Testing

### Step 5.1 — Full flow smoke test
**Action:** Manual end-to-end test
1. Open `/` — see 3 scene cards
2. Click "晒产品" → navigate to `/create/product-show`
3. Upload a product image, fill brand name and selling points, select style
4. Click "生成海报" → loading shows with stage messages
5. Redirected to `/result` → see composed poster (background + product image + text)
6. Click download → PNG file downloads
7. Click regenerate → back to `/create/product-show` with inputs preserved
8. Open copywriting panel → generates copy based on analysis results
**Verify:** all 8 steps complete without errors

### Step 5.2 — Scene-specific input validation
**Action:** Test each scene
- `/create/product-show` — shows selling points field
- `/create/agent-show` — no selling points field, image label says "团队聊天截图"
- `/create/good-review` — no selling points field, image label says "推荐聊天截图"
- Invalid scene `/create/invalid` — redirects to `/`
**Verify:** each scene shows correct fields and labels

### Step 5.3 — Error handling test
**Action:** Test failure scenarios
- Generate with no API key → friendly error message
- Generate with network disconnected → timeout/network error
- Refresh result page with no stored result → redirect to `/`
**Verify:** all error states show user-friendly messages, no crashes

---

## Execution Order

The steps should be executed in this order to minimize broken intermediate states:

1. **Step 1.6** — Install Sharp (no breaking changes)
2. **Step 0.1, 0.2** — New types and schemas (breaks existing imports, but we fix them next)
3. **Step 1.1 → 1.5** — New backend pipeline (replaces old API)
4. **Step 2.1** — New store
5. **Step 3.1 → 3.5** — New frontend pages
6. **Step 4.1 → 4.6** — Delete dead code
7. **Step 5.1 → 5.3** — Integration testing

---

## Risk Register

| Risk | Mitigation |
|------|-----------|
| Gemini image generation returns unexpected format | Log raw response in Step 1.3, parse both `inlineData` and base64 string formats |
| Chinese text in AI-generated background is garbled | Step 1.2 prompt explicitly says "only decorative elements, no text"; all text is rendered by Sharp in Step 1.4 |
| Sharp SVG text rendering lacks Chinese font support | Use system fonts or bundle a Chinese font file (e.g., Noto Sans SC) with the project |
| Two sequential AI calls cause timeout on frontend | Increase client timeout to 60s, update loading UX to set expectations |
| Background image doesn't leave proper space for photo overlay | Prompt engineering in Step 1.2 must be explicit about layout zones; iterate on prompt if results are poor |
