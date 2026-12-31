import { notFound } from "next/navigation";
import { SitePage } from "@/components/SitePage";
import { readSitePage, sitePaths } from "@/lib/site";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;
export const revalidate = 60;
export function generateStaticParams() {
  return sitePaths.filter(route => route !== "/").map(route => ({ slug: route.slice(1).split("/") }));
}

async function resolvePage({ params }: Props) {
  const { slug } = await params;
  const page = await readSitePage("/" + slug.join("/"));
  if (!page) notFound();
  return page;
}

export async function generateMetadata(props: Props) {
  return (await resolvePage(props)).state.pagemeta;
}

export default async function InteriorPage(props: Props) {
  return <SitePage page={await resolvePage(props)} />;
}
