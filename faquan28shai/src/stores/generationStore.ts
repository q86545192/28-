import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import type { StoreApi } from "zustand/vanilla";

import type {
  AnalysisResult,
  GenerationSceneId,
  GenerationStyle,
  PosterResult,
} from "../types/generation.ts";

export type GenerationStatus = "idle" | "generating" | "error";

export type GenerationFormData = {
  brandName?: string;
  contact?: string;
  customInput?: string;
};

export type GenerationState = {
  uploadedImage: File | null;
  imagePreviewUrl: string | null;
  brandName: string;
  contact: string;
  customInput: string;
  sceneId: GenerationSceneId | null;
  style: GenerationStyle;
  posterBase64: string | null;
  analysis: AnalysisResult | null;
  status: GenerationStatus;
  errorMessage: string | null;
};

type GenerationActions = {
  setImage: (file: File | null) => void;
  setFormData: (formData: GenerationFormData) => void;
  setSceneId: (sceneId: GenerationSceneId | null) => void;
  setStyle: (style: GenerationStyle) => void;
  setResult: (result: PosterResult) => void;
  setError: (message: string | null) => void;
  clearResult: () => void;
  reset: () => void;
};

export type GenerationStoreState = GenerationState & GenerationActions;
export type GenerationStoreApi = StoreApi<GenerationStoreState>;

function createDefaultGenerationState(): GenerationState {
  return {
    uploadedImage: null,
    imagePreviewUrl: null,
    brandName: "",
    contact: "",
    customInput: "",
    sceneId: null,
    style: "professional",
    posterBase64: null,
    analysis: null,
    status: "idle",
    errorMessage: null,
  };
}

function createClearedResultState(): Pick<
  GenerationState,
  "posterBase64" | "analysis" | "status" | "errorMessage"
> {
  return {
    posterBase64: null,
    analysis: null,
    status: "idle",
    errorMessage: null,
  };
}

function revokePreviewUrl(previewUrl: string | null): void {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
  }
}

export function createGenerationStore(
  initialState: Partial<GenerationState> = {},
): GenerationStoreApi {
  return createStore<GenerationStoreState>()((set) => ({
    ...createDefaultGenerationState(),
    ...initialState,
    setImage: (file) =>
      set((state) => {
        revokePreviewUrl(state.imagePreviewUrl);

        return {
          uploadedImage: file,
          imagePreviewUrl: file ? URL.createObjectURL(file) : null,
          ...createClearedResultState(),
        };
      }),
    setFormData: (formData) =>
      set((state) => ({
        brandName: formData.brandName ?? state.brandName,
        contact: formData.contact ?? state.contact,
        customInput: formData.customInput ?? state.customInput,
        ...createClearedResultState(),
      })),
    setSceneId: (sceneId) =>
      set({
        sceneId,
        ...createClearedResultState(),
      }),
    setStyle: (style) =>
      set({
        style,
        ...createClearedResultState(),
      }),
    setResult: (result) =>
      set({
        sceneId: result.sceneId,
        posterBase64: result.posterBase64,
        analysis: result.analysis,
        status: "idle",
        errorMessage: null,
      }),
    setError: (message) =>
      set({
        status: message ? "error" : "idle",
        errorMessage: message,
      }),
    clearResult: () =>
      set({
        ...createClearedResultState(),
      }),
    reset: () =>
      set((state) => {
        revokePreviewUrl(state.imagePreviewUrl);
        return createDefaultGenerationState();
      }),
  }));
}

export const generationStore = createGenerationStore();

export function useGenerationStore<T>(
  selector: (state: GenerationStoreState) => T,
): T {
  return useStore(generationStore, selector);
}
