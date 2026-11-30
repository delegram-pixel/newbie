import Link from "next/link";
import type { SitePage as PageData } from "@/lib/site";
import { StartMotion } from "./StartMotion";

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
      {page.markup ? (
        <div id="app" dangerouslySetInnerHTML={{ __html: page.markup }} />
      ) : (
        <div id="app">
          <main className="page-fallback">
            <Link href="/">Few and Far</Link>
            <h1>{text(page.state.model.blocks?.[0]?.heading?.html) || page.state.pagemeta.title}</h1>
            <p>{text(page.state.model.blocks?.[0]?.description?.html) || page.state.pagemeta.description}</p>
            <noscript><p>Enable JavaScript to view the interactive page.</p></noscript>
          </main>
        </div>
      )}
      <StartMotion />
    </>
  );
}
