"use client";

import { useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";

import { GenerationLoading } from "@/components/create/GenerationLoading";
import { ImageUploader } from "@/components/create/ImageUploader";
import { requestPosterGeneration } from "@/components/create/generationClient";
import { getStyleOptions } from "@/components/create/model";
import { StyleSelector } from "@/components/create/StyleSelector";
import { sceneInputSchemas } from "@/data/scenes";
import { createSingleFlight } from "@/lib/singleFlight";
import {
  generationStore,
  useGenerationStore,
} from "@/stores/generationStore";
import type {
  GenerationSceneId,
  SceneInputFieldSchema,
} from "@/types/generation";

const styleOptions = getStyleOptions();

const shellClassName = [
  "mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-6",
  "sm:px-6 lg:px-10 lg:py-10",
].join(" ");

const inputClassName = [
  "w-full rounded-[20px] border border-[color:rgba(138,92,67,0.14)]",
  "bg-white px-4 py-3 text-sm text-[color:var(--foreground)]",
  "outline-none transition placeholder:text-[color:rgba(113,95,85,0.68)]",
  "focus:border-[color:rgba(180,109,63,0.3)] focus:ring-2",
  "focus:ring-[color:rgba(180,109,63,0.14)]",
].join(" ");

const generationSceneIds: GenerationSceneId[] = [
  "product-show",
  "agent-show",
  "good-review",
];

function isGenerationSceneId(id: string): id is GenerationSceneId {
  return generationSceneIds.includes(id as GenerationSceneId);
}

function getTextFieldBinding(field: SceneInputFieldSchema): {
  kind: "single" | "multi";
  key: "brandName" | "contact" | "customInput";
} {
  if (field.id === "brandName") {
    return { kind: "single", key: "brandName" };
  }

  if (field.id === "contact") {
    return { kind: "single", key: "contact" };
  }

  return { kind: "multi", key: "customInput" };
}

export default function CreateScenePage() {
  const params = useParams<{ sceneId: string }>();
  const router = useRouter();
  const routeSceneId = params.sceneId;

  const uploadedImage = useGenerationStore((state) => state.uploadedImage);
  const imagePreviewUrl = useGenerationStore((state) => state.imagePreviewUrl);
  const brandName = useGenerationStore((state) => state.brandName);
  const contact = useGenerationStore((state) => state.contact);
  const customInput = useGenerationStore((state) => state.customInput);
  const style = useGenerationStore((state) => state.style);
  const status = useGenerationStore((state) => state.status);
  const errorMessage = useGenerationStore((state) => state.errorMessage);
  const setImage = useGenerationStore((state) => state.setImage);
  const setFormData = useGenerationStore((state) => state.setFormData);
  const setSceneId = useGenerationStore((state) => state.setSceneId);
  const setStyle = useGenerationStore((state) => state.setStyle);
  const setError = useGenerationStore((state) => state.setError);
  const setResult = useGenerationStore((state) => state.setResult);

  const generateImplRef = useRef<() => Promise<void>>(() => Promise.resolve());
  const singleFlightGenerateRef = useRef<(() => Promise<void>) | undefined>(
    undefined,
  );

  if (!singleFlightGenerateRef.current) {
    singleFlightGenerateRef.current = createSingleFlight(async () => {
      await generateImplRef.current();
    });
  }

  useEffect(() => {
    if (!isGenerationSceneId(routeSceneId)) {
      router.replace("/");
    }
  }, [routeSceneId, router]);

  useEffect(() => {
    if (isGenerationSceneId(routeSceneId)) {
      setSceneId(routeSceneId);
    }
  }, [routeSceneId, setSceneId]);

  const sceneId = isGenerationSceneId(routeSceneId) ? routeSceneId : null;
  const schema = sceneId ? sceneInputSchemas[sceneId] : null;
  const imageField = schema?.fields.find((f) => f.type === "image");
  const textFields =
    schema?.fields.filter((f) => f.type === "text") ?? [];

  generateImplRef.current = async () => {
    if (!sceneId || !uploadedImage || status === "generating") {
      return;
    }

    generationStore.setState({
      status: "generating",
      errorMessage: null,
    });

    try {
      const payload = await requestPosterGeneration(
        window.fetch.bind(window),
        {
          sceneId,
          image: uploadedImage,
          brandName,
          contact,
          customInput,
          style,
        },
      );

      setResult(payload);
      router.push("/result");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "海报生成失败，请重试。",
      );
    }
  };

  if (!sceneId || !schema || !imageField) {
    return (
      <main className={shellClassName}>
        <p className="text-sm text-[color:var(--muted)]">正在跳转…</p>
      </main>
    );
  }

  const canGenerate = Boolean(uploadedImage);

  return (
    <>
      <main className={shellClassName}>
        <ImageUploader
          imagePreviewUrl={imagePreviewUrl}
          onImageChange={setImage}
          stepLabel="上传素材"
          title={imageField.label}
          description={
            imageField.placeholder ??
            "请上传一张清晰图片，将作为海报中的主视觉。"
          }
        />

        <section
          className={[
            "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
            "bg-[color:rgba(255,250,245,0.92)] p-6",
            "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
          ].join(" ")}
        >
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
            补充信息
          </p>
          <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--foreground)]">
            选填内容，帮助 AI 更懂你的场景。
          </h2>
          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            {textFields.map((field) => {
              const binding = getTextFieldBinding(field);
              const value =
                binding.key === "brandName"
                  ? brandName
                  : binding.key === "contact"
                    ? contact
                    : customInput;

              const onChange = (next: string) => {
                if (binding.key === "brandName") {
                  setFormData({ brandName: next });
                } else if (binding.key === "contact") {
                  setFormData({ contact: next });
                } else {
                  setFormData({ customInput: next });
                }
              };

              const colClass =
                binding.kind === "multi" || field.id === "sellingPoints"
                  ? "lg:col-span-2"
                  : "";

              return (
                <label
                  key={field.id}
                  className={["block space-y-2", colClass].filter(Boolean).join(" ")}
                >
                  <span className="text-sm font-medium text-[color:var(--foreground)]">
                    {field.label}
                    {!field.required ? (
                      <span className="font-normal text-[color:var(--muted)]">
                        {" "}
                        （选填）
                      </span>
                    ) : null}
                  </span>
                  {binding.kind === "multi" ? (
                    <textarea
                      value={value}
                      placeholder={field.placeholder}
                      rows={4}
                      className={[inputClassName, "resize-none"].join(" ")}
                      onChange={(event) => {
                        onChange(event.target.value);
                      }}
                    />
                  ) : (
                    <input
                      value={value}
                      placeholder={field.placeholder}
                      className={inputClassName}
                      onChange={(event) => {
                        onChange(event.target.value);
                      }}
                    />
                  )}
                </label>
              );
            })}
          </div>
        </section>

        <StyleSelector
          options={styleOptions}
          selectedStyle={style}
          onSelect={setStyle}
          stepLabel="生成风格"
          heading="先定语气，再一键生成海报。"
        />

        {errorMessage ? (
          <p className="rounded-[24px] border border-[color:rgba(185,60,60,0.2)] bg-[color:rgba(255,240,240,0.92)] px-4 py-3 text-sm text-[#8F2D2D]">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            disabled={!canGenerate || status === "generating"}
            onClick={() => {
              void singleFlightGenerateRef.current?.();
            }}
            className={[
              "inline-flex min-h-12 items-center justify-center rounded-full px-8 py-3 text-sm font-semibold transition",
              canGenerate && status !== "generating"
                ? "bg-[color:var(--accent-strong)] text-white shadow-[0_16px_36px_rgba(154,86,57,0.22)] hover:translate-y-[-1px]"
                : "cursor-not-allowed bg-[color:rgba(138,92,67,0.12)] text-[color:rgba(113,95,85,0.72)]",
            ].join(" ")}
          >
            生成海报
          </button>
        </div>
      </main>

      <GenerationLoading visible={status === "generating"} />
    </>
  );
}
