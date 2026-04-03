import type {
  AnalysisResult,
  GenerationSceneConfig,
  GenerationSceneId,
  GenerationStyle,
} from "../../types/generation.ts";

type PromptSceneConfig = GenerationSceneConfig & {
  displayLabel: string;
  imageAnalysisFocus: string;
  analysisGuidance: string[];
};

export type BuildAnalysisPromptOptions = {
  sceneId: GenerationSceneId;
  brandName?: string;
  contact?: string;
  customInput?: string;
  style?: GenerationStyle;
};

const scenePromptConfigs: Record<GenerationSceneId, PromptSceneConfig> = {
  "product-show": {
    sceneId: "product-show",
    displayName: "晒产品",
    displayLabel: "产品展示海报",
    contactTargetFieldId: "product-desc",
    imageAnalysisFocus:
      "识别产品类型、外观特征、品牌元素、价格线索和核心卖点；重点提炼能打动微信用户、引发购买欲的差异化价值。",
    analysisGuidance: [
      "slogan：一句话主标题，突出产品最能打动人的价值点或使用效果，有记忆点，适合朋友圈传播。",
      "subtitle：10–20字，承接 slogan 的补充说明，强化产品品质感或具体卖点。",
      "cta：6–12字的行动号召，引导私信咨询或了解购买，语气自然不强迫（如「感兴趣私信我」/「点击了解详情」）。",
      "colorScheme：从产品画面提取 primary / secondary / accent 三个色值；primary 应与产品主色协调，accent 用于 CTA 强调。",
      "imagePrompt：用英文描述一个衬托产品档次感的 3:4 竖版装饰性海报背景，适合微信朋友圈展示；根据产品调性选择风格（高端品用深色渐变+光晕，日用品用清爽简约几何，美妆品用柔和粉彩渐变）；中央留出清晰的矩形空白区域供产品图叠加；只描述装饰元素，不描述产品实物。",
    ],
  },
  "agent-show": {
    sceneId: "agent-show",
    displayName: "晒团队",
    displayLabel: "团队展示海报",
    contactTargetFieldId: "team-desc",
    imageAnalysisFocus:
      "从微商代理招募视角分析：识别团队规模、活动场景、成就氛围（颁奖/培训/聚会）、着装专业度；提炼能让潜在代理感受到团队实力和发展机会的关键信号。",
    analysisGuidance: [
      "slogan：10字以内，突出团队魅力或事业机会，让有创业/兼职意向的人看了心动（如「好团队 好未来」/「这里有你想要的成长」）。",
      "subtitle：15–25字，具体化团队优势、活动成果或氛围特色，增加可信度和代入感。",
      "cta：引导感兴趣者私信了解加入方式，语气真诚不浮夸（如「想了解更多欢迎私信」/「加入我们一起成长」）。",
      "colorScheme：从画面氛围提取三色；若画面色彩不鲜明，选用积极向上的暖色调（金色、橙色、深蓝）体现事业感。",
      "imagePrompt：用英文描述一个体现事业荣耀感和团队凝聚力的 3:4 竖版装饰性背景，适合微信朋友圈代理招募；可使用上升光束、星光粒子、抽象丝带、商务几何线条等装饰元素；顶部和底部区域用渐变色块，中央保持清晰空白供团队照片叠加；整体基调积极、专业、有感召力。",
    ],
  },
  "good-review": {
    sceneId: "good-review",
    displayName: "晒推荐",
    displayLabel: "推荐聊天海报",
    contactTargetFieldId: "recommend-cta",
    imageAnalysisFocus:
      "识别聊天截图中的购买反馈、好评理由、复购信号和推荐意愿；提炼最能增强潜在客户信任感的正向内容；严格不输出任何隐私信息（昵称、头像、手机号、地址等一律忽略）。",
    analysisGuidance: [
      "slogan：提炼截图中最有说服力的一句话精华，作为主标题（可适度改写使其更有冲击力，不逐字照抄）。",
      "subtitle：将截图好评内容浓缩为 15–20 字的第三人称描述，体现真实用户体验，增强可信度。",
      "cta：适合口碑营销的行动号召，引导有同款需求的人主动联系（如「想了解效果欢迎私信」/「同款体验点击咨询」）。",
      "colorScheme：选用温暖可信赖的配色（暖橙、金黄、米白、温绿）；primary 作为背景主色，accent 用于 slogan 强调。",
      "imagePrompt：用英文描述一个温暖、可信赖、口碑感强的 3:4 竖版装饰性背景，适合微信朋友圈好评分享；可使用五星评级装饰图形、对话气泡轮廓、柔和暖光晕、信任徽章等抽象装饰元素；顶底用暖色渐变色块，中央留清晰空白供聊天截图叠加；整体基调真诚、温暖、有说服力。",
    ],
  },
};

const styleToneMap: Record<GenerationStyle, string> = {
  professional: "语气专业、可信、克制，突出结论和价值。",
  friendly: "语气亲和、自然、像真实朋友圈分享。",
  fun: "语气轻松、有记忆点，但不要油腻夸张。",
};

function normalizeOptionalText(value?: string): string | undefined {
  const normalized = value?.trim();
  return normalized ? normalized : undefined;
}

function getScenePromptConfig(sceneId: GenerationSceneId): PromptSceneConfig {
  const config = scenePromptConfigs[sceneId];
  if (!config) {
    throw new Error(`Unsupported generation scene: ${sceneId}`);
  }

  return config;
}

export function getGenerationSceneConfigs(): ReadonlyArray<GenerationSceneConfig> {
  return Object.values(scenePromptConfigs).map(
    ({ sceneId, displayName, contactTargetFieldId }) => ({
      sceneId,
      displayName,
      contactTargetFieldId,
    }),
  );
}

export function buildAnalysisPrompt({
  sceneId,
  brandName,
  contact,
  customInput,
  style = "professional",
}: BuildAnalysisPromptOptions): string {
  const config = getScenePromptConfig(sceneId);
  const normalizedBrandName = normalizeOptionalText(brandName);
  const normalizedContact = normalizeOptionalText(contact);
  const normalizedCustomInput = normalizeOptionalText(customInput);

  return [
    "你是一名专注微信朋友圈微商营销的中文海报创意助手，负责分析用户上传的图片，输出可直接用于生成宣传图的结构化 JSON。",
    "用途背景：生成的海报将发布在微信朋友圈，目标受众是手机用户，需要在 3 秒内抓住注意力、传达核心价值、引导私信咨询。",
    `当前场景 ID: ${sceneId}`,
    `当前场景名称: ${config.displayName}`,
    `海报类型: ${config.displayLabel}`,
    `图片分析重点: ${config.imageAnalysisFocus}`,
    `风格要求: ${style}。${styleToneMap[style]}`,
    "必须严格围绕上传图片理解内容，不要臆造图片中不存在的具体事实。",
    "对于聊天截图，只能提炼正向反馈和推荐信号，不能输出头像、昵称、手机号等隐私信息。",
    normalizedBrandName
      ? `品牌名: ${normalizedBrandName}。在 slogan、subtitle 或 cta 中自然融入（如适用）。`
      : "品牌名: 未提供。仅在画面中有明确品牌线索时再自然使用。",
    normalizedContact
      ? `联系方式: ${normalizedContact}。在 cta 或 subtitle 中自然体现（如适用），不要单独编造新的联系方式。`
      : "联系方式: 未提供。不要编造电话、微信号等。",
    normalizedCustomInput
      ? `额外要求: ${normalizedCustomInput}`
      : "额外要求: 无。只根据图片、场景与风格生成。",
    "分析输出规则:",
    ...config.analysisGuidance.map((rule) => `- ${rule}`),
    "只返回严格 JSON，不要 Markdown，不要解释，不要代码块。",
    "JSON 必须包含字段: slogan, subtitle, cta, colorScheme, imagePrompt。",
    "colorScheme 必须为对象，包含 primary、secondary、accent 三个字符串（CSS 十六进制色值，如 #112233）。",
    "imagePrompt 用英文描述 3:4 装饰性背景，强调中央留白供用户照片叠加，并结合上述配色。",
  ].join("\n");
}

export function buildImageGenPrompt(analysis: AnalysisResult): string {
  const { colorScheme, imagePrompt } = analysis;

  return [
    "You are generating a decorative background for a WeChat Moments (微信朋友圈) marketing poster viewed on mobile phones.",
    "Target dimensions: 1080x1440 pixels, portrait 3:4 aspect ratio.",
    "",
    "CRITICAL LAYOUT — three fixed zones (do NOT place any decoration inside zones 1 and 3):",
    "  Zone 1 — Top strip (y 0–200px, 14% of height): solid or very subtle gradient — this area will hold a headline text overlay added later.",
    "  Zone 2 — Center (y 200–1060px, ~60% of height): THE PHOTO ZONE. Keep this area visually EMPTY and clean. No patterns, no shapes, no text. A neutral solid or very soft vignette that frames the edges is fine, but the interior must stay clear for a photo to be composited on top.",
    "  Zone 3 — Bottom strip (y 1060–1440px, 27% of height): solid or gentle gradient — this area will hold subtitle and CTA text overlays added later.",
    "",
    "The attached reference photo shows the product/team/scene. Design the background to complement its color mood and content without reproducing it.",
    `Creative direction: ${imagePrompt}`,
    `Color palette: primary ${colorScheme.primary}, secondary ${colorScheme.secondary}, accent ${colorScheme.accent}.`,
    "",
    "Rules:",
    "- Output ONLY the background graphic — NO text, NO labels, NO typography of any kind.",
    "- NO realistic photographs, NO human faces, NO product replicas.",
    "- Decorative elements (geometric shapes, gradients, bokeh, abstract brushstrokes, subtle patterns) are encouraged in zones 1 and 3.",
    "- Zone 2 must remain empty enough that a photo placed on top will read clearly.",
    "- Use the palette above for all colors.",
  ].join("\n");
}
