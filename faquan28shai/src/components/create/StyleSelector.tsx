import type { GenerationStyle } from "@/types/generation";

import type { StyleOption } from "./model";

type StyleSelectorProps = {
  options: StyleOption[];
  selectedStyle: GenerationStyle;
  onSelect: (style: GenerationStyle) => void;
  stepLabel?: string;
  heading?: string;
};

const panelClassName = [
  "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.92)] p-6",
  "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
].join(" ");

export function StyleSelector({
  options,
  selectedStyle,
  onSelect,
  stepLabel = "第四步 / 风格偏好",
  heading = "先定语气，再去挑模板。",
}: StyleSelectorProps) {
  return (
    <section className={panelClassName}>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
        {stepLabel}
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--foreground)]">
        {heading}
      </h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {options.map((option) => {
          const isSelected = option.value === selectedStyle;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              className={[
                "min-h-11 rounded-[26px] border p-5 text-left transition",
                isSelected
                  ? "border-[color:rgba(180,109,63,0.34)] bg-white shadow-[0_16px_38px_rgba(98,61,43,0.14)]"
                  : "border-[color:rgba(138,92,67,0.12)] bg-[color:rgba(255,248,242,0.72)] hover:border-[color:rgba(180,109,63,0.22)] hover:bg-[color:rgba(255,255,255,0.9)]",
              ].join(" ")}
              aria-pressed={isSelected}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-lg font-semibold text-[color:var(--foreground)]">
                  {option.label}
                </span>
                {isSelected ? (
                  <span className="rounded-full bg-[color:rgba(184,106,75,0.12)] px-3 py-1 text-xs font-medium text-[color:var(--accent-strong)]">
                    当前
                  </span>
                ) : null}
              </div>
              <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                {option.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
