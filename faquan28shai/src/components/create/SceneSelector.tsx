import type { GenerationSceneId } from "@/types/generation";

import type { CreateSceneCard } from "./model";

type SceneSelectorProps = {
  scenes: CreateSceneCard[];
  selectedSceneId: GenerationSceneId | null;
  onSelect: (sceneId: GenerationSceneId) => void;
  stepLabel?: string;
  title?: string;
  description?: string;
};

const panelClassName = [
  "rounded-[32px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.92)] p-6",
  "shadow-[0_24px_70px_rgba(98,61,43,0.08)] backdrop-blur",
].join(" ");

export function SceneSelector({
  scenes,
  selectedSceneId,
  onSelect,
  stepLabel = "第三步 / 选择场景",
  title = "这次要晒什么？",
  description = "选择一个场景后，将进入上传与生成流程。",
}: SceneSelectorProps) {
  return (
    <section className={panelClassName}>
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
        {stepLabel}
      </p>
      <div className="mt-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.03em] text-[color:var(--foreground)]">
            {title}
          </h2>
          <p className="mt-2 text-sm leading-7 text-[color:var(--muted)]">
            {description}
          </p>
        </div>
        <span className="rounded-full bg-[color:rgba(184,106,75,0.12)] px-4 py-2 text-sm font-medium text-[color:var(--accent-strong)]">
          单选
        </span>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {scenes.map((scene) => {
          const isSelected = scene.id === selectedSceneId;

          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => onSelect(scene.id as GenerationSceneId)}
              className={[
                "rounded-[28px] border p-5 text-left transition",
                isSelected
                  ? "border-[color:rgba(180,109,63,0.34)] bg-[color:rgba(255,255,255,0.96)] shadow-[0_18px_40px_rgba(98,61,43,0.14)]"
                  : "border-[color:rgba(138,92,67,0.12)] bg-[color:rgba(255,248,242,0.72)] hover:border-[color:rgba(180,109,63,0.22)] hover:bg-[color:rgba(255,255,255,0.9)]",
              ].join(" ")}
              aria-pressed={isSelected}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[color:var(--accent-soft)] text-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]">
                  {scene.icon}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-[color:var(--foreground)]">
                {scene.name}
              </h3>
              <p className="mt-3 text-sm leading-7 text-[color:var(--muted)]">
                {scene.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
