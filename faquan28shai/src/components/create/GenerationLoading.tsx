"use client";

import { useEffect, useState } from "react";

import { getGenerationLoadingLabel } from "./generationClient";

type GenerationLoadingProps = {
  visible: boolean;
};

export function GenerationLoading({ visible }: GenerationLoadingProps) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!visible) {
      setElapsedMs(0);
      return;
    }

    const startedAt = Date.now();
    const intervalId = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 800);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [visible]);

  if (!visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:rgba(47,36,31,0.38)] px-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[32px] border border-[color:rgba(138,92,67,0.12)] bg-[color:rgba(255,250,245,0.96)] p-6 shadow-[0_24px_70px_rgba(47,36,31,0.16)]">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
          AI 正在处理
        </p>
        <h2 className="mt-4 text-3xl font-semibold tracking-[-0.04em] text-[color:var(--foreground)]">
          {getGenerationLoadingLabel(elapsedMs)}
        </h2>
        <p className="mt-4 text-sm leading-7 text-[color:var(--muted)]">
          分析、生图与合成可能需要数十秒。请先不要离开当前页面，完成后会自动进入结果页。
        </p>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-[color:rgba(138,92,67,0.12)]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[color:var(--accent-strong)]" />
        </div>
      </div>
    </div>
  );
}
