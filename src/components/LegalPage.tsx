import type { ReactNode } from "react";

export default function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8 sm:py-16">
    <p className="mb-3 text-sm font-bold uppercase tracking-widest text-grape">MiniGameHub</p>
    <h1 className="text-3xl font-black tracking-tight sm:text-4xl">{title}</h1>
    <p className="mt-3 text-sm text-ink/60">最后更新：{updated}</p>
    <article className="leading-8 [&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-black [&_p]:mt-3 [&_a]:text-grape [&_a]:underline">
      {children}
      <h2>联系与反馈</h2>
      <p>可通过<a href="https://github.com/windsky48/minigamehub">项目仓库</a>的 Issues（如已开放）反馈一般问题或索取私密联系方式。请勿公开发布姓名、IP 地址、身份证明或其他个人信息。</p>
    </article>
  </main>;
}
