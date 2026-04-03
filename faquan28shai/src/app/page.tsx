"use client";

import { useRouter } from "next/navigation";

import { SceneSelector } from "@/components/create/SceneSelector";
import { getCreateScenes } from "@/components/create/model";
import { scenes } from "@/data/scenes";
import type { GenerationSceneId } from "@/types/generation";

const createScenes = getCreateScenes(scenes);

const mainClassName = [
  "relative overflow-hidden px-4 py-6 sm:px-6",
  "lg:px-10 lg:py-10",
].join(" ");

const heroPanelClassName = [
  "rounded-[36px] border border-[color:rgba(138,92,67,0.12)]",
  "bg-[color:rgba(255,250,245,0.86)] p-6",
  "shadow-[0_28px_90px_rgba(98,61,43,0.08)] backdrop-blur",
  "sm:p-8 lg:p-10",
].join(" ");

export default function Home() {
  const router = useRouter();

  return (
    <main className={mainClassName}>
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col gap-8">
        <section className={heroPanelClassName}>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[color:var(--accent-strong)]">
            发圈海报 / AI 生成
          </p>
          <h1 className="mt-4 max-w-4xl text-4xl font-semibold tracking-[-0.04em] text-[color:var(--foreground)] sm:text-5xl lg:text-[4.5rem] lg:leading-[1.02]">
            先选场景，再上传图片生成整张海报。
          </h1>
          <p className="mt-5 max-w-3xl text-base leading-8 text-[color:var(--muted)] sm:text-lg">
            支持晒产品、晒团队与晒好评三种主流程。选择场景后将进入信息填写与一键生成。
          </p>
        </section>

        <SceneSelector
          scenes={createScenes}
          selectedSceneId={null}
          stepLabel="选择场景"
          title="今天要发哪一类内容？"
          description="点选任意卡片进入创建页，上传素材并生成海报。"
          onSelect={(sceneId: GenerationSceneId) => {
            router.push(`/create/${sceneId}`);
          }}
        />
      </div>
    </main>
  );
}
