"use client";

import * as Toast from "@radix-ui/react-toast";
import { useEffect, useState, type ReactNode } from "react";

import { requestCopywriting } from "@/components/copywriting/client";
import { CopyCard } from "@/components/copywriting/CopyCard";
import {
  getCopyGuideErrorAction,
  getCopyGuideSubmitState,
  toCopyCardItems,
  type CopyGuideCopy,
} from "@/components/copywriting/model";
import { KeywordInput } from "@/components/copywriting/KeywordInput";

type CopyGuideProps = {
  sceneId: string;
  sceneName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialKeywords?: string;
};

type StatusNoticeAction = {
  label: string;
  onClick: () => void;
};

type StatusNoticeProps = {
  children: ReactNode;
  tone?: "default" | "error";
  action?: StatusNoticeAction;
};

function StatusNotice({
  children,
  tone = "default",
  action,
}: StatusNoticeProps) {
  const toneClassName =
    tone === "error"
      ? "border-[color:rgba(185,60,60,0.16)] bg-[color:rgba(255,240,240,0.92)] text-[color:#8F2D2D]"
      : "border-[color:rgba(138,92,67,0.12)] bg-white/76 text-[color:var(--muted)]";

  return (
    <div
      className={[
        "rounded-[24px] border px-4 py-4 text-sm leading-7",
        toneClassName,
      ].join(" ")}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>{children}</div>
        {action ? (
          <button
            type="button"
            onClick={action.onClick}
            className={[
              "inline-flex min-h-11 w-full shrink-0 items-center justify-center rounded-2xl",
              "border border-current/20 bg-white/80 px-4 py-2 text-sm font-medium",
              "transition hover:border-current/40 focus:outline-none",
              "focus:ring-2 focus:ring-current/20 sm:w-auto",
            ].join(" ")}
          >
            {action.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}

function LoadingCards() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 3 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-[24px] border border-[color:rgba(138,92,67,0.12)] bg-white/70 p-4"
        >
          <div className="h-7 w-16 rounded-full bg-[color:rgba(180,109,63,0.14)]" />
          <div className="mt-4 space-y-3">
            <div className="h-3 rounded-full bg-[color:rgba(138,92,67,0.12)]" />
            <div className="h-3 rounded-full bg-[color:rgba(138,92,67,0.12)]" />
            <div className="h-3 w-4/5 rounded-full bg-[color:rgba(138,92,67,0.12)]" />
          </div>
        </div>
      ))}
    </div>
  );
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function CopyGuide({
  sceneId,
  sceneName,
  open,
  onOpenChange,
  initialKeywords = "",
}: CopyGuideProps) {
  const [keywords, setKeywords] = useState(initialKeywords);
  const [copies, setCopies] = useState<CopyGuideCopy[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastOpen, setToastOpen] = useState(false);

  useEffect(() => {
    setKeywords(initialKeywords);
  }, [initialKeywords, sceneId]);

  const submitState = getCopyGuideSubmitState(keywords, isSubmitting);
  const errorAction = getCopyGuideErrorAction(keywords, isSubmitting);
  const cardItems = toCopyCardItems(copies);

  const handleSubmit = async () => {
    if (!submitState.canSubmit) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const payload = await requestCopywriting(fetch, {
        sceneId,
        keywords: submitState.normalizedKeywords,
      });
      setCopies(payload.copies);
    } catch (submitError) {
      setCopies([]);
      setError(getErrorMessage(submitError, "生成话术失败，请稍后再试。"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async (text: string, styleLabel: string) => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("当前环境无法直接写入剪贴板，请手动复制文案。");
      }

      await navigator.clipboard.writeText(text);
      setToastMessage(`${styleLabel}文案已复制，可直接粘贴到朋友圈。`);
      setToastOpen(false);
      requestAnimationFrame(() => {
        setToastOpen(true);
      });
    } catch (copyError) {
      setError(getErrorMessage(copyError, "复制失败，请稍后重试。"));
    }
  };

  return (
    <Toast.Provider duration={2000} swipeDirection="right">
      <section
        className={[
          "rounded-[28px] border border-[color:rgba(138,92,67,0.12)]",
          "bg-[color:rgba(255,250,245,0.88)] p-4 shadow-[0_18px_48px_rgba(98,61,43,0.08)] sm:p-5",
          open ? "block" : "hidden",
        ].join(" ")}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--accent-strong)]">
              AI 话术
            </p>
            <h2 className="mt-3 text-xl font-semibold text-[color:var(--foreground)]">
              为 {sceneName} 生成发圈文案
            </h2>
            <p className="mt-2 text-sm leading-7 text-[color:var(--muted)]">
              生成 3 条适配当前海报的朋友圈文案，复制后就能直接发。
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenChange(false);
            }}
            className="min-h-11 w-full rounded-2xl border border-[color:rgba(138,92,67,0.14)] bg-white/80 px-4 py-2 text-sm font-medium text-[color:var(--foreground)] transition hover:border-[color:rgba(180,109,63,0.3)] sm:w-auto"
          >
            收起
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <KeywordInput
            keywords={keywords}
            buttonLabel={submitState.buttonLabel}
            disabled={!submitState.canSubmit}
            onKeywordsChange={setKeywords}
            onSubmit={handleSubmit}
          />

          {error ? (
            <StatusNotice
              tone="error"
              action={
                errorAction.canRetry
                  ? {
                      label: errorAction.buttonLabel,
                      onClick: () => {
                        void handleSubmit();
                      },
                    }
                  : undefined
              }
            >
              {error}
            </StatusNotice>
          ) : null}

          {isSubmitting ? <LoadingCards /> : null}

          {!isSubmitting && cardItems.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {cardItems.map((item) => (
                <CopyCard
                  key={`${item.style}-${item.text}`}
                  item={item}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          ) : null}

          {!isSubmitting && !error && cardItems.length === 0 ? (
            <StatusNotice>
              输入几个关键词，就能生成专业、亲和、趣味三种风格的发圈文案。
            </StatusNotice>
          ) : null}
        </div>
      </section>

      <Toast.Root
        open={toastOpen}
        onOpenChange={setToastOpen}
        className="rounded-2xl border border-[color:rgba(138,92,67,0.14)] bg-white px-4 py-3 shadow-[0_18px_36px_rgba(98,61,43,0.18)]"
      >
        <Toast.Title className="text-sm font-semibold text-[color:var(--foreground)]">
          已复制到剪贴板
        </Toast.Title>
        <Toast.Description className="mt-1 text-sm text-[color:var(--muted)]">
          {toastMessage}
        </Toast.Description>
      </Toast.Root>
      <Toast.Viewport className="fixed inset-x-4 bottom-4 z-50 flex w-auto flex-col gap-2 outline-none sm:left-auto sm:right-4 sm:w-[320px] sm:max-w-[calc(100vw-2rem)]" />
    </Toast.Provider>
  );
}
