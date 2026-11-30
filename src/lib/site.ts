import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import routes from "@/content/routes.json";

type PageRecord = { file: string; status: string; title: string };
type Copy = { html?: string; text?: string };
type Section = { heading?: Copy; description?: Copy; type: string };

export type SitePage = {
  state: {
    pagemeta: { title: string; description?: string };
    model: { blocks?: Section[] };
  };
  markup?: string;
};

const pages = routes as Record<string, PageRecord>;
export const sitePaths = Object.keys(pages);
export const readSitePage = cache(async (route: string): Promise<SitePage | null> => {
  if (!Object.hasOwn(pages, route)) return null;
  const location = path.join(process.cwd(), "src/content/pages", pages[route].file + ".json");
  return JSON.parse(await readFile(location, "utf8")) as SitePage;
});
