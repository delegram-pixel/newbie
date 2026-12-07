import capturedHome from "./pages/8a5edab2826324.json";
import { episodes } from "./newbie-podcast";
import { projects } from "./newbie-projects";
import { teamMembers } from "./newbie-team";

type Copy = { html: string; classes: string | null };
type Block = {
  type: string;
  heading?: Copy;
  description?: Copy;
  [key: string]: unknown;
};

const source = capturedHome.state.model.blocks;

function originalBlock(type: string, layout?: string): { type: string; settings?: unknown } {
  const block = source.find((item) => item.type === type && (!layout || item.layout === layout));
  if (!block) throw new Error(`The saved homepage is missing its ${layout ?? type} section.`);
  return { type: block.type, settings: block.settings };
}

function heading(html: string, classes: string | null = null): Copy {
  return { html, classes };
}

function description(text: string, classes: string | null = null): Copy {
  return { html: `<p>${text}</p>`, classes };
}

function image(src: string, alt: string, width: number, height: number, position?: string) {
  return {
    image: {
      src: `/newbie/${src}.webp`,
      alt,
      width,
      height,
      style: position ? { "object-position": position } : null,
      sources: { images: [] },
    },
  };
}

function cta(text: string, href: string, type: "pill" | "arrow" | null = null) {
  return { copy: { text }, link: { href }, type };
}

const logo = image("logo-small", "The Newbie Parent", 74, 74);
const family = image("family", "A parent sitting with their young child", 1216, 896, "61% 50%");
const community = image("community", "Adults in a community gathering sitting with their babies", 1216, 896);
const founders = image("founders", "Founders Paul and Eugenia with their children", 1440, 960);
const podcastStudio = image("podcast-studio", "A podcast microphone beside a mug", 1152, 648);
const newestEpisode = image("featured-episode", "Artwork for the newborn phase episode", 1280, 720);

const bulletins = [
  {
    asset: newestEpisode,
    labels: [{ text: "On the podcast" }],
    heading: heading("Finding your feet in the newborn phase"),
    description: description("Paul and Eugenia talk through the early weeks with a newborn and what helped them get through the long days and nights."),
    link: { href: "/podcast/" },
  },
  {
    asset: community,
    labels: [{ text: "Community" }],
    heading: heading("Make time to come together"),
    description: description("Find out how families can meet, build connections and learn from one another at community events and workshops."),
    link: { href: "/events/" },
  },
  {
    asset: family,
    labels: [{ text: "Resources" }],
    heading: heading("Practical information for family life"),
    description: description("Explore trusted places to turn for questions about pregnancy, the early years and family wellbeing."),
    link: { href: "/resources/" },
  },
];

const programmes = [
  {
    asset: community,
    label: { text: "Community" },
    heading: heading("A place to meet other families and learn together"),
    description: description("Our community events and workshops bring parents and caregivers together to share what they know, ask questions and hear how other families handle the same challenges."),
    cta: cta("Explore events", "/events/"),
    background_colour: "var(--color-background-secondary)",
  },
  {
    asset: podcastStudio,
    label: { text: "The Newbie Parenting Podcast" },
    heading: heading("Honest conversations about raising children"),
    description: description("Paul and Eugenia speak with parents and guests about the experiences, decisions and everyday questions that shape family life."),
    cta: cta("Browse the podcast", "/podcast/"),
    background_colour: "var(--color-background)",
  },
  {
    asset: family,
    label: { text: "Family resources" },
    heading: heading("Useful information when you need somewhere to start"),
    description: description("Find resources that help you prepare for a baby, settle into the early years and decide where to ask for more specialised support."),
    cta: cta("Find resources", "/resources/"),
    background_colour: "var(--color-background)",
  },
];

const perspectives = [
  {
    layout: "image_left",
    asset: community,
    author_asset: logo,
    quote: description("The Newbie Parent CIC provides the governance for our community programmes and partnerships. Directors oversee the work, advisers bring specialist knowledge, and volunteers and partners help us deliver activities with families."),
    cta: cta("Team and governance", "/team-and-governance/"),
    cta_label: { text: "The Newbie Parent CIC" },
    cta_heading: heading("Meet the people who guide and deliver our work"),
    quote_details: [{ copy: { text: "The Newbie Parent CIC" } }, { copy: { text: "Team and governance" } }],
  },
  {
    layout: "image_left",
    asset: founders,
    author_asset: logo,
    quote: description("The Newbie Parent began with Paul and Eugenia sharing what they were learning about parenting. Those conversations grew into a podcast and a wider effort to help families find useful information and connect with others."),
    cta: cta("Read the founders’ story", "/founders/"),
    cta_label: { text: "Our story" },
    cta_heading: heading("How The Newbie Parent began"),
    quote_details: [{ copy: { text: "Paul and Eugenia" } }, { copy: { text: "Founders" } }],
  },
  {
    layout: "image_left",
    asset: family,
    author_asset: logo,
    quote: description("We want to know who takes part in our work, what they find useful and what gets in their way. That feedback can shape the next workshop, inform a resource or show us where we need to involve new partners."),
    cta: cta("Explore our impact", "/impact/"),
    cta_label: { text: "Community impact" },
    cta_heading: heading("How we look at the difference our work makes"),
    quote_details: [{ copy: { text: "The Newbie Parent CIC" } }, { copy: { text: "Our approach to impact" } }],
  },
];

export const newbieHomeBlocks = [
  {
    ...originalBlock("home_hero_2024"),
    heading: heading("We help families find <em>(support)</em> as they grow", "max-w-11em"),
    description: description("The Newbie Parent brings parents and caregivers together through practical resources, honest conversations and community programmes.", "max-w-26em"),
    asset: image("family", "A parent sitting with their young child", 1216, 896, "25% 50%"),
    asset_mobile: family,
    asset_mobile_options: "asset",
    ctas: [cta("About us", "/about/", "pill"), cta("Get involved", "/get-involved/", "arrow")],
    bulletins,
  },
  {
    ...originalBlock("logo_list"),
    label: null,
    items: [{ asset: logo, hidden_on_mobile: false, cta: cta("About The Newbie Parent CIC", "/the-cic/") }],
    ctas: null,
  },
  {
    ...originalBlock("signpost_stat_list"),
    heading: heading("Our work in <em>numbers</em>"),
    stats: [
      {
        stat: { text: String(episodes.length) },
        heading: heading("published podcast episodes"),
        description: description("Hear from parents and guests on topics from newborn care to finding balance in family life."),
      },
      {
        stat: { text: String(projects.length) },
        heading: heading(projects.length === 1 ? "community project in development" : "community projects in development"),
        description: description("Each project has a clear purpose, a way to take part and a public account of what happened."),
      },
      {
        stat: { text: String(teamMembers.length) },
        heading: heading("directors, advisers and volunteer leaders"),
        description: description("The Newbie Parent CIC is governed by a board, supported by an advisory team and volunteers."),
      },
    ],
    ctas: [cta("Explore our impact", "/impact/", "arrow")],
  },
  {
    ...originalBlock("signpost_showcase"),
    heading: heading("Support that meets families <em>where they are</em>", "max-w-8em"),
    items: programmes,
  },
  {
    ...originalBlock("signpost", "image_right"),
    is_compact: true,
    overlay_opacity: 0,
    layout: "image_right",
    asset: newestEpisode,
    asset_mobile: null,
    asset_mobile_options: "desktop",
    label: { text: "The Newbie Parenting Podcast" },
    heading: heading("Finding your feet with a <em>newborn</em>", "max-w-14em"),
    description: description("Paul and Eugenia share practical ways to handle the early weeks, from organising your time to finding people you can ask for help."),
    ctas: [cta("Browse episodes", "/podcast/", "arrow")],
  },
  {
    ...originalBlock("quote_signpost"),
    items: perspectives,
  },
  {
    ...originalBlock("signpost", "image_background"),
    is_compact: false,
    overlay_opacity: 90,
    layout: "image_background",
    asset: community,
    asset_mobile: family,
    asset_mobile_options: "asset",
    label: { text: "Get involved" },
    heading: heading("Can we work <em>together?</em>"),
    description: description("Help us reach more parents and caregivers. We welcome volunteers, community partners and funders who want to make practical support easier for families to find.", "max-w-28em"),
    ctas: [cta("Contact us", "/contact/", "pill"), cta("Partner with us", "/partners/", "arrow")],
  },
  {
    ...originalBlock("journal_latest"),
    heading: heading("Explore The Newbie Parent"),
    items: [
      {
        asset: newestEpisode,
        label: { text: "Podcast" },
        heading: heading("Parenting conversations, from birth to the years that follow"),
        description: description("Find an episode for the questions you are thinking about today."),
        cta: cta("Listen", "/podcast/"),
      },
      {
        asset: community,
        label: { text: "Volunteering" },
        heading: heading("Put your time and skills to work for families"),
        description: description("Find ways to contribute to events, help with research or make information easier to use."),
        cta: cta("Volunteer", "/volunteer/"),
      },
      {
        asset: family,
        label: { text: "Resources" },
        heading: heading("Where to find practical family support"),
        description: description("Start with trusted information on pregnancy, the early years and services near you."),
        cta: cta("Explore", "/resources/"),
      },
    ],
  },
] satisfies Block[];
