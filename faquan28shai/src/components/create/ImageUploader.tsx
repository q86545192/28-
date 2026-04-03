import Image from "next/image";
import type { ChangeEvent } from "react";

type ImageUploaderProps = {
  imagePreviewUrl: string | null;
  onImageChange: (file: File | null) => void;
  stepLabel?: string;
  title?: string;
  description?: string;
};

const panelClassName = [
  "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.92)] p-6",
  "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
].join(" ");

function handleFileChange(
  event: ChangeEvent<HTMLInputElement>,
  onImageChange: (file: File | null) => void,
): void {
  onImageChange(event.target.files?.[0] ?? null);
  event.target.value = "";
}

export function ImageUploader({
  imagePreviewUrl,
  onImageChange,
  stepLabel = "第一步 / 上传主图",
  title = "先给 AI 一张图片。",
  description = "v2 只走一张图的主链路。上传后会直接作为模板主图，并带着这张图进入生成流程。",
}: ImageUploaderProps) {
  return (
    <section className={panelClassName}>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
            {stepLabel}
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-[-0.04em] text-[color:var(--foreground)]">
            {title}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[color:var(--muted)]">
            {description}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full border border-[color:rgba(138,92,67,0.14)] bg-white px-5 py-2 text-sm font-medium text-[color:var(--foreground)] transition hover:border-[color:rgba(180,109,63,0.28)] hover:bg-[color:rgba(255,255,255,0.96)]">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => handleFileChange(event, onImageChange)}
              />
              {imagePreviewUrl ? "更换图片" : "上传图片"}
            </label>
            <span className="text-sm text-[color:var(--muted)]">
              支持 JPG / PNG / WEBP，仅上传 1 张。
            </span>
          </div>
        </div>

        <div className="w-full lg:max-w-[320px]">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border border-dashed border-[color:rgba(138,92,67,0.18)] bg-[color:rgba(240,212,191,0.22)]">
            {imagePreviewUrl ? (
              <Image
                src={imagePreviewUrl}
                alt="Uploaded poster source preview"
                fill
                unoptimized
                sizes="(min-width: 1024px) 320px, 100vw"
                className="aspect-[4/5] object-cover"
              />
            ) : (
              <div className="grid aspect-[4/5] place-items-center px-6 text-center text-sm leading-7 text-[color:var(--muted)]">
                上传后这里会显示主图预览。
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

