import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import type { SitePage as PageData } from "@/lib/site-model";
import { StartMotion } from "./StartMotion";

const rendererVersion = createHash("sha256")
  .update(readFileSync(join(process.cwd(), "public/reference/app.js")))
  .digest("hex")
  .slice(0, 12);

function text(value?: string) {
  return value?.replace(/<[^>]*>/g, "").replaceAll("&amp;", "&").replaceAll("&#039;", "'") || "";
}

export function SitePage({ page }: { page: PageData }) {
  // The motion renderer owns this subtree after hydration. Its source page data
  // is isolated from the JavaScript parser, including literal closing script tags.
  const json = JSON.stringify(page.state).replace(/</g, "\\u003c");
  return (
    <>
      <script id="app-json" type="application/json" dangerouslySetInnerHTML={{ __html: json }} />
      <div
        id="app"
        data-template={page.state.model.blocks[0]?.type === "home_hero_2024" ? "home" : "editorial"}
        data-hero-surface={page.state.model.heroSurface}
      >
        <main className="page-fallback">
          <Link href="/">The Newbie Parent</Link>
          <h1>{text(page.state.model.blocks[0]?.heading?.html) || page.state.pagemeta.title}</h1>
          <p>{text(page.state.model.blocks[0]?.description?.html) || page.state.pagemeta.description}</p>
          <noscript><p>Enable JavaScript to view the interactive page.</p></noscript>
        </main>
      </div>
      <StartMotion rendererSrc={`/reference/app.js?v=${rendererVersion}`} />
    </>
  );
}
