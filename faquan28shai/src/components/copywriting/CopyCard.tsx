"use client";

import type { CopyCardItem } from "@/components/copywriting/model";

type CopyCardProps = {
  item: CopyCardItem;
  onCopy: (text: string, styleLabel: string) => void | Promise<void>;
};

export function CopyCard({ item, onCopy }: CopyCardProps) {
  return (
    <article className="rounded-[24px] border border-[color:rgba(138,92,67,0.12)] bg-white/80 p-4 shadow-[0_16px_36px_rgba(98,61,43,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <span className="rounded-full bg-[color:rgba(180,109,63,0.12)] px-3 py-1 text-xs font-semibold tracking-[0.18em] text-[color:var(--accent-strong)]">
          {item.styleLabel}
        </span>
        <button
          type="button"
          onClick={() => {
            onCopy(item.text, item.styleLabel);
          }}
          className={[
            "min-h-11 rounded-2xl border px-3 py-2 text-sm font-medium transition",
            "border-[color:rgba(138,92,67,0.14)] bg-[color:rgba(255,255,255,0.92)]",
            "text-[color:var(--foreground)] hover:border-[color:rgba(180,109,63,0.3)]",
            "focus:outline-none focus:ring-2 focus:ring-[color:rgba(180,109,63,0.18)]",
            "active:translate-y-px",
          ].join(" ")}
        >
          复制
        </button>
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[color:var(--foreground)]">
        {item.text}
      </p>
    </article>
  );
}