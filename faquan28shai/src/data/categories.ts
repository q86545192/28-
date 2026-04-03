import type { Category, CategoryId } from "../types/scene";

import { scenes } from "./scenes.ts";

type CategoryDefinition = Omit<Category, "scenes">;

const categoryDefinitions: CategoryDefinition[] = [
  {
    id: "product",
    name: "产品展示类",
    icon: "🛍️",
    description: "集中展示产品主图、价格、卖点和品牌信息，适合日常种草与上新预告。",
  },
  {
    id: "sales",
    name: "销售成果类",
    icon: "📈",
    description: "围绕订单、发货、收款和业绩，把成交信号整理成可信的发圈素材。",
  },
  {
    id: "review",
    name: "用户口碑类",
    icon: "⭐",
    description: "沉淀推荐、复购和转介绍内容，持续强化客户信任与口碑扩散。",
  },
  {
    id: "team",
    name: "团队运营类",
    icon: "🤝",
    description: "展示团队、招募、培训和授权状态，补齐团队经营的外显内容。",
  },
  {
    id: "personal",
    name: "个人品牌类",
    icon: "🌿",
    description: "用日常、成长和状态表达补足真实感，避免朋友圈只剩下硬广。",
  },
  {
    id: "marketing",
    name: "营销互动类",
    icon: "🎯",
    description: "承接活动、节日、干货和互动内容，提升转化节奏与参与感。",
  },
];

function getScenesByCategory(categoryId: CategoryId) {
  return scenes.filter((scene) => scene.category === categoryId);
}

export const categories: Category[] = categoryDefinitions.map((category) => ({
  ...category,
  scenes: getScenesByCategory(category.id),
}));