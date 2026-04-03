export type GenerationSceneId = "product-show" | "agent-show" | "good-review";

export type GenerationStyle = "professional" | "friendly" | "fun";

export type SceneInputFieldType = "image" | "text";

export interface SceneInputFieldSchema {
  id: string;
  label: string;
  placeholder?: string;
  required: boolean;
  type: SceneInputFieldType;
}

export interface SceneInputSchema {
  sceneId: GenerationSceneId;
  fields: SceneInputFieldSchema[];
}

export interface AnalysisColorScheme {
  primary: string;
  secondary: string;
  accent: string;
}

export interface AnalysisResult {
  slogan: string;
  subtitle: string;
  cta: string;
  colorScheme: AnalysisColorScheme;
  imagePrompt: string;
}

export interface GenerationInput {
  sceneId: GenerationSceneId;
  imageBase64: string;
  brandName?: string;
  contact?: string;
  customInput?: string;
  style: GenerationStyle;
}

export interface PosterResult {
  sceneId: GenerationSceneId;
  posterBase64: string;
  analysis: AnalysisResult;
}

export interface GenerationSceneConfig {
  sceneId: GenerationSceneId;
  displayName: string;
  contactTargetFieldId: string;
}
