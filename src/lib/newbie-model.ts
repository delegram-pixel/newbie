import { recordAttemptHref, recordAttemptProject } from "@/content/newbie-record-attempt";
import { contactChannels, organisation } from "@/content/newbie-site";
import type { ReferenceBlock, ReferencePageModel } from "@/lib/site-model";

type NavigationItem = {
  copy: { text: string };
  link: { href: string; target: "_blank" | null };
  indicator?: boolean;
  icon?: "spark" | "flag";
  description?: string;
  children?: NavigationItem[];
};

function nav(text: string, href: string, indicator?: boolean): NavigationItem {
  return { copy: { text }, link: { href, target: href.startsWith("https:") ? "_blank" : null }, indicator };
}

const about = nav("About us", "/about/");
const team = nav("Team and governance", "/team-and-governance/");
const work = nav("Our work", "/our-work/");
const projects = nav("Projects", "/projects/");
// "Our work" and "Projects" share one navbar dropdown so the bar stays compact.
const workMenu: NavigationItem = {
  ...work,
  children: [
    { ...work, icon: "spark", description: "Podcast, resources, events and impact" },
    { ...projects, icon: "flag", description: "Community initiatives in development" },
  ],
};
const podcast = nav("Podcast", "/podcast/");
const resources = nav("Resources", "/resources/");
const involved = nav("Get involved", "/get-involved/", true);
const contact = nav("Contact us", "/contact/");

const sectionParents: Record<string, NavigationItem> = {
  "/the-cic": about,
  "/team-and-governance": about,
  "/founders": about,
  "/impact": work,
  "/events": work,
  "/projects": work,
  [`/${recordAttemptProject.slug}`]: work,
  "/volunteer": involved,
  "/partners": involved,
  "/donate": involved,
  "/media": contact,
  "/safeguarding": about,
};

const lavenderHeroes = new Set(["/the-cic", "/impact", "/podcast", "/donate"]);

function menuCard({
  title,
  description,
  href,
  image,
  alt,
  width,
  height,
  overlay,
}: {
  title: string;
  description: string;
  href: string;
  image: string;
  alt: string;
  width: number;
  height: number;
  overlay: number;
}) {
  return {
    asset: { image: { src: `/newbie/${image}.webp`, alt, width, height } },
    overlay_opacity: overlay,
    label: null,
    heading: { html: title },
    description: { html: `<p>${description}</p>` },
    cta: { link: { href }, copy: null, type: null },
  };
}

const header = {
  menu_ctas: [
    menuCard({
      title: "The Newbie Parent",
      description: "Meet the organisation behind our community programmes and partnerships.",
      href: "/the-cic/",
      image: "family",
      alt: "A parent sitting with their young child",
      width: 1216,
      height: 896,
      overlay: 75,
    }),
    menuCard({
      title: "Volunteer with us",
      description: "Bring your time, skills and ideas to work that supports families.",
      href: "/volunteer/",
      image: "community",
      alt: "Parents and caregivers sitting with their children",
      width: 1216,
      height: 896,
      overlay: 80,
    }),
    menuCard({
      title: "Partner with us",
      description: "Work with us to help more families find practical, inclusive support.",
      href: "/partners/",
      image: "family",
      alt: "A caregiver holds their child close",
      width: 1216,
      height: 896,
      overlay: 60,
    }),
  ],
};

const navs = {
  header: [about, team, workMenu, podcast],
  menu: [about, team, work, projects, nav(recordAttemptProject.title, recordAttemptHref), podcast, resources, involved, contact],
  social: [
    nav("Instagram", contactChannels.instagram),
    nav("YouTube", contactChannels.youtube),
    nav("TikTok", contactChannels.tiktok),
    nav("Spotify", contactChannels.spotify),
  ],
  footer: [],
  footer_misc: [
    nav("Projects", "/projects/"),
    nav(recordAttemptProject.title, recordAttemptHref),
    nav("Donate", "/donate/"),
    nav("Safeguarding", "/safeguarding/"),
    nav("Privacy", "/privacy/"),
    nav("Cookie policy", "/cookie-policy/"),
  ],
};

const footer = {
  creds_heading: { html: "Led by <em>community</em>" },
  creds_description: { html: '<p>The Newbie Parent oversees our community programmes and partnerships. Our board, advisers, volunteers and partners help deliver the work.</p><p><a href="/the-cic/">Learn about the organisation</a></p>' },
  creds_logos: [],
  newsletter_heading: { html: "News for parents and caregivers" },
  newsletter_description: { html: "<p>Keep up with new podcast episodes, resources, community events and ways to get involved.</p>" },
  footnotes: {
    html: `<p>${organisation.registeredName} · Company number ${organisation.companyNumber}<br>Registered office: ${organisation.registeredOffice.line1}, ${organisation.registeredOffice.line2}, ${organisation.registeredOffice.city} ${organisation.registeredOffice.postcode}, ${organisation.registeredOffice.country}<br><a href="https://${organisation.website}">${organisation.website}</a> · <a href="mailto:${organisation.contactEmail}">${organisation.contactEmail}</a></p>`,
  },
};

export function buildNewbieModel(
  reference: ReferencePageModel,
  route: string,
  title: string,
  label: string,
  description: string,
  blocks: ReferenceBlock[],
) {
  const parent = sectionParents[route];
  const breadcrumb = [nav("Home", "/")];
  if (parent) breadcrumb.push(parent);
  if (route !== "/") breadcrumb.push(nav(label, `${route}/`));
  const heroSurface: ReferencePageModel["heroSurface"] = route !== "/" && blocks[0]?.asset
    ? "photo"
    : lavenderHeroes.has(route) ? "lavender" : "cream";

  return {
    pagemeta: {
      title: route === "/" ? "The Newbie Parent | Family and community support" : title === organisation.publicName ? title : `${title} | The Newbie Parent`,
      description,
      noindex: false,
    },
    model: {
      ...reference,
      blueprint: route === "/" ? reference.blueprint : "page",
      heroSurface,
      header,
      breadcrumb,
      navs,
      footer,
      page: "blocks",
      blocks,
    },
  };
}
