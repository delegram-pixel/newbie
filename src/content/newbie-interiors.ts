import { formatEventMoment, type PublicEvent } from "@/lib/booking/event-format";
import { escapeHtml } from "./html";
import { recordAttemptHref, recordAttemptInvitePath, recordAttemptInviteUrl, recordAttemptProject } from "./newbie-record-attempt";
import { enquiryForm, type FormField } from "./newbie-forms";
import { icon, type IconName } from "./newbie-icons";
import { newbiePages, type EditorialLink, type EditorialPageData } from "./newbie-pages";
import { episodes, playlistUrl, spotifyShowUrl } from "./newbie-podcast";
import { projects } from "./newbie-projects";
import { teamGroups, teamMembers, type TeamMember } from "./newbie-team";
import {
  impactMeasures,
  impactNote,
  impactPartnerNote,
  impactPrinciples,
  impactReports,
  impactStats,
  outcomeHorizons,
  projectOutcomes,
  projectOutcomesPending,
  reportingSteps,
} from "./newbie-impact";
import {
  grantEnquiriesOnly,
  partnerAsks,
  partnerGives,
  partnerTypes,
  recognitionChannels,
  sponsorshipEnquiriesOnly,
} from "./newbie-partners";
import { cicFacts, cicGovernance, cicMeaning, cicPillars } from "./newbie-cic";
import { alternativeSupport, donationFaqs, donationNote, donationStatement } from "./newbie-donate";
import { organisation, siteConfig } from "./newbie-site";
import { eventExpectations, eventSteps, eventTypes, upcomingEvents } from "./newbie-events";
import { resourceCategories, resources, resourceToolkits } from "./newbie-resources";
import { volunteerAsks, volunteerGives, volunteerNotes, volunteerRoles, volunteerSteps } from "./newbie-volunteer";

const heroSettings = { padding: 1, margin: 0, hide_border: true };
const bodySettings = { padding: 1, margin: 0, hide_border: false };

const imageSizes: Readonly<Record<string, { width: number; height: number }>> = {
  "/newbie/community.webp": { width: 1216, height: 896 },
  "/newbie/family.webp": { width: 1216, height: 896 },
  "/newbie/featured-episode.webp": { width: 1280, height: 720 },
  "/newbie/founders.webp": { width: 683, height: 1024 },
  "/newbie/podcast-studio.webp": { width: 1152, height: 648 },
};

const familyImage = { src: "/newbie/family.webp", alt: "A parent sitting with their child" };
const communityImage = { src: "/newbie/community.webp", alt: "Adults and babies sitting together in a community space" };
const foundersImage = { src: "/newbie/founders.webp", alt: "Founders Paul and Eugenia" };
const podcastStudioImage = { src: "/newbie/podcast-studio.webp", alt: "A studio microphone beside green foliage" };

const heroImages: Readonly<Partial<Record<string, EditorialPageData["image"]>>> = {
  about: familyImage,
  events: communityImage,
  "get-involved": communityImage,
  partners: communityImage,
  founders: foundersImage,
  "our-work": communityImage,
  safeguarding: familyImage,
  privacy: familyImage,
  media: communityImage,
  "cookie-policy": familyImage,
};

const cookieSettings = { label: "Manage cookie preferences", href: "#customise-cookies" };
const cookiePage: EditorialPageData = {
  title: "Cookie policy",
  description: "How this site stores your cookie preference and how to change it.",
  sections: [
    {
      title: "Your preference",
      paragraphs: [
        "This site stores your analytics preference in a cookie. If you allow site analytics, Vercel Web Analytics counts page visits without using tracking cookies. You can change your choice at any time.",
      ],
      links: [cookieSettings],
    },
    {
      title: "Interview booking",
      paragraphs: [
        "The interview booking page uses an essential session cookie to recognise your browser and protect your held time. The tab remembers your reservation identifier so you can recover your confirmation after a reload.",
      ],
    },
    {
      title: "Other websites",
      paragraphs: [
        "When you follow a link to a service such as YouTube, Spotify, Instagram or TikTok, that service manages its own cookies and privacy settings.",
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

const customRoutes = [
  "the-cic",
  "podcast",
  "projects",
  "team-and-governance",
  recordAttemptProject.slug,
  "volunteer",
  "partners",
  "impact",
  "resources",
  "events",
  "contact",
  "donate",
] as const;

const customRouteSet = new Set<string>(customRoutes);

export const newbieInteriorRoutes = [
  ...Object.keys(allPages).filter((slug) => !customRouteSet.has(slug)),
  ...customRoutes,
].map((slug) => "/" + slug);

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
  return `<ul role="list">${links.map(({ label, href }) =>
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

function articleHtml(blocks: readonly string[]) {
  return {
    type: "article_feature",
    settings: bodySettings,
    content: blocks.map((html) => ({ type: "text", html })),
  };
}

function sectionIndex(links: readonly (readonly [id: string, label: string])[]) {
  return `<nav class="np-section-index" aria-label="On this page">
    <p>On this page</p>
    <ul role="list">${links.map(([id, label]) =>
      `<li><a href="#${escapeHtml(id)}">${escapeHtml(label)}</a></li>`).join("")}</ul>
  </nav>`;
}

function disclosure(label: string, body: string, name = label) {
  return `<details class="np-disclosure">
    <summary aria-label="${escapeHtml(name)}">${escapeHtml(label)}</summary>
    <div class="np-disclosure__body">${body}</div>
  </details>`;
}

function editorialBody(slug: string, sections: EditorialPageData["sections"]) {
  if (slug === "about") {
    return `<div class="np-wide np-purpose-story">
      <section>${sectionHtml(sections[0])}</section>
      <figure class="np-purpose-story__photo">
        <img src="${communityImage.src}" alt="${escapeHtml(communityImage.alt)}"
          width="1216" height="896" loading="lazy" decoding="async" data-np-motion="photo">
      </figure>
    </div>
    ${sections.slice(1).map((section) => `<section class="np-about-community">${sectionHtml(section)}</section>`).join("")}`;
  }

  if (slug === "founders") {
    const chapterIcons = ["mic", "users"] as const;
    return `<ol class="np-wide np-founder-story" role="list">
      ${sections.map((section, index) => `<li>
        <span class="np-founder-story__mark">${icon(chapterIcons[index] ?? "users")}</span>
        <div>${sectionHtml(section)}</div>
      </li>`).join("")}
    </ol>`;
  }

  if (slug === "our-work") {
    const programmeIcons = ["book", "heart", "search"] as const;
    return `<div class="np-wide np-work-programmes">
      ${sections.map((section, index) => `<section class="np-work-programme">
        <span class="np-work-programme__mark">${icon(programmeIcons[index] ?? "search")}</span>
        <h2>${escapeHtml(section.title)}</h2>
        <div>${section.paragraphs.map((paragraph) => copyParagraph(paragraph).html).join("")}${linksHtml(section.links)}</div>
      </section>`).join("")}
    </div>
    <section class="np-section" aria-labelledby="work-projects">
      <h2 id="work-projects">Projects</h2>
      <div class="np-wide np-project-showcase">${projectList("h3")}</div>
    </section>`;
  }

  if (slug === "get-involved") {
    const involvementIcons = ["users", "handshake", "gift", "mic"] as const;
    return `<div class="np-wide np-involvement">
      ${sections.map((section, index) => `<section>
        <span class="np-involvement__mark">${icon(involvementIcons[index] ?? "users")}</span>
        <div>${sectionHtml(section)}</div>
      </section>`).join("")}
    </div>`;
  }

  if (slug === "safeguarding") {
    return `<section class="np-safety-notice">${sectionHtml(sections[0])}</section>
    ${sections.slice(1).map((section) => `<section class="np-section">${sectionHtml(section)}</section>`).join("")}`;
  }

  return null;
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
    return `<section class="np-podcast-topic"><h3>${topic}</h3>${linksHtml(links)}</section>`;
  }).join("");
  const waveform = [1, 2, 3, 2, 4, 5, 3, 2, 4, 6, 4, 3, 5, 4, 2, 3, 2, 1]
    .map((height) => `<span data-wave-height="${height}"></span>`).join("");
  const library = `<section class="np-wide np-podcast-library" aria-labelledby="episode-library">
    <div class="np-podcast-library__header">
      <h2 id="episode-library">Browse episodes by topic</h2>
      <div class="np-podcast-waveform" data-np-motion="waveform" aria-hidden="true">${waveform}</div>
    </div>
    <div class="np-podcast-library__topics">${catalogue}</div>
  </section>`;

  return {
    title,
    description,
    label: "Podcast",
    blocks: [
      hero(
        {
          title,
          description,
          section: "Podcast",
          action: { label: "Watch on YouTube", href: playlistUrl },
        },
        podcastStudioImage,
      ),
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
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Listen on Spotify or YouTube"),
        ctas: [
          cta({ label: "Listen on Spotify", href: spotifyShowUrl }),
          cta({ label: "Watch on YouTube", href: playlistUrl }),
        ],
      },
      articleHtml([library]),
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

/* -------------------------------------------------------------------------- */
/* Team and governance                                                        */
/* -------------------------------------------------------------------------- */

const profileArrow = `<svg class="np-tg-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;

function profileMedia(member: TeamMember) {
  if (member.photo) {
    return `<img src="${escapeHtml(member.photo.src)}" alt="${escapeHtml(member.photo.alt)}" loading="lazy" decoding="async">`;
  }
  const initials = member.name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return `<span class="np-tg-monogram" aria-hidden="true">${escapeHtml(initials)}</span>`;
}

function personProfile(member: TeamMember) {
  const paragraphs = member.bio.split(/\n\n+/).filter(Boolean);
  const [intro, ...rest] = paragraphs;
  const id = member.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const bio = rest.length
    ? `<details class="np-tg-bio">
        <summary>
          <span class="np-tg-bio__open">Read full biography</span>
          <span class="np-tg-bio__close">Close biography</span>
          <span class="np-tg-bio__icon" aria-hidden="true"></span>
        </summary>
        <div class="np-tg-bio__body">
          ${rest.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
        </div>
      </details>`
    : "";

  return `<article class="np-tg-person${member.photo ? "" : " np-tg-person--monogram"}" id="${id}" aria-labelledby="${id}-name">
    <div class="np-tg-person__media">${profileMedia(member)}</div>
    <div class="np-tg-person__body">
      <h3 class="np-tg-person__name" id="${id}-name">${escapeHtml(member.name)}</h3>
      <p class="np-tg-person__role">${escapeHtml(member.role)}</p>
      <p class="np-tg-person__intro">${escapeHtml(intro ?? "")}</p>
      <div class="np-tg-person__details">
        <div>
          <h4 class="np-tg-label">Responsibilities</h4>
          <ul class="np-tg-list" role="list">${member.responsibilities.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        </div>
        <div>
          <h4 class="np-tg-label">Areas of expertise</h4>
          <p class="np-tg-expertise">${member.expertise.map((item) => escapeHtml(item)).join(", ")}</p>
        </div>
      </div>
      ${bio}
    </div>
  </article>`;
}

function teamPage() {
  const title = "Team and governance";
  const description =
    "Meet the board of directors of The Newbie Parent, see how decisions are made and find out how to work with the board.";
  const board = teamMembers.filter((member) => member.group === "board");
  const advisory = teamMembers.filter((member) => member.group === "advisory");

  const governanceSteps = [
    {
      title: "Set direction",
      body: "The board agrees the organisation's purpose, annual priorities and the programmes it will support.",
    },
    {
      title: "Oversee resources",
      body: "Directors review budgets, funding, risk and delivery, and ask what a decision will change for families.",
    },
    {
      title: "Report back",
      body: "Minutes, decisions and impact reporting keep the board accountable to the community it serves.",
    },
  ] as const;

  const page = `<div class="np-tg">
    <div class="np-tg-hero">
      <div class="np-tg-inner np-tg-hero__grid">
        <div class="np-tg-hero__copy">
          <h1 class="np-tg-hero__title">Team and<br><em>governance</em></h1>
          <p class="np-tg-hero__lede">The Newbie Parent is a team-led organisation. A board of directors holds accountability for the organisation, sets direction and keeps decisions tied to its community purpose.</p>
          <div class="np-tg-hero__actions">
            <a class="np-tg-button" href="#board">Meet the board</a>
            <a class="np-tg-textlink np-tg-textlink--light" href="#governance">How decisions are made</a>
          </div>
          <p class="np-tg-hero__meta">Community interest company · Company number ${escapeHtml(organisation.companyNumber)} · <a href="/the-cic/">About the organisation</a></p>
        </div>
        <figure class="np-tg-hero__figure">
          <img src="${escapeHtml(communityImage.src)}" alt="${escapeHtml(communityImage.alt)}" width="1216" height="896" loading="eager" decoding="async">
        </figure>
      </div>
    </div>

    <section class="np-tg-board" id="board" aria-labelledby="board-of-directors">
      <div class="np-tg-inner">
        <div class="np-tg-section-head">
          <h2 id="board-of-directors">${escapeHtml(teamGroups.board.title)}</h2>
          <p>${escapeHtml(teamGroups.board.description)}</p>
        </div>
        <div class="np-tg-people">
          ${board.map(personProfile).join("")}
        </div>
      </div>
    </section>

    <section class="np-tg-gov" id="governance" aria-labelledby="governance-title">
      <div class="np-tg-inner">
        <div class="np-tg-section-head np-tg-section-head--ink">
          <h2 id="governance-title">How decisions are made</h2>
          <p>Governance is the structure that keeps a community organisation accountable. At The Newbie Parent it works in three repeating steps.</p>
        </div>
        <ol class="np-tg-loop" role="list">
          ${governanceSteps.map((step, index) => `<li class="np-tg-loop__step">
            <span class="np-tg-loop__marker" aria-hidden="true">${index + 1}</span>
            <h3>${escapeHtml(step.title)}</h3>
            <p>${escapeHtml(step.body)}</p>
          </li>`).join("")}
        </ol>
        <div class="np-tg-loop__return" aria-hidden="true"><span>Repeats</span></div>
        <p class="np-tg-loop__note">The cycle repeats.</p>
        ${advisory.length ? `<div class="np-tg-people">${advisory.map(personProfile).join("")}</div>` : ""}
        <div class="np-tg-support">
          <div>
            <h3>${escapeHtml(teamGroups.advisory.title)}</h3>
            <p>${escapeHtml(teamGroups.advisory.description)}</p>
          </div>
          <p class="np-tg-support__link"><a class="np-tg-textlink" href="/volunteer/">Explore volunteering</a></p>
        </div>
        <p class="np-tg-gov__foot"><a href="/the-cic/">Read more about The Newbie Parent</a> or <a href="/safeguarding/">read our safeguarding information</a>.</p>
      </div>
    </section>

    <section class="np-tg-founders" aria-labelledby="founders-title">
      <div class="np-tg-inner np-tg-founders__grid">
        <figure class="np-tg-founders__figure">
          <img src="${escapeHtml(foundersImage.src)}" alt="${escapeHtml(foundersImage.alt)}" width="683" height="1024" loading="lazy" decoding="async">
        </figure>
        <div class="np-tg-founders__copy">
          <h2 id="founders-title">Founded by Paul and Eugenia. Governed by a <em>board</em>.</h2>
          <p>Paul and Eugenia started The Newbie Parent and built the podcast. The organisation has grown into a community interest company with directors, advisers and volunteers who share responsibility for its direction, delivery and accountability.</p>
          <a class="np-tg-textlink" href="/founders/">Read the founders’ story</a>
        </div>
      </div>
    </section>

    <section class="np-tg-cta" id="work-with-us" aria-labelledby="work-with-us-title">
      <div class="np-tg-inner np-tg-cta__grid">
        <div class="np-tg-cta__head">
          <h2 id="work-with-us-title">Work with the board</h2>
          <p>We welcome conversations with funders, community organisations and people who want to contribute specialist skills.</p>
        </div>
        <ul class="np-tg-cta__links" role="list">
          <li><a href="/contact/"><span><strong>Contact the team</strong><span>Questions for the board, or about our work</span></span>${profileArrow}</a></li>
          <li><a href="/volunteer/"><span><strong>Explore volunteering</strong><span>Bring your time, skills and ideas</span></span>${profileArrow}</a></li>
          <li><a href="/partners/"><span><strong>Partner with us</strong><span>Funding, projects and community partnerships</span></span>${profileArrow}</a></li>
        </ul>
      </div>
    </section>
  </div>`;

  return {
    title,
    description,
    label: "Team and governance",
    blocks: [
      hero(
        {
          title,
          description: "Meet the board of directors who govern The Newbie Parent and keep its community purpose accountable.",
          section: "About us",
          action: { label: "Meet the board", href: "#board" },
        },
        communityImage,
      ),
      articleHtml([page]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* 200 Parenting Voices                                                       */
/* -------------------------------------------------------------------------- */

const volunteerFields: FormField[] = [
  { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
  { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
  { kind: "tel", name: "phone", label: "Phone number", autocomplete: "tel", help: "Optional, but useful on the day." },
  {
    kind: "checkboxes",
    name: "roles",
    label: "Which roles interest you?",
    legend: "Which roles interest you?",
    options: recordAttemptProject.volunteerRoles.map((role) => role.title),
    help: "Choose as many as you like. You can change your mind later.",
  },
  {
    kind: "select",
    name: "availability",
    label: "When are you usually available?",
    options: ["Weekdays", "Weekends", "Evenings", "Flexible"],
  },
  {
    kind: "textarea",
    name: "access",
    label: "Anything that would help you take part?",
    help: "Access, caring responsibilities or adjustments. This stays private.",
  },
  {
    kind: "consent",
    name: "consent",
    label: "I am happy for The Newbie Parent to contact me about volunteering. I understand I can ask to be removed at any time.",
    required: true,
  },
];

const sponsorFields: FormField[] = [
  { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
  { kind: "text", name: "organisation", label: "Organisation", autocomplete: "organization" },
  { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
  {
    kind: "select",
    name: "tier",
    label: "How would you like to help?",
    options: ["Community supporter", "Project partner", "Headline partner", "Not sure yet"],
  },
  {
    kind: "textarea",
    name: "message",
    label: "What could you offer?",
    placeholder: "Venue, equipment, funding, services or something else…",
  },
  {
    kind: "consent",
    name: "consent",
    label: "I am happy for The Newbie Parent to contact me about this enquiry.",
    required: true,
  },
];

function joinList(items: readonly string[]) {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function recordAttemptPage(event: PublicEvent | null = null) {
  const title = recordAttemptProject.title;
  const description =
    `Follow The Newbie Parent’s plans for the ${title}. Find project updates, volunteering opportunities, sponsorship and media information.`;
  const bookingHref = recordAttemptHref + "book/";
  const arrow = `<svg class="np-wa-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>`;

  const venue = recordAttemptProject.venue;
  const when = event?.startsAt ? formatEventMoment(event.startsAt, event.timeZone) || null : null;
  const missingDetails = [
    !recordAttemptProject.recordCategory ? "record category" : null,
    !when ? "date" : null,
    !venue ? "venue" : null,
  ].filter((item): item is string => item !== null);

  const bookingWhenSentence = when ? ` The event starts ${when}.` : "";
  const bookingIntro = "200 interviews in 24 hours. Each rehearsal interview lasts six minutes, followed by a one-minute transition.";
  let bookingCopy: string;
  if (!event) {
    bookingCopy = `${bookingIntro} Registration stays closed until the date, event time zone, format and timing rules are confirmed, then the 200-slot schedule is locked.`;
  } else if (event.registration === "open") {
    bookingCopy = `${bookingIntro}${bookingWhenSentence} Registration is open: choose a time, hold it while you add your details and confirm by email.`;
  } else if (event.registration === "scheduled" && event.opensAt) {
    bookingCopy = `${bookingIntro}${bookingWhenSentence} Registration opens ${formatEventMoment(event.opensAt, event.timeZone)}.`;
  } else if (event.registration === "closed") {
    bookingCopy = `${bookingIntro}${bookingWhenSentence} Registration has closed.`;
  } else {
    const missing = [
      !event.startsAt ? "the date and start time" : null,
      !event.timeZone ? "the event time zone" : null,
      !event.format ? "the interview format" : null,
      !event.timingRules ? "the timing rules" : null,
    ].filter((item): item is string => item !== null);
    bookingCopy = missing.length
      ? `${bookingIntro}${bookingWhenSentence} Registration stays closed until ${joinList(missing)} ${missing.length === 1 ? "is" : "are"} confirmed, then the 200-slot schedule is locked.`
      : `${bookingIntro}${bookingWhenSentence} Registration has not opened yet. Once it opens, the 200-slot schedule is locked.`;
  }

  const facts = [
    ["Status", recordAttemptProject.status],
    ["Record category", recordAttemptProject.recordCategory ?? "To be confirmed"],
    ["Event date", when ?? recordAttemptProject.attemptDate ?? "To be confirmed"],
    ["Venue", venue ?? "To be confirmed"],
  ] as const;

  const faqs = recordAttemptProject.faqs.map((faq) => {
    if (faq.question !== "When and where will it happen?" || (!when && !venue)) return faq;
    const answer = [
      when ? `200 Parenting Voices will take place on ${when}.` : "The date and time are not confirmed yet.",
      venue ? `The venue is ${venue}.` : when ? "The venue will be confirmed separately." : "",
      "Register your interest and we will contact you as soon as the details are agreed, before any public announcement.",
    ].filter(Boolean).join(" ");
    return { ...faq, answer };
  });

  const reasons = [
    {
      title: "Bring families together",
      body: "Create a safe, accessible event that families can join together rather than watch from the sidelines.",
    },
    {
      title: "Show what community can do",
      body: "Demonstrate the practical difference of a governed, volunteer-powered organisation working with partners.",
    },
    {
      title: "Build something lasting",
      body: "Use 200 Parenting Voices to build volunteers, partnerships and learning that continue after the day itself.",
    },
  ] as const;

  const updates = recordAttemptProject.updates.length
    ? `<ol class="np-wa-updates-list" role="list">${recordAttemptProject.updates.map((update) => `<li>
        <p class="np-wa-update-date">${escapeHtml(update.date)}</p>
        <h3>${escapeHtml(update.title)}</h3>
        <p>${escapeHtml(update.body)}</p>
      </li>`).join("")}</ol>`
    : `<div class="np-wa-empty">
        <p class="np-wa-empty__title">No public updates yet</p>
        <p>${missingDetails.length
          ? `The ${joinList(missingDetails)} ${missingDetails.length === 1 ? "is" : "are"} still being confirmed.`
          : "The next milestone will be published here."} <a href="#newsletter">Get project updates by email</a> to hear before anything is announced publicly.</p>
      </div>`;

  const page = `<div class="np-wa">
    <div class="np-wa-hero">
      <div class="np-wa-inner np-wa-hero__grid">
        <div class="np-wa-hero__copy">
          <p class="np-wa-status"><span class="np-wa-status__dot" aria-hidden="true"></span>${escapeHtml(recordAttemptProject.label)} · ${escapeHtml(recordAttemptProject.status)}</p>
          <h1 class="np-wa-hero__title">200 Parenting<br><em>Voices</em></h1>
          <p class="np-wa-hero__lede">200 interviews in 24 hours. ${escapeHtml(recordAttemptProject.summary)}</p>
          <div class="np-wa-hero__actions">
            <a class="np-wa-button" href="${bookingHref}">Reserve my slot</a>
            <a class="np-wa-textlink np-wa-textlink--light" href="#volunteer">Volunteer on the day</a>
          </div>
        </div>
        <figure class="np-wa-hero__figure">
          <img src="${escapeHtml(communityImage.src)}" alt="${escapeHtml(communityImage.alt)}" width="1216" height="896" loading="eager" decoding="async">
        </figure>
      </div>
    </div>

    <section class="np-wa-facts" aria-label="Project status">
      <div class="np-wa-inner">
        <dl class="np-wa-facts__grid">
          ${facts.map(([term, detail]) => `<div><dt>${escapeHtml(term)}</dt><dd>${escapeHtml(detail)}</dd></div>`).join("")}
        </dl>
      </div>
    </section>

    <section class="np-wa-why" id="why" aria-labelledby="why-title">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <h2 id="why-title">Why we are doing this</h2>
          <p>200 Parenting Voices is a reason to bring people together around a shared goal. It can give families something joyful and ambitious to take part in, while building the volunteer, partner and governance foundations the organisation needs for its next stage.</p>
        </div>
        <ol class="np-wa-reasons" role="list">
          ${reasons.map((reason, index) => `<li>
            <span class="np-wa-reasons__num" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
            <h3>${escapeHtml(reason.title)}</h3>
            <p>${escapeHtml(reason.body)}</p>
          </li>`).join("")}
        </ol>
      </div>
    </section>

    <section class="np-wa-book" id="reserve-slot" aria-labelledby="reserve-title">
      <div class="np-wa-inner np-wa-book__grid">
        <div class="np-wa-book__copy">
          <p class="np-wa-kicker">Participant interviews</p>
          <h2 id="reserve-title">Reserve my slot</h2>
          <p>${escapeHtml(bookingCopy)}</p>
          <a class="np-wa-button" href="${bookingHref}">Reserve my slot</a>
          <div class="np-wa-invite">
            <p class="np-wa-invite__label">Invite someone to take part</p>
            <div class="np-wa-invite__row">
              <a class="np-wa-invite__link" href="${escapeHtml(recordAttemptInvitePath)}">${escapeHtml(recordAttemptInviteUrl)}</a>
              <button class="np-wa-copy" type="button" data-copy-link="${escapeHtml(recordAttemptInviteUrl)}">Copy link</button>
            </div>
          </div>
        </div>
        <div class="np-wa-book__side">
          <ul class="np-wa-metrics" role="list">
            <li><strong>200</strong><span>rehearsal interviews</span></li>
            <li><strong>24</strong><span>hours</span></li>
            <li><strong>6</strong><span>minutes each</span></li>
            <li><strong>1</strong><span>minute changeover</span></li>
          </ul>
          <figure class="np-wa-qr">
            <img src="/newbie/record-attempt-qr.svg" alt="QR code linking to the interview booking page" width="152" height="152" loading="lazy" decoding="async">
            <figcaption>Scan to reserve a slot</figcaption>
          </figure>
        </div>
      </div>
    </section>

    <section class="np-wa-stages" id="how-it-works" aria-labelledby="how-it-works-title">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <h2 id="how-it-works-title">How 200 Parenting Voices will come together</h2>
          <p>There are four stages between the idea and a verified result. We will update this page as each one is confirmed.</p>
        </div>
        <ol class="np-wa-stages__list" role="list">
          ${recordAttemptProject.phases.map((phase, index) => `<li class="np-wa-stage" data-state="${phase.state}"${phase.state === "current" ? ' aria-current="step"' : ""}>
            <span class="np-wa-stage__marker" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
            <div class="np-wa-stage__body">
              <h3>${escapeHtml(phase.title)}${phase.state === "current" ? '<span class="np-wa-badge">Current stage</span>' : ""}</h3>
              <p>${escapeHtml(phase.description)}</p>
            </div>
          </li>`).join("")}
        </ol>
      </div>
    </section>

    <section class="np-wa-updates" id="updates" aria-labelledby="updates-title">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <h2 id="updates-title">Project updates</h2>
          <p>Milestones, decisions and announcements will be published here as the project moves forward.</p>
        </div>
        ${updates}
      </div>
    </section>

    <section class="np-wa-volunteer" id="volunteer" aria-labelledby="volunteer-heading">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <p class="np-wa-kicker">Volunteer</p>
          <h2 id="volunteer-heading">Be part of 200 Parenting Voices</h2>
          <p>200 Parenting Voices will need a team of trained volunteers on the day, and help with planning before it. Tell us what interests you and we will send role details when they are agreed.</p>
        </div>
        <ul class="np-wa-roles" role="list">
          ${recordAttemptProject.volunteerRoles.map((role, index) => `<li>
            <span class="np-wa-roles__num" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
            <div>
              <h3>${escapeHtml(role.title)}</h3>
              <p>${escapeHtml(role.description)}</p>
            </div>
          </li>`).join("")}
        </ul>
        <div class="np-wa-form" id="volunteer-form">
          <h3 class="np-wa-form__title">Register your interest</h3>
          <p class="np-wa-form__lede">Tell us which roles interest you and how you would like to help. We will be in touch when role details are agreed.</p>
          ${enquiryForm({
            id: "record-attempt-volunteer",
            fields: volunteerFields,
            submitLabel: "Register your interest",
            subject: `${title} — volunteer interest`,
          })}
        </div>
      </div>
    </section>

    <section class="np-wa-sponsor" id="sponsor" aria-labelledby="sponsor-heading">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <p class="np-wa-kicker">Sponsorship</p>
          <h2 id="sponsor-heading">Sponsor 200 Parenting Voices</h2>
          <p>Support can be financial, practical or in-kind. Each level below describes what the contribution makes possible and how we would recognise it.</p>
        </div>
        <ul class="np-wa-tiers" role="list">
          ${recordAttemptProject.sponsorTiers.map((tier) => `<li class="np-wa-tier">
            <h3>${escapeHtml(tier.name)}</h3>
            <p class="np-wa-tier__summary">${escapeHtml(tier.summary)}</p>
            <p class="np-wa-tier__label">What it supports</p>
            <ul class="np-wa-tier__list" role="list">${tier.support.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
            <p class="np-wa-tier__recognition">${escapeHtml(tier.recognition)}</p>
          </li>`).join("")}
        </ul>
        <div class="np-wa-form">
          <h3 class="np-wa-form__title">Request the sponsorship pack</h3>
          <p class="np-wa-form__lede">Tell us what you could offer and we will send costs, recognition options and next steps.</p>
          ${enquiryForm({
            id: "record-attempt-sponsor",
            fields: sponsorFields,
            submitLabel: "Request the sponsorship pack",
            subject: `${title} — sponsorship enquiry`,
          })}
        </div>
      </div>
    </section>

    <section class="np-wa-faq" id="faqs" aria-labelledby="faqs-title">
      <div class="np-wa-inner">
        <div class="np-wa-head">
          <h2 id="faqs-title">Questions</h2>
          <p>What is confirmed so far, and what happens next.</p>
        </div>
        <div class="np-wa-faq__list">
          ${faqs.map((faq) => `<details>
            <summary>${escapeHtml(faq.question)}</summary>
            <p>${escapeHtml(faq.answer)}</p>
          </details>`).join("")}
        </div>
      </div>
    </section>

    <section class="np-wa-media" id="media" aria-labelledby="media-title">
      <div class="np-wa-inner">
        <div class="np-wa-media__box">
          <p class="np-wa-kicker">Press</p>
          <h2 id="media-title">${escapeHtml(recordAttemptProject.media.title)}</h2>
          <p>${escapeHtml(recordAttemptProject.media.description)}</p>
          <p class="np-wa-media__links"><a class="np-wa-textlink" href="/media/">Make a media enquiry</a><a class="np-wa-textlink" href="/contact/">Contact the team</a></p>
        </div>
      </div>
    </section>

    <section class="np-wa-cta" aria-labelledby="cta-title">
      <div class="np-wa-inner np-wa-cta__grid">
        <div class="np-wa-cta__head">
          <h2 id="cta-title">Help make it happen</h2>
          <p>Whether you can give an hour, a skill or a partnership, there is a place for you at 200 Parenting Voices.</p>
        </div>
        <ul class="np-wa-cta__links" role="list">
          <li><a href="${bookingHref}"><span><strong>Reserve my slot</strong><span>Book a six-minute interview time</span></span>${arrow}</a></li>
          <li><a href="#volunteer"><span><strong>Volunteer at 200 Parenting Voices</strong><span>Join the team on the day or help with planning</span></span>${arrow}</a></li>
          <li><a href="#sponsor"><span><strong>Sponsor 200 Parenting Voices</strong><span>Funding, venues, equipment or services</span></span>${arrow}</a></li>
        </ul>
      </div>
    </section>
  </div>`;

  return {
    title,
    description,
    label: title,
    blocks: [
      hero(
        {
          title,
          description:
            "The Newbie Parent is planning 200 interviews in 24 hours. Reserve an interview time, volunteer on the day or partner with us to make it happen.",
          section: recordAttemptProject.label,
          action: { label: "Reserve my slot", href: bookingHref },
        },
        communityImage,
      ),
      articleHtml([page]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Volunteer centre                                                           */
/* -------------------------------------------------------------------------- */

function bulletList(items: readonly string[]) {
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function panel(title: string, items: readonly string[]) {
  return `<div class="np-panel"><h3>${escapeHtml(title)}</h3>${bulletList(items)}</div>`;
}

function volunteerPage() {
  const title = "Volunteer with us";
  const description =
    "Roles, time commitments and a straightforward application for people who want to give their time to families.";

  const fields: FormField[] = [
    { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
    { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
    { kind: "tel", name: "phone", label: "Phone number", autocomplete: "tel", help: "Optional." },
    {
      kind: "checkboxes",
      name: "roles",
      label: "Which roles interest you?",
      legend: "Which roles interest you?",
      options: [...volunteerRoles.map((role) => role.title), "Not sure yet"],
      help: "Choose as many as you like. Nothing is agreed until we have spoken.",
    },
    {
      kind: "select",
      name: "availability",
      label: "When are you usually free?",
      options: ["Weekdays", "Weekends", "Evenings", "Flexible"],
    },
    {
      kind: "textarea",
      name: "experience",
      label: "Experience or skills you would like to use",
      help: "Paid, unpaid or lived experience all count. This is optional.",
    },
    {
      kind: "textarea",
      name: "access",
      label: "Anything that would help you take part?",
      help: "Access, caring responsibilities or adjustments. This stays private.",
    },
    {
      kind: "consent",
      name: "consent",
      label:
        "I am happy for The Newbie Parent to contact me about volunteering. I understand I can ask to be removed at any time.",
      required: true,
    },
  ];

  const html = `<p class="np-lede">The Newbie Parent welcomes volunteers interested in supporting parenting education, community engagement and event delivery. You do not need experience to start, and every role comes with a briefing.</p>
  <ul class="np-stats" role="list">
    <li><strong>${volunteerRoles.length}</strong><span>volunteer opportunities</span></li>
    <li><strong>Flexible</strong><span>depending on the role and project</span></li>
    <li><strong>1</strong><span>named contact while you volunteer</span></li>
  </ul>
  ${sectionIndex([
    ["volunteer-roles", "Where you could help"],
    ["volunteer-how", "How volunteering works"],
    ["volunteer-notes", "Good to know"],
    ["volunteer-apply", "Register your interest"],
  ])}
  <section class="np-section" aria-labelledby="volunteer-roles">
    <h2 id="volunteer-roles">Where you could help</h2>
    <p>Each role below sets out what you would actually do, roughly how much time it takes and who it tends to suit.</p>
    <div class="np-wide"><ul class="np-roles np-roles--detailed" role="list">
      ${volunteerRoles.map((role) => `<li class="np-role">
        <span class="np-role__icon">${icon(role.icon)}</span>
        <h3>${escapeHtml(role.title)}</h3>
        <p>${escapeHtml(role.summary)}</p>
        <p class="np-role__meta">${icon("clock")}${escapeHtml(role.commitment)}</p>
        ${disclosure("Tasks and who it suits", `<ul class="np-role__tasks" role="list">${role.tasks.map((task) => `<li>${escapeHtml(task)}</li>`).join("")}</ul>
          <p class="np-role__suited"><strong>Good for:</strong> ${escapeHtml(role.suitedTo)}</p>`, `Tasks and who it suits for ${role.title}`)}
      </li>`).join("")}
    </ul></div>
  </section>
  <section class="np-section" aria-labelledby="volunteer-how">
    <h2 id="volunteer-how">How volunteering works</h2>
    <ol class="np-steps" role="list">
      ${volunteerSteps.map((step, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></div>
      </li>`).join("")}
    </ol>
    <div class="np-split">
      ${panel("What we ask of volunteers", volunteerAsks)}
      ${panel("What you can expect", volunteerGives)}
    </div>
  </section>
  <section class="np-section" aria-labelledby="volunteer-notes">
    <h2 id="volunteer-notes">Good to know</h2>
    <ul class="np-cards np-cards--3" role="list">
      ${volunteerNotes.map((note) => `<li class="np-card">
        <h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(note.body)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" id="volunteer-apply" aria-labelledby="volunteer-apply-heading">
    <p class="np-eyebrow">Apply</p>
    <h2 id="volunteer-apply-heading">Register your interest</h2>
    <p>Send the form and we will come back to you to arrange a conversation. You can also ask about a role that is not listed.</p>
    ${enquiryForm({
      id: "volunteer-application",
      fields,
      submitLabel: "Send volunteer enquiry",
      subject: "Volunteering enquiry",
    })}
  </section>`;

  return {
    title,
    description,
    label: "Volunteer centre",
    blocks: [
      hero(
        {
          title: "Give your time to families.",
          description:
            "Help organise a community event, make information easier to use or put your professional skills to work on a project.",
          section: "Volunteer centre",
          action: { label: "Apply to volunteer", href: "#volunteer-apply" },
        },
        communityImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Not sure where you fit?"),
        description: copyParagraph(
          "Tell us what you enjoy doing and how much time you have. We will suggest a role that fits rather than inventing one.",
        ),
        ctas: [
          cta({ label: "Ask about volunteering", href: "/contact/" }),
          cta({ label: "Read our safeguarding information", href: "/safeguarding/" }),
        ],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Partners and sponsorship                                                   */
/* -------------------------------------------------------------------------- */

function partnersPage() {
  const title = "Partners and funders";
  const description =
    "How organisations can fund, sponsor or deliver work with The Newbie Parent, and what they can expect in return.";

  const fields: FormField[] = [
    { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
    { kind: "text", name: "organisation", label: "Organisation", required: true, autocomplete: "organization" },
    { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
    {
      kind: "select",
      name: "partnership",
      label: "What kind of partnership?",
      options: ["Project partner", "Funder", "Grant funding", "In-kind supporter", "Sponsorship", "Not sure yet"],
    },
    {
      kind: "textarea",
      name: "message",
      label: "What would you like to do together?",
      placeholder: "The families you work with, a budget or deadline, or the support you have in mind…",
    },
    {
      kind: "consent",
      name: "consent",
      label: "I am happy for The Newbie Parent to contact me about this enquiry.",
      required: true,
    },
  ];

  const html = `<p class="np-lede">Partnerships work best when the purpose is clear. We agree what the contribution makes possible, how families are involved and what we will report at the end.</p>
  <dl class="np-facts">
    <div><dt>One contact</dt><dd>A named person for the whole partnership</dd></div>
    <div><dt>Written scope</dt><dd>Purpose, budget and reporting agreed up front</dd></div>
    <div><dt>Recognition</dt><dd>Agreed in advance, with an anonymous option</dd></div>
    <div><dt>Clear exit</dt><dd>An honest conversation if the work ends</dd></div>
  </dl>
  ${sectionIndex([
    ["partner-ways", "Ways to partner"],
    ["sponsorship", "Sponsorship"],
    ["recognition", "How we recognise support"],
    ["grants", "Grant funding"],
    ["partner-enquiry", "Start a partnership conversation"],
  ])}
  <section class="np-section" aria-labelledby="partner-ways">
    <h2 id="partner-ways">Ways to partner</h2>
    <ul class="np-roles" role="list">
      ${partnerTypes.map((type) => `<li class="np-role">
        <span class="np-role__icon">${icon(type.icon)}</span>
        <h3>${escapeHtml(type.title)}</h3>
        <p>${escapeHtml(type.summary)}</p>
        <ul class="np-role__tasks">${type.examples.map((example) => `<li>${escapeHtml(example)}</li>`).join("")}</ul>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="sponsorship">
    <h2 id="sponsorship">Sponsorship</h2>
    <p>${escapeHtml(sponsorshipEnquiriesOnly)}</p>
    <div class="np-split">
      ${panel("What we ask of partners", partnerAsks)}
      ${panel("What partners can expect", partnerGives)}
    </div>
  </section>
  <section class="np-section" aria-labelledby="recognition">
    <h2 id="recognition">How we recognise support</h2>
    <p>Recognition is agreed before work starts, so nobody is surprised by how their contribution appears.</p>
    ${bulletList(recognitionChannels)}
    <p class="np-note">Some supporters prefer to stay anonymous, and that is fine. We will never publish a logo, quote or family story without written consent.</p>
  </section>
  <section class="np-section" id="grants" aria-labelledby="grants-heading">
    <h2 id="grants-heading">Grant funding</h2>
    <p>${escapeHtml(grantEnquiriesOnly)}</p>
    <p class="np-textlink"><a href="#partner-enquiry">Start a grant enquiry</a></p>
  </section>
  <section class="np-section" id="partner-enquiry" aria-labelledby="partner-enquiry-heading">
    <p class="np-eyebrow">Enquire</p>
    <h2 id="partner-enquiry-heading">Start a partnership conversation</h2>
    <p>Tell us about your organisation and what you would like to make possible. If you have a deadline or a budget range, include it.</p>
    ${enquiryForm({
      id: "partner-enquiry-form",
      fields,
      submitLabel: "Send partnership enquiry",
      subject: "Partnership enquiry",
    })}
  </section>`;

  return {
    title,
    description,
    label: "Partners and funders",
    blocks: [
      hero(
        {
          title: "Work with us for families.",
          description:
            "We welcome conversations with organisations that want to help families access practical, inclusive support.",
          section: "Partners and funders",
          action: { label: "Start a conversation", href: "#partner-enquiry" },
        },
        communityImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Sponsor 200 Parenting Voices"),
        description: copyParagraph(
          `The ${recordAttemptProject.title} has its own sponsorship levels, from community supporter to headline partner.`,
        ),
        ctas: [cta({ label: "See the project sponsorship options", href: recordAttemptHref + "#sponsor" })],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Impact                                                                     */
/* -------------------------------------------------------------------------- */

function impactPage() {
  const title = "Impact";
  const description =
    "How The Newbie Parent measures reach, experience and change, and what it publishes when a reporting cycle closes.";

  const outcomes = projectOutcomes.length
    ? `<div class="np-table-wrap" tabindex="0" role="region" aria-labelledby="impact-outcomes-so-far">
        <table class="np-table">
          <thead><tr><th scope="col">Project</th><th scope="col">Outcome</th><th scope="col">How we know</th></tr></thead>
          <tbody>
            ${projectOutcomes.map((outcome) => `<tr>
              <th scope="row">${escapeHtml(outcome.project)}</th>
              <td>${escapeHtml(outcome.outcome)}</td>
              <td>${escapeHtml(outcome.measure)}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>`
    : `<p class="np-note">${escapeHtml(projectOutcomesPending)}</p>`;

  const baseline = `<ul class="np-stats np-stats--4" role="list">
      ${impactStats.map((stat) => `<li><strong>${escapeHtml(stat.value)}</strong><span>${escapeHtml(stat.label)}</span></li>`).join("")}
    </ul>
    <p class="np-note">${escapeHtml(impactPartnerNote)}</p>
    <h3 id="impact-outcomes-so-far">What we have seen so far</h3>
    ${outcomes}`;

  const html = `<div class="np-wide np-impact-overview">
    <p class="np-lede">Impact is not a number on a page. It is the answer to a question we agreed before the work started: who did this reach, what changed for them and what should we do differently?</p>
    ${sectionIndex([
      ["impact-measures", "What we measure"],
      ["impact-outcomes", "Outcomes we look for"],
      ["impact-reporting", "How reporting works"],
      ["impact-principles", "How we handle information"],
      ["impact-baseline", "Our figures"],
      ["impact-reports", "Reports"],
    ])}
  </div>
  <section class="np-section" aria-labelledby="impact-measures">
    <h2 id="impact-measures">What we measure</h2>
    <ul class="np-impact-measures" role="list">
      ${impactMeasures.map((measure) => `<li>
        <span class="np-role__icon">${icon(measure.icon)}</span>
        <div><h3>${escapeHtml(measure.title)}</h3><p>${escapeHtml(measure.question)}</p></div>
        <p class="np-impact-measures__description">${escapeHtml(measure.body)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="impact-outcomes">
    <h2 id="impact-outcomes">Outcomes we look for</h2>
    <p>Change happens at different speeds. We separate what should happen during an activity from what might show up months later.</p>
    <ol class="np-timeline" role="list">
      ${outcomeHorizons.map((horizon, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div>
          <h3>${escapeHtml(horizon.horizon)}</h3>
          ${bulletList(horizon.outcomes)}
        </div>
      </li>`).join("")}
    </ol>
  </section>
  <section class="np-section" aria-labelledby="impact-reporting">
    <h2 id="impact-reporting">How reporting works</h2>
    <ol class="np-steps" role="list">
      ${reportingSteps.map((step, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></div>
      </li>`).join("")}
    </ol>
  </section>
  <section class="np-section" aria-labelledby="impact-principles">
    <h2 id="impact-principles">How we handle information</h2>
    <ul class="np-feature-list" role="list">
      ${impactPrinciples.map((principle) => `<li>${icon("shield")}<span>${escapeHtml(principle)}</span></li>`).join("")}
    </ul>
  </section>
  <section class="np-section np-impact-baseline" aria-labelledby="impact-baseline">
    <h2 id="impact-baseline">Our impact figures</h2>
    <p>${escapeHtml(impactNote)}</p>
    ${baseline}
  </section>
  <section class="np-section" aria-labelledby="impact-reports">
    <h2 id="impact-reports">Reports</h2>
    ${impactReports.length
      ? `<ol class="np-updates" role="list">${impactReports.map((report) => `<li>
          <p class="np-update__date">${escapeHtml(report.date)}</p>
          <h3>${escapeHtml(report.title)}</h3>
          ${report.draft ? '<p class="np-update__draft">Draft report entry</p>' : ""}
          <p>${escapeHtml(report.summary)}</p>
          ${report.href ? `<p class="np-textlink"><a href="${escapeHtml(report.href)}">Request the summary</a></p>` : ""}
        </li>`).join("")}</ol>`
      : `<div class="np-empty">
          <p>The first annual report is being prepared. It will be published here after the current reporting year closes.</p>
          <p><a href="#newsletter">Get updates by email</a> or <a href="/contact/">ask for the latest summary</a>.</p>
        </div>`}
  </section>`;

  return {
    title,
    description,
    label: "Community impact",
    blocks: [
      hero(
        {
          title: "What changes for families?",
          description:
            "We look at who our work reaches, what families find useful and what they say still needs to change.",
          section: "Community impact",
          action: { label: "Talk to us about impact", href: "/contact/" },
        },
        communityImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Evaluate a project with us"),
        description: copyParagraph(
          "Partners can agree what information to capture, how to ask for feedback and how findings will be shared before a project begins.",
        ),
        ctas: [cta({ label: "Discuss a partnership", href: "/partners/" }), cta({ label: "Donate", href: "/donate/" })],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Resources                                                                  */
/* -------------------------------------------------------------------------- */

function resourcesPage() {
  const title = "Resources";
  const description =
    "Trusted starting points for pregnancy, the early years, family wellbeing, money and local support.";

  const bookPage = (side: "left" | "right" | "front" | "back", symbol: IconName) => `<span class="np-resource-book__page np-resource-book__page--${side}">
    <span class="np-resource-book__badge">${icon(symbol)}</span>
    <span class="np-resource-book__lines"></span>
  </span>`;

  const html = `<div class="np-wide np-resource-intro">
    <p class="np-lede">A short, checked list is more useful than a search engine at 2am. Everything below links to an established organisation and opens in a new tab.</p>
    <div class="np-resource-art" aria-hidden="true">
      <span class="np-resource-bookmark np-resource-bookmark--wellbeing">${icon("heart")}</span>
      <span class="np-resource-bookmark np-resource-bookmark--money">${icon("pound")}</span>
      <div class="np-resource-book">
        ${bookPage("left", "baby")}
        ${bookPage("right", "home")}
        <span class="np-resource-book__turn">
          ${bookPage("front", "book")}
          ${bookPage("back", "baby")}
        </span>
      </div>
    </div>
    <ul class="np-cards np-resource-topics" role="list">
      ${resourceCategories.map((category) => `<li class="np-card">
        <span class="np-role__icon">${icon(category.icon)}</span>
        <h3>${escapeHtml(category.name)}</h3>
        <p>${escapeHtml(category.summary)}</p>
      </li>`).join("")}
    </ul>
  </div>
  <section class="np-section np-resource-library" aria-labelledby="resource-library">
    <h2 id="resource-library">Browse the library</h2>
    <p>We link to the source rather than summarising it, so the information stays current and you can see who is responsible for it.</p>
    <div class="np-wide"><ul class="np-resource-grid" role="list">
      ${resources.map((resource) => `<li class="np-resource">
        <p class="np-resource__source">${escapeHtml(resource.source)} · ${escapeHtml(resource.category)}</p>
        <h3><a href="${escapeHtml(resource.href)}" target="_blank" rel="noreferrer noopener">${escapeHtml(resource.title)}${icon("external")}</a></h3>
        <p>${escapeHtml(resource.description)}</p>
      </li>`).join("")}
    </ul></div>
  </section>
  <section class="np-section" aria-labelledby="resource-toolkits">
    <h2 id="resource-toolkits">Our own guides</h2>
    <p>We are writing short, plain-English guides for the questions families ask us most often. They will be free to download when they are ready.</p>
    <ul class="np-cards np-cards--3" role="list">
      ${resourceToolkits.map((toolkit) => `<li class="np-card">
        <p class="np-eyebrow">In development</p>
        <h3>${escapeHtml(toolkit.title)}</h3>
        <p>${escapeHtml(toolkit.summary)}</p>
      </li>`).join("")}
    </ul>
    <p><a href="/contact/">Suggest a guide</a> or <a href="#newsletter">get told when they are published</a>.</p>
  </section>
  <section class="np-section" aria-labelledby="resource-policy">
    <h2 id="resource-policy">How we choose resources</h2>
    <p>We look for information from public services, established charities or professional bodies, with a clear owner and a recent update. A link is not an endorsement of everything on a website, and it is not a substitute for advice from a midwife, health visitor, GP or other professional who knows your family.</p>
    <p>If a link is out of date or you know a better source, <a href="/contact/">tell us</a>.</p>
  </section>`;

  return {
    title,
    description,
    label: "Family resources",
    blocks: [
      hero(
        {
          title: "Good information, close at hand.",
          description:
            "Find trusted starting points for questions that come up as you prepare for a baby, settle into a new routine or look for local support.",
          section: "Family resources",
          action: { label: "Browse the library", href: "#resource-library" },
        },
        familyImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Looking for a conversation instead?"),
        description: copyParagraph(
          "The podcast covers the questions families bring to us, with parents and guests speaking from experience.",
        ),
        ctas: [
          cta({ label: "Explore the podcast", href: "/podcast/" }),
          cta({ label: "Suggest a topic", href: "/contact/" }),
        ],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Events                                                                     */
/* -------------------------------------------------------------------------- */

function eventsPage() {
  const title = "Events";
  const description =
    "Community meet-ups, workshops and family days from The Newbie Parent, and how to host one with us.";

  const fields: FormField[] = [
    { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
    { kind: "text", name: "organisation", label: "Organisation or group", autocomplete: "organization" },
    { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
    {
      kind: "select",
      name: "eventType",
      label: "What kind of event?",
      options: ["Community meet-up", "Workshop", "Family fun day", "Something else"],
    },
    { kind: "text", name: "venue", label: "Possible venue or area" },
    {
      kind: "textarea",
      name: "message",
      label: "Tell us about the idea",
      placeholder: "Who it is for, what you would like to cover and any dates you have in mind…",
    },
    {
      kind: "consent",
      name: "consent",
      label: "I am happy for The Newbie Parent to contact me about this event idea.",
      required: true,
    },
  ];

  const listing = upcomingEvents.length
    ? `<ul class="np-updates" role="list">${upcomingEvents.map((event) => `<li>
        <p class="np-update__date">${escapeHtml(event.date)} · ${escapeHtml(event.venue)}</p>
        <h3>${escapeHtml(event.title)}</h3>
        <p>${escapeHtml(event.summary)}</p>
        ${event.bookingUrl ? `<p><a href="${escapeHtml(event.bookingUrl)}">Book a place</a></p>` : ""}
      </li>`).join("")}</ul>`
    : `<div class="np-empty">
        <p>There are no public dates confirmed yet. New events are announced to the newsletter and on Instagram first.</p>
        <p><a href="#newsletter">Join the newsletter</a> or <a href="/contact/">ask about an event</a>.</p>
      </div>`;

  const html = `<p class="np-lede">Our events are designed to be easy to walk into: a clear purpose, a welcome at the door and no expectation that you already know anyone.</p>
  <section class="np-section np-events-listing" aria-labelledby="event-listing">
    <h2 id="event-listing">What is coming up</h2>
    ${listing}
  </section>
  <section class="np-section" aria-labelledby="event-types">
    <h2 id="event-types">What our events look like</h2>
    <ul class="np-roles" role="list">
      ${eventTypes.map((type) => `<li class="np-role">
        <span class="np-role__icon">${icon(type.icon)}</span>
        <h3>${escapeHtml(type.title)}</h3>
        <p>${escapeHtml(type.summary)}</p>
        <p class="np-role__meta">${icon("users")}${escapeHtml(type.whoFor)}</p>
        <p class="np-role__meta">${icon("pound")}${escapeHtml(type.cost)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="event-expect">
    <h2 id="event-expect">What to expect</h2>
    <ul class="np-cards" role="list">
      ${eventExpectations.map((item) => `<li class="np-card">
        <h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="event-host">
    <h2 id="event-host">Host or propose an event</h2>
    <p>If you run a family group, community space or local service, we can plan something together. These are the steps we usually work through.</p>
    <ol class="np-steps" role="list">
      ${eventSteps.map((step, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div><p>${escapeHtml(step)}</p></div>
      </li>`).join("")}
    </ol>
  </section>
  <section class="np-section" id="propose-event" aria-labelledby="propose-event-heading">
    <p class="np-eyebrow">Propose</p>
    <h2 id="propose-event-heading">Tell us about your idea</h2>
    ${enquiryForm({
      id: "event-enquiry",
      fields,
      submitLabel: "Send event idea",
      subject: "Event enquiry",
    })}
  </section>`;

  return {
    title,
    description,
    label: "Events and workshops",
    blocks: [
      hero(
        {
          title: "Make time to come together.",
          description:
            "Our community events and workshops bring parents and caregivers together to share experiences and learn something useful.",
          section: "Events and workshops",
          action: { label: "Propose an event", href: "#propose-event" },
        },
        communityImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Bring an event to your community"),
        description: copyParagraph(
          "We work with venues, family groups and local services to shape events around the families already in the room.",
        ),
        ctas: [cta({ label: "Talk to us about an event", href: "/contact/" })],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Contact                                                                    */
/* -------------------------------------------------------------------------- */

function contactPage() {
  const title = "Contact";
  const description =
    "Contact The Newbie Parent about volunteering, partnerships, funding, podcast guests, press or community events.";

  const fields: FormField[] = [
    { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
    { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
    {
      kind: "select",
      name: "topic",
      label: "What is it about?",
      options: [
        "Volunteering",
        "Partnerships and funding",
        "Podcast or media",
        "Community event",
        "Safeguarding",
        "Something else",
      ],
    },
    {
      kind: "textarea",
      name: "message",
      label: "Your message",
      required: true,
      rows: 6,
      help: "Please do not include personal details about children or families in this form.",
    },
    {
      kind: "consent",
      name: "consent",
      label: "I am happy for The Newbie Parent to contact me about this message.",
      required: true,
    },
  ];

  const html = `<div class="np-wide np-contact-layout">
  <section id="contact-form" aria-labelledby="contact-form-heading">
    <h2 id="contact-form-heading">Send us a message</h2>
    <p class="np-lede">Use the form for a straightforward enquiry, email <a href="mailto:${escapeHtml(siteConfig.contactEmail ?? "")}">${escapeHtml(siteConfig.contactEmail ?? "")}</a>, or message us on Instagram if that is easier. If your question is about a specific project, mention it so it reaches the right person.</p>
    ${enquiryForm({
      id: "contact-enquiry",
      fields,
      submitLabel: "Send message",
      subject: "Website contact",
    })}
  </section>
  <section class="np-contact-next" aria-labelledby="contact-next">
    <h2 id="contact-next">What happens next</h2>
    <ol class="np-timeline" role="list">
      <li><span class="np-step__number">01</span><div><h3>We read it</h3><p>Your message goes to the team member responsible for that area, not into a general inbox that nobody checks.</p></div></li>
      <li><span class="np-step__number">02</span><div><h3>We reply</h3><p>We aim to reply within five working days. If it is urgent and relates to safeguarding, say so in the subject.</p></div></li>
      <li><span class="np-step__number">03</span><div><h3>We agree next steps</h3><p>If a conversation would help, we suggest a time. If we are not the right people, we say so and point you elsewhere where we can.</p></div></li>
    </ol>
  </section>
  </div>
  <section class="np-section" aria-labelledby="contact-other">
    <h2 id="contact-other">Other ways to reach us</h2>
    <ul class="np-resource-grid" role="list">
      <li class="np-resource">
        <p class="np-resource__source">Email</p>
        <h3>${escapeHtml(siteConfig.contactEmail ?? "")}</h3>
        <p>Website enquiries and general questions go to this inbox.</p>
        <p class="np-resource__links"><a href="mailto:${escapeHtml(siteConfig.contactEmail ?? "")}">Email us</a></p>
      </li>
      <li class="np-resource">
        <p class="np-resource__source">Social</p>
        <h3>Instagram and TikTok</h3>
        <p>Quick questions and day-to-day updates. Please keep personal details out of public comments.</p>
        <p class="np-resource__links"><a href="${escapeHtml(siteConfig.social.instagram)}">Instagram</a> · <a href="${escapeHtml(siteConfig.social.tiktok)}">TikTok</a></p>
      </li>
      <li class="np-resource">
        <p class="np-resource__source">Press</p>
        <h3>Media enquiries</h3>
        <p>Interviews, photography and comment on parenting, family wellbeing and community support.</p>
        <p class="np-resource__links"><a href="/media/">Media and press</a></p>
      </li>
      <li class="np-resource">
        <p class="np-resource__source">Safety</p>
        <h3>Safeguarding</h3>
        <p>How to raise a concern about an activity, and what to do if someone is in immediate danger.</p>
        <p class="np-resource__links"><a href="/safeguarding/">Safeguarding information</a></p>
      </li>
      <li class="np-resource">
        <p class="np-resource__source">Privacy</p>
        <h3>Your information</h3>
        <p>What happens to the details you share, and how to ask a question about them.</p>
        <p class="np-resource__links"><a href="/privacy/">Privacy information</a></p>
      </li>
    </ul>
  </section>`;

  return {
    title,
    description,
    label: "Contact",
    blocks: [
      hero(
        {
          title: "Let's talk.",
          description:
            "Get in touch about volunteering, partnerships, funding, podcast guests, press or community events.",
          section: "Contact",
          action: { label: "Send a message", href: "#contact-form" },
        },
        communityImage,
      ),
      articleHtml([html]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* The organisation                                                           */
/* -------------------------------------------------------------------------- */

function cicPage() {
  const title = "The Newbie Parent";
  const description =
    "What The Newbie Parent is, why it exists, how it is governed, the projects it runs and the difference it is trying to make.";

  const html = `<div class="np-wide np-cic-overview">
    <div>
      <p class="np-lede">The Newbie Parent is the organisation behind our programmes, partnerships and podcast. It exists to make practical, inclusive support easier for parents, caregivers and families to find.</p>
      ${sectionIndex([
        ["cic-purpose", "Why the organisation exists"],
        ["cic-what", "What a CIC is"],
        ["cic-governance", "How the organisation is governed"],
        ["cic-projects", "Projects"],
        ["cic-impact", "Impact"],
        ["cic-support", "Support the work"],
      ])}
    </div>
    <dl class="np-facts">
      ${cicFacts.map((fact) => `<div><dt>${escapeHtml(fact.term)}</dt><dd>${escapeHtml(fact.detail)}</dd></div>`).join("")}
    </dl>
  </div>
  <section class="np-section" aria-labelledby="cic-purpose">
    <h2 id="cic-purpose">Why the organisation exists</h2>
    <p>Our community purpose sets the boundary for everything we do. Work is only taken on when it can show a benefit to families, and the board is accountable for keeping it that way.</p>
    <ul class="np-roles" role="list">
      ${cicPillars.map((pillar) => `<li class="np-role">
        <span class="np-role__icon">${icon(pillar.icon)}</span>
        <h3>${escapeHtml(pillar.title)}</h3>
        <p>${escapeHtml(pillar.body)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="cic-what">
    <h2 id="cic-what">What a community interest company is</h2>
    <p>A CIC is a legal form built for community benefit. In plain terms:</p>
    <ul class="np-feature-list" role="list">
      ${cicMeaning.map((item) => `<li>${icon("check")}<span>${escapeHtml(item)}</span></li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="cic-governance">
    <h2 id="cic-governance">How the organisation is governed</h2>
    <p>Directors hold accountability, advisers test the thinking and the people delivering the work report back. That loop is what keeps the community purpose real rather than a statement on a page.</p>
    <div class="np-wide"><ol class="np-steps np-governance-flow" role="list">
      ${cicGovernance.map((step, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></div>
      </li>`).join("")}
    </ol></div>
    <p><a href="/team-and-governance/">Meet the board and advisory team</a> or read our <a href="/safeguarding/">safeguarding information</a>.</p>
  </section>
  <section class="np-section" aria-labelledby="cic-projects">
    <h2 id="cic-projects">Projects</h2>
    <p>The organisation is set up to hold more than one project. Each one has a clear purpose, a way to take part and a public account of what happened.</p>
    ${projectList("h3")}
    <p class="np-textlink"><a href="/projects/">See all projects</a></p>
  </section>
  <section class="np-section" aria-labelledby="cic-impact">
    <h2 id="cic-impact">Impact</h2>
    <p>These are the confirmed figures The Newbie Parent can currently publish.</p>
    <p class="np-note">${escapeHtml(impactNote)}</p>
    <ul class="np-stats np-stats--4" role="list">
      ${impactStats.map((stat) => `<li><strong>${escapeHtml(stat.value)}</strong><span>${escapeHtml(stat.label)}</span></li>`).join("")}
    </ul>
    <p class="np-note">${escapeHtml(impactPartnerNote)}</p>
    <p><a href="/impact/">Read how we measure impact</a> and what we publish when a reporting cycle closes.</p>
  </section>
  <section class="np-section" aria-labelledby="cic-support">
    <h2 id="cic-support">Support the work</h2>
    <p>There are three straightforward ways to help: give, volunteer or partner with us. Each one is scoped so you know what it supports before you commit.</p>
    <ul class="np-cards np-cards--3" role="list">
      <li class="np-card">
        <span class="np-role__icon">${icon("gift")}</span>
        <h3>Donate</h3>
        <p>Find out how the public donation facility will be introduced and other ways to support our work.</p>
        <p class="np-textlink"><a href="/donate/">Donation information</a></p>
      </li>
      <li class="np-card">
        <span class="np-role__icon">${icon("users")}</span>
        <h3>Volunteer</h3>
        <p>Give a few hours a month to events, workshops, communications or governance.</p>
        <p class="np-textlink"><a href="/volunteer/">Volunteer roles</a></p>
      </li>
      <li class="np-card">
        <span class="np-role__icon">${icon("handshake")}</span>
        <h3>Partner or fund</h3>
        <p>Fund a programme, sponsor a project or deliver something specific with us.</p>
        <p class="np-textlink"><a href="/partners/">Partnership options</a></p>
      </li>
    </ul>
    <p><a class="np-button" href="/donate/">Donate to The Newbie Parent</a></p>
  </section>`;

  return {
    title,
    description,
    label: "The organisation",
    blocks: [
      hero(
        {
          title: "A community interest company, accountable to families.",
          description:
            "The Newbie Parent provides the legal structure, governance and accountability for our community programmes and partnerships.",
          section: "About us",
          action: { label: "Donate", href: "/donate/" },
        },
        familyImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Questions about the organisation?"),
        description: copyParagraph(
          "Ask about governance, our community purpose, funding or how a decision was made. We will point you to the right person.",
        ),
        ctas: [
          cta({ label: "Contact the team", href: "/contact/" }),
          cta({ label: "Read the founders’ story", href: "/founders/" }),
        ],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Donate                                                                     */
/* -------------------------------------------------------------------------- */

function donatePage() {
  const title = "Donate";
  const description =
    "Information about giving to The Newbie Parent and other ways to support our work with families.";

  const donationLink = siteConfig.donationUrl;

  const give = donationLink
    ? `<p class="np-lede">Donations are processed securely by our payment provider. You can give once or set up a monthly gift.</p>
      <p><a class="np-button" href="${escapeHtml(donationLink)}" target="_blank" rel="noreferrer noopener">Donate securely</a></p>
      <p class="np-note">You will be taken to a secure payment page. The Newbie Parent does not store your card details.</p>`
    : `<p class="np-lede">${escapeHtml(donationStatement[0])}</p>
      <p>${escapeHtml(donationStatement[1])}</p>
      <p class="np-note">${escapeHtml(donationNote)}</p>`;

  const faqs = donationLink ? donationFaqs.slice(1) : donationFaqs;

  const html = `${give}
  <section class="np-section" aria-labelledby="donate-other">
    <h2 id="donate-other">Other ways to help</h2>
    <p>While the donation facility is being set up, there are other ways to support The Newbie Parent.</p>
    <ul class="np-roles np-roles--3" role="list">
      ${alternativeSupport.map((option) => `<li class="np-role">
        <span class="np-role__icon">${icon(option.icon)}</span>
        <h3>${escapeHtml(option.title)}</h3>
        <p>${escapeHtml(option.summary)}</p>
        <p class="np-textlink"><a href="${escapeHtml(option.href)}">${escapeHtml(option.linkLabel)}</a></p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="donate-faqs">
    <h2 id="donate-faqs">Donation questions</h2>
    <div class="np-faq">
      ${faqs.map((faq) => `<details>
        <summary>${escapeHtml(faq.question)}</summary>
        <p>${escapeHtml(faq.answer)}</p>
      </details>`).join("")}
    </div>
  </section>`;

  return {
    title,
    description,
    label: "Donate",
    blocks: [
      hero(
        {
          title: donationLink ? "Help us keep support within reach." : "Support our work with families.",
          description: donationLink
            ? "Your donation pays for the materials, venues, volunteer expenses and accessible resources that make our work possible."
            : "The Newbie Parent is establishing its financial and administrative systems to support community projects. A public donation facility will be introduced once appropriate payment arrangements and financial controls are in place.",
          section: "Support us",
          action: donationLink
            ? { label: "Donate securely", href: donationLink }
            : { label: "Other ways to help", href: "#donate-other" },
        },
        familyImage,
      ),
      articleHtml([html]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Funding a project instead?"),
        description: copyParagraph(
          "Organisations can talk to us about partnerships, sponsorship or grant enquiries.",
        ),
        ctas: [cta({ label: "See partnership options", href: "/partners/" })],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Projects index                                                             */
/* -------------------------------------------------------------------------- */

function projectList(heading: "h2" | "h3" = "h2") {
  return `<ul class="np-projects" role="list">
    ${projects.map((project) => `<li class="np-project">
      <a class="np-project__media" href="${escapeHtml(project.href)}" tabindex="-1" aria-hidden="true">
        <img src="${escapeHtml(project.image)}" alt="" width="1216" height="896" loading="lazy" decoding="async" data-np-motion="photo">
      </a>
      <div class="np-project__body">
        <p class="np-eyebrow">${escapeHtml(project.label)} · ${escapeHtml(project.status)}</p>
        <${heading}><a href="${escapeHtml(project.href)}">${escapeHtml(project.title)}</a></${heading}>
        <p>${escapeHtml(project.summary)}</p>
        <p class="np-textlink"><a href="${escapeHtml(project.href)}">Explore the project</a></p>
      </div>
    </li>`).join("")}
  </ul>`;
}

function projectsPage() {
  const title = "Projects";
  const description =
    `Explore the community projects The Newbie Parent is developing, including the ${recordAttemptProject.title}.`;

  const list = `<p class="np-lede">Projects are how the organisation turns its community purpose into something specific: a shared goal, a delivery plan and a way to report what changes.</p>
    <div class="np-wide np-project-showcase">${projectList()}</div>
    <section class="np-section" aria-labelledby="next-project">
      <h2 id="next-project">What comes next</h2>
      <p>The organisation is designed to hold several projects at once. As new community initiatives are agreed, they will be published here with the same structure: purpose, updates, ways to take part and a clear account of the outcome.</p>
      <p>If you have an idea for a project, or want to fund one, <a href="/partners/">talk to us about a partnership</a>.</p>
    </section>`;

  return {
    title,
    description,
    label: "Projects",
    blocks: [
      hero(
        {
          title,
          description,
          section: "Our work",
          action: { label: "Partner with us", href: "/partners/" },
        },
        communityImage,
      ),
      articleHtml([list]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Bring us a project"),
        description: copyParagraph(
          "We work with funders, community organisations and families to shape projects that are useful, inclusive and accountable.",
        ),
        ctas: [cta({ label: "Start a conversation", href: "/contact/" })],
      },
    ],
  };
}

export function buildNewbieInterior(route: string, event: PublicEvent | null = null) {
  const slug = route.replace(/^\/|\/$/g, "");
  if (slug === "podcast") return podcast();
  if (slug === "the-cic") return cicPage();
  if (slug === "team-and-governance") return teamPage();
  if (slug === recordAttemptProject.slug) return recordAttemptPage(event);
  if (slug === "projects") return projectsPage();
  if (slug === "volunteer") return volunteerPage();
  if (slug === "partners") return partnersPage();
  if (slug === "impact") return impactPage();
  if (slug === "resources") return resourcesPage();
  if (slug === "events") return eventsPage();
  if (slug === "contact") return contactPage();
  if (slug === "donate") return donatePage();
  if (!Object.hasOwn(allPages, slug)) return null;

  const page = allPages[slug];
  const sections = page.sections;
  const body = editorialBody(slug, sections);
  return {
    title: page.title,
    description: page.description,
    label: page.section ?? page.title,
    blocks: [
      hero(page, page.image ?? heroImages[slug]),
      body ? articleHtml([body]) : sections.length === 3 ? columns(sections.map(sectionHtml)) : article(sections),
    ],
  };
}
