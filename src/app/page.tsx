import { notFound } from "next/navigation";
import { SitePage } from "@/components/SitePage";
import { buildHomePromo, readPublicEvent } from "@/lib/booking/public-event";
import { readSitePage } from "@/lib/site";

export const revalidate = 60;

export async function generateMetadata() {
  const page = await readSitePage("/");
  return page?.state.pagemeta;
}

export default async function Home() {
  const [page, event] = await Promise.all([readSitePage("/"), readPublicEvent()]);
  if (!page) notFound();
  return <SitePage page={page} promo={buildHomePromo(event)} />;
}
