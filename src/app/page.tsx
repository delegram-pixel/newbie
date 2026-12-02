import { notFound } from "next/navigation";
import { SitePage } from "@/components/SitePage";
import { readSitePage } from "@/lib/site";

export function generateMetadata() {
  return readSitePage("/")?.state.pagemeta;
}

export default function Home() {
  const page = readSitePage("/");
  if (!page) notFound();
  return <SitePage page={page} />;
}
