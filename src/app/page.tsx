import { notFound } from "next/navigation";
import { SitePage } from "@/components/SitePage";
import { readSitePage } from "@/lib/site";

export async function generateMetadata() {
  return (await readSitePage("/"))?.state.pagemeta;
}

export default async function Home() {
  const page = await readSitePage("/");
  if (!page) notFound();
  return <SitePage page={page} />;
}
