import type { ChangeEvent } from "react";

import type { GenerationFormData } from "@/stores/generationStore";

type CreateFormProps = {
  brandName: string;
  contact: string;
  customInput: string;
  onChange: (formData: GenerationFormData) => void;
};

const panelClassName = [
  "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.92)] p-6",
  "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
].join(" ");

const inputClassName = [
  "w-full rounded-[20px] border border-[color:rgba(138,92,67,0.14)]",
  "bg-white px-4 py-3 text-sm text-[color:var(--foreground)]",
  "outline-none transition placeholder:text-[color:rgba(113,95,85,0.68)]",
  "focus:border-[color:rgba(180,109,63,0.3)] focus:ring-2",
  "focus:ring-[color:rgba(180,109,63,0.14)]",
].join(" ");

function buildFieldChange(
  key: keyof GenerationFormData,
  onChange: (formData: GenerationFormData) => void,
) {
  return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange({ [key]: event.target.value });
  };
}

export function CreateForm({
  brandName,
  contact,
  customInput,
  onChange,
}: CreateFormProps) {
  return (
    <section className={panelClassName}>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
        第二步 / 补充信息
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-[color:var(--foreground)]">
        只填 AI 真需要的上下文。
      </h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <label className="space-y-2">
          <span className="text-sm font-medium text-[color:var(--foreground)]">
            品牌名
          </span>
          <input
            value={brandName}
            onChange={buildFieldChange("brandName", onChange)}
            className={inputClassName}
            placeholder="例如：Glow Lab"
          />
        </label>

        <label className="space-y-2">
          <span className="text-sm font-medium text-[color:var(--foreground)]">
            联系方式
          </span>
          <input
            value={contact}
            onChange={buildFieldChange("contact", onChange)}
            className={inputClassName}
            placeholder="例如：微信 / 手机号"
          />
        </label>
      </div>

      <label className="mt-4 block space-y-2">
        <span className="text-sm font-medium text-[color:var(--foreground)]">
          个性化补充
        </span>
        <textarea
          value={customInput}
          onChange={buildFieldChange("customInput", onChange)}
          rows={4}
          className={[inputClassName, "resize-none"].join(" ")}
          placeholder="例如：突出补水功效，语气更有信任感。"
        />
      </label>
    </section>
  );
}
