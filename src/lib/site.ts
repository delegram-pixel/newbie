import "server-only";
import { cache } from "react";
import { recordAttemptProject } from "@/content/newbie-record-attempt";
import { newbieHomeBlocks } from "@/content/newbie-home";
import { buildNewbieInterior, newbieInteriorRoutes } from "@/content/newbie-interiors";
import capturedHome from "@/content/pages/8a5edab2826324.json";
import { readPublicEvent } from "@/lib/booking/public-event";
import { buildNewbieModel } from "@/lib/newbie-model";
import type { SitePage } from "@/lib/site-model";

export const sitePaths = ["/", ...newbieInteriorRoutes];

export const readSitePage = cache(async (route: string): Promise<SitePage | null> => {
  if (route === "/") {
    return {
      state: buildNewbieModel(
        capturedHome.state.model,
        "/",
        "The Newbie Parent",
        "Home",
        "Practical resources, honest conversations and community programmes for parents, caregivers and families.",
        newbieHomeBlocks,
      ),
    };
  }

  const slug = route.replace(/^\/|\/$/g, "");
  const event = slug === recordAttemptProject.slug ? await readPublicEvent() : null;
  const page = buildNewbieInterior(route, event);
  return page ? {
    state: buildNewbieModel(capturedHome.state.model, route, page.title, page.label, page.description, page.blocks),
  } : null;
});
