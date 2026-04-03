"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { CopyGuide } from "@/components/copywriting/CopyGuide";
import { scenes } from "@/data/scenes";
import { useGenerationStore } from "@/stores/generationStore";
import type { AnalysisResult } from "@/types/generation";

function analysisToKeywords(analysis: AnalysisResult): string {
  return [analysis.slogan, analysis.subtitle, analysis.cta]
    .map((segment) => segment.trim())
    .filter(Boolean)
    .join("、");
}

function downloadPosterBase64(posterBase64: string, filename: string): void {
  const byteString = atob(posterBase64);
  const bytes = new Uint8Array(byteString.length);
  for (let i = 0; i < byteString.length; i += 1) {
    bytes[i] = byteString.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: "image/png" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

const shellClassName = [
  "mx-auto flex min-h-screen max-w-7xl flex-col gap-8 px-4 py-6",
  "sm:px-6 lg:px-10 lg:py-10",
].join(" ");

const panelClassName = [
  "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.9)] p-6",
  "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
].join(" ");

export default function PosterResultPage() {
  const router = useRouter();
  const posterBase64 = useGenerationStore((state) => state.posterBase64);
  const analysis = useGenerationStore((state) => state.analysis);
  const sceneId = useGenerationStore((state) => state.sceneId);
  const [copyOpen, setCopyOpen] = useState(false);

  useEffect(() => {
    if (!posterBase64 || !sceneId || !analysis) {
      router.replace("/");
    }
  }, [posterBase64, sceneId, analysis, router]);

  if (!posterBase64 || !sceneId || !analysis) {
    return (
      <main className={shellClassName}>
        <section className={panelClassName}>
          <p className="text-sm leading-7 text-[color:var(--muted)]">
            正在返回首页。
          </p>
        </section>
      </main>
    );
  }

  const sceneName =
    scenes.find((scene) => scene.id === sceneId)?.name ?? sceneId;
  const initialKeywords = analysisToKeywords(analysis);
  const dataUrl = `data:image/png;base64,${posterBase64}`;

  return (
    <main className={shellClassName}>
      <section className={panelClassName}>
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
          生成结果 / {sceneName}
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-[-0.04em] text-[color:var(--foreground)] sm:text-5xl">
          海报已就绪
        </h1>
        <p className="mt-5 max-w-3xl text-base leading-8 text-[color:var(--muted)] sm:text-lg">
          下图由 AI 分析与合成生成。可下载 PNG，或返回上一页调整素材后重新生成。
        </p>

        <div className="mt-8 flex flex-wrap gap-4">
          <button
            type="button"
            onClick={() => {
              downloadPosterBase64(posterBase64, `poster-${sceneId}.png`);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[color:var(--accent-strong)] px-6 py-2 text-sm font-semibold text-white shadow-[0_16px_36px_rgba(154,86,57,0.22)] transition hover:translate-y-[-1px]"
          >
            下载 PNG
          </button>
          <button
            type="button"
            onClick={() => {
              router.push(`/create/${sceneId}`);
            }}
            className="inline-flex min-h-11 items-center justify-center rounded-full border border-[color:rgba(138,92,67,0.22)] bg-white px-6 py-2 text-sm font-semibold text-[color:var(--foreground)] transition hover:border-[color:rgba(180,109,63,0.35)]"
          >
            重新生成
          </button>
        </div>
      </section>

      <section className="mx-auto w-full max-w-lg">
        <div className="relative w-full overflow-hidden rounded-[28px] border border-[color:rgba(138,92,67,0.12)] bg-[color:rgba(240,212,191,0.2)] shadow-[0_24px_70px_rgba(98,61,43,0.08)]">
          <div className="aspect-[3/4] w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={dataUrl}
              alt={`${sceneName} 海报预览`}
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </section>

      <section className="rounded-[28px] border border-[color:rgba(138,92,67,0.12)] bg-[color:rgba(255,250,245,0.88)] p-4 shadow-[0_16px_40px_rgba(98,61,43,0.08)] sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--accent-strong)]">
              AI 话术
            </p>
            <h2 className="mt-3 text-xl font-semibold text-[color:var(--foreground)]">
              结合分析结果生成发圈文案
            </h2>
            <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
              默认关键词来自本次海报的主副标题与行动语，你也可以手动修改。
            </p>
          </div>

          {!copyOpen ? (
            <button
              type="button"
              onClick={() => {
                setCopyOpen(true);
              }}
              className="min-h-11 w-full rounded-2xl border border-[color:var(--accent-strong)] bg-[color:rgba(180,109,63,0.12)] px-4 py-2 text-sm font-medium text-[color:var(--accent-strong)] transition hover:border-[color:rgba(180,109,63,0.3)] focus:outline-none focus:ring-2 focus:ring-[color:rgba(180,109,63,0.18)] sm:w-auto"
            >
              打开话术面板
            </button>
          ) : null}
        </div>

        {!copyOpen ? (
          <p className="mt-4 rounded-[20px] bg-white/72 px-4 py-3 text-sm leading-7 text-[color:var(--foreground)]">
            默认建议词：{initialKeywords || "暂无可提取的关键词。"}
          </p>
        ) : null}

        <div className={copyOpen ? "mt-5" : "hidden"}>
          <CopyGuide
            sceneId={sceneId}
            sceneName={sceneName}
            open={copyOpen}
            onOpenChange={setCopyOpen}
            initialKeywords={initialKeywords}
          />
        </div>
      </section>
    </main>
  );
}
