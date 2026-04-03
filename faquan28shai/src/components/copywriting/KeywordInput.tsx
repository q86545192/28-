"use client";

type KeywordInputProps = {
  keywords: string;
  buttonLabel: string;
  disabled: boolean;
  onKeywordsChange: (value: string) => void;
  onSubmit: () => void;
};

export function KeywordInput({
  keywords,
  buttonLabel,
  disabled,
  onKeywordsChange,
  onSubmit,
}: KeywordInputProps) {
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--accent-strong)]">
          产品关键词
        </span>
        <textarea
          value={keywords}
          rows={3}
          spellCheck={false}
          placeholder="面膜 补水 美白"
          onChange={(event) => {
            onKeywordsChange(event.target.value);
          }}
          className={[
            "mt-3 min-h-[120px] w-full resize-y rounded-[24px] border",
            "border-[color:rgba(138,92,67,0.16)] bg-[color:rgba(255,255,255,0.92)]",
            "px-4 py-3 text-sm leading-7 text-[color:var(--foreground)] outline-none",
            "transition focus:border-[color:var(--accent-strong)]",
            "focus:ring-2 focus:ring-[color:rgba(180,109,63,0.16)]",
          ].join(" ")}
        />
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm leading-7 text-[color:var(--muted)]">
          输入产品关键词后，生成 3 条适配当前场景的朋友圈文案。
        </p>
        <button
          type="submit"
          disabled={disabled}
          className={[
            "min-h-11 rounded-2xl border px-4 py-3 text-sm font-medium transition",
            "focus:outline-none focus:ring-2 focus:ring-[color:rgba(180,109,63,0.18)]",
            "active:translate-y-px",
            disabled
              ? [
                  "cursor-not-allowed border-[color:rgba(138,92,67,0.1)]",
                  "bg-[color:rgba(255,255,255,0.52)] text-[color:rgba(111,92,81,0.55)]",
                ].join(" ")
              : [
                  "border-[color:var(--accent-strong)] bg-[color:rgba(180,109,63,0.12)]",
                  "text-[color:var(--accent-strong)] hover:border-[color:rgba(180,109,63,0.3)]",
                ].join(" "),
          ].join(" ")}
        >
          {buttonLabel}
        </button>
      </div>
    </form>
  );
}