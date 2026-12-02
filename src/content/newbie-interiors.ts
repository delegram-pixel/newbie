import { newbiePages, type EditorialLink, type EditorialPageData } from "./newbie-pages";
import { episodes, playlistUrl } from "./newbie-podcast";

const heroSettings = { padding: 1, margin: 0, hide_border: true };
const bodySettings = { padding: 1, margin: 0, hide_border: false };

const imageSizes: Readonly<Record<string, { width: number; height: number }>> = {
  "/newbie/community.webp": { width: 1216, height: 896 },
  "/newbie/family.webp": { width: 1216, height: 896 },
  "/newbie/featured-episode.webp": { width: 1280, height: 720 },
  "/newbie/founders.webp": { width: 1440, height: 960 },
};

const familyImage = { src: "/newbie/family.webp", alt: "A parent sitting with their child" };
const communityImage = { src: "/newbie/community.webp", alt: "Adults and babies sitting together in a community space" };

const heroImages: Readonly<Partial<Record<string, EditorialPageData["image"]>>> = {
  about: familyImage,
  events: communityImage,
  "get-involved": communityImage,
  partners: communityImage,
};

const cookieSettings = { label: "Manage cookie preferences", href: "#customise-cookies" };
const cookiePage: EditorialPageData = {
  title: "Cookie policy",
  description: "How this site stores your cookie preference and how to change it.",
  sections: [
    {
      title: "Your preference",
      paragraphs: [
        "This site saves your choice in your browser so it can remember whether you accepted or declined optional cookies. The current site does not run analytics.",
      ],
      links: [cookieSettings],
    },
    {
      title: "Other websites",
      paragraphs: [
        "When you follow a link to a service such as YouTube, Instagram or Facebook, that service manages its own cookies and privacy settings.",
      ],
      links: [{ label: "Read our privacy information", href: "/privacy/" }],
    },
  ],
  action: cookieSettings,
};

const allPages: Readonly<Record<string, EditorialPageData>> = {
  ...newbiePages,
  "cookie-policy": cookiePage,
};

export const newbieInteriorRoutes = [...Object.keys(allPages), "podcast"].map((slug) => "/" + slug);

function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function copy(value: string) {
  return { html: escapeHtml(value), classes: null };
}

function copyParagraph(value: string) {
  return { html: `<p>${escapeHtml(value)}</p>`, classes: null };
}

function asset(photo: NonNullable<EditorialPageData["image"]>) {
  const { width, height } = imageSizes[photo.src];
  return {
    image: {
      ...photo,
      width,
      height,
      style: null,
      sources: { images: [{ width, src: photo.src }] },
    },
  };
}

function cta({ label, href }: EditorialLink, type: "pill" | "arrow" = "arrow") {
  return { copy: { text: label }, link: { href }, type };
}

function hero(page: Pick<EditorialPageData, "title" | "description" | "section" | "action">, photo?: EditorialPageData["image"]) {
  return {
    type: "hero",
    settings: heroSettings,
    heading: copy(page.title),
    description: copyParagraph(page.description),
    label: page.section ? { text: page.section } : null,
    asset: photo ? asset(photo) : null,
    asset_mobile: null,
    asset_mobile_options: "desktop",
    overlay_opacity: 90,
    ctas: page.action ? [cta(page.action, "pill")] : null,
  };
}

function linksHtml(links: readonly EditorialLink[] = []) {
  if (!links.length) return "";
  return `<ul>${links.map(({ label, href }) =>
    `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`,
  ).join("")}</ul>`;
}

function sectionHtml(section: EditorialPageData["sections"][number]) {
  const heading = `<h2>${escapeHtml(section.title)}</h2>`;
  const paragraphs = section.paragraphs.map((paragraph) => copyParagraph(paragraph).html).join("");
  return heading + paragraphs + linksHtml(section.links);
}

function columns([first, second, third]: readonly string[]) {
  return {
    type: "text3_columns",
    settings: bodySettings,
    column_1: { html: first, classes: null },
    column_2: { html: second, classes: null },
    column_3: { html: third, classes: null },
  };
}

function article(sections: EditorialPageData["sections"]) {
  return {
    type: "article_feature",
    settings: bodySettings,
    content: sections.map((section) => ({ type: "text", html: sectionHtml(section) })),
  };
}

function podcast() {
  const title = "The Newbie Parenting Podcast";
  const description =
    "Honest conversations about raising children with Paul, Eugenia and their guests.";
  const featured = episodes[0];
  const topics = ["Early years", "Growing up", "Family wellbeing"] as const;
  const catalogue = topics.map((topic) => {
    const links = episodes.filter((episode) => episode.topic === topic)
      .map(({ title, url }) => ({ label: title, href: url }));
    return `<h2>${topic}</h2>${linksHtml(links)}`;
  });

  return {
    title,
    description,
    label: "Podcast",
    blocks: [
      hero({
        title,
        description,
        section: "Podcast",
        action: { label: "Watch on YouTube", href: playlistUrl },
      }),
      {
        type: "signpost",
        settings: bodySettings,
        is_compact: true,
        layout: "image_right",
        asset: asset({ src: "/newbie/featured-episode.webp", alt: "Artwork for the episode How to survive the newborn phase" }),
        asset_mobile: null,
        asset_mobile_options: "desktop",
        label: { text: "Featured episode" },
        heading: copy(featured.title),
        ctas: [cta({ label: "Watch the episode", href: featured.url })],
      },
      columns(catalogue),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Suggest a topic or guest"),
        ctas: [cta({ label: "Contact the team", href: "/contact/" })],
      },
    ],
  };
}

export function buildNewbieInterior(route: string) {
  const slug = route.replace(/^\/|\/$/g, "");
  if (slug === "podcast") return podcast();
  if (!Object.hasOwn(allPages, slug)) return null;

  const page = allPages[slug];
  const sections = page.sections;
  return {
    title: page.title,
    description: page.description,
    label: page.section ?? page.title,
    blocks: [
      hero(page, page.image ?? heroImages[slug]),
      sections.length === 3 ? columns(sections.map(sectionHtml)) : article(sections),
    ],
  };
}
