import type {
  GenerationSceneId,
  GenerationStyle,
} from "../../types/generation.ts";
import type { Scene } from "../../types/scene.ts";

const generationSceneOrder: GenerationSceneId[] = [
  "product-show",
  "agent-show",
  "good-review",
];

export type CreateSceneCard = Pick<
  Scene,
  "id" | "name" | "description" | "icon"
>;

export type StyleOption = {
  value: GenerationStyle;
  label: string;
  description: string;
};

export type CreateNextStepState = {
  canContinue: boolean;
  href: string | null;
  disabledReason: "missing-image" | "missing-scene" | null;
};

export function getCreateScenes(allScenes: Scene[]): CreateSceneCard[] {
  return generationSceneOrder.map((sceneId) => {
    const scene = allScenes.find((candidate) => candidate.id === sceneId);
    if (!scene) {
      throw new Error(`Missing generation scene "${sceneId}".`);
    }

    return {
      id: scene.id,
      name: scene.name,
      description: scene.description,
      icon: scene.icon,
    };
  });
}

export function getStyleOptions(): StyleOption[] {
  return [
    {
      value: "professional",
      label: "专业",
      description: "更克制，适合正式成交与品牌表达。",
    },
    {
      value: "friendly",
      label: "亲和",
      description: "更自然，适合日常种草与关系维护。",
    },
    {
      value: "fun",
      label: "趣味",
      description: "更轻松，适合拉近距离和提升互动。",
    },
  ];
}

export function buildCreateSceneHref(sceneId: GenerationSceneId): string {
  return `/create/${sceneId}`;
}

export function getCreateNextStepState({
  uploadedImage,
  sceneId,
}: {
  uploadedImage: File | null;
  sceneId: GenerationSceneId | null;
}): CreateNextStepState {
  if (!uploadedImage) {
    return {
      canContinue: false,
      href: null,
      disabledReason: "missing-image",
    };
  }

  if (!sceneId) {
    return {
      canContinue: false,
      href: null,
      disabledReason: "missing-scene",
    };
  }

  return {
    canContinue: true,
    href: buildCreateSceneHref(sceneId),
    disabledReason: null,
  };
}
