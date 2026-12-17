import { escapeHtml } from "./html";
import { recordAttemptHref, recordAttemptProject } from "./newbie-record-attempt";
import { enquiryForm, type FormField } from "./newbie-forms";
import { icon, type IconName } from "./newbie-icons";
import { newbiePages, type EditorialLink, type EditorialPageData } from "./newbie-pages";
import { episodes, playlistUrl } from "./newbie-podcast";
import { projects } from "./newbie-projects";
import { teamGroups, teamMembers, teamProfilesPlaceholder, type TeamMember } from "./newbie-team";
import {
  impactMeasures,
  impactNote,
  impactPrinciples,
  impactReports,
  impactStats,
  outcomeHorizons,
  projectOutcomes,
  reportingSteps,
} from "./newbie-impact";
import {
  grantCriteria,
  grantPriorities,
  grantSteps,
  grantWindow,
  partnerAsks,
  partnerGives,
  partnerTypes,
  recognitionChannels,
  sponsorshipPackages,
} from "./newbie-partners";
import { cicFacts, cicGovernance, cicMeaning, cicPillars } from "./newbie-cic";
import { donationFaqs, donationImpact, donationNote, givingOptions, pledgeAmounts } from "./newbie-donate";
import { siteConfig } from "./newbie-site";
import { eventExpectations, eventSteps, eventTypes, upcomingEvents } from "./newbie-events";
import { resourceCategories, resources, resourceToolkits } from "./newbie-resources";
import { volunteerAsks, volunteerGives, volunteerNotes, volunteerRoles, volunteerSteps } from "./newbie-volunteer";

const heroSettings = { padding: 1, margin: 0, hide_border: true };
const bodySettings = { padding: 1, margin: 0, hide_border: false };

const imageSizes: Readonly<Record<string, { width: number; height: number }>> = {
  "/newbie/community.webp": { width: 1216, height: 896 },
  "/newbie/family.webp": { width: 1216, height: 896 },
  "/newbie/featured-episode.webp": { width: 1280, height: 720 },
  "/newbie/founders.webp": { width: 1440, height: 960 },
  "/newbie/podcast-studio.webp": { width: 1152, height: 648 },
};

const familyImage = { src: "/newbie/family.webp", alt: "A parent sitting with their child" };
const communityImage = { src: "/newbie/community.webp", alt: "Adults and babies sitting together in a community space" };
const foundersImage = { src: "/newbie/founders.webp", alt: "Founders Paul and Eugenia with their children" };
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

function rich(value: string) {
  return { html: value, classes: null };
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

const roleIcons: Readonly<Record<TeamMember["icon"], string>> = {
  community:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  operations:
    '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  partnerships:
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  strategy:
    '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  legal:
    '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  finance:
    '<rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/>',
  research:
    '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  secretary:
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
};

function personCard(member: TeamMember) {
  const group = teamGroups[member.group];
  const media = member.photo
    ? `<img src="${escapeHtml(member.photo.src)}" alt="${escapeHtml(member.photo.alt)}" width="88" height="88" loading="lazy" decoding="async">`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${roleIcons[member.icon]}</svg>`;
  const identity = member.name
    ? `<h3 class="np-person__name">${escapeHtml(member.name)}</h3><p class="np-person__role">${escapeHtml(member.role)}</p>`
    : `<h3 class="np-person__role">${escapeHtml(member.role)}</h3>`;

  return `<article class="np-person" data-group="${member.group}">
    <div class="np-person__head">
      <div class="np-person__media">${media}</div>
      <div class="np-person__id">
        <p class="np-person__tag">${escapeHtml(group.title)}</p>
        ${identity}
        ${member.placeholder ? '<p class="np-person__draft">Placeholder profile</p>' : ""}
      </div>
    </div>
    <p class="np-person__bio">${escapeHtml(member.bio)}</p>
    ${disclosure("Responsibilities and expertise", `<div class="np-person__details">
      <div>
        <h4>Responsibilities</h4>
        <ul>${member.responsibilities.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>Areas of expertise</h4>
        <ul class="np-chips">${member.expertise.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </div>
    </div>`, `Responsibilities and expertise for ${member.name ?? member.role}`)}
  </article>`;
}

function teamPage() {
  const title = "Team and governance";
  const description =
    "The directors, advisers and volunteer leaders who govern The Newbie Parent CIC and keep its community purpose accountable.";
  const board = teamMembers.filter((member) => member.group === "board");
  const advisory = teamMembers.filter((member) => member.group === "advisory");

  const intro = `<p class="np-lede">The Newbie Parent is a team-led organisation. A board of directors holds accountability for the CIC, supported by an advisory team and volunteers with specialist expertise.</p>
    <ul class="np-stats" role="list">
      <li><strong>${board.length}</strong><span>directors on the board</span></li>
      <li><strong>${advisory.length}</strong><span>advisers and volunteer leaders</span></li>
      <li><strong>1</strong><span>community interest company</span></li>
    </ul>
    <p>Each role below sets out what the person is responsible for and the expertise they bring. Where a role is still being filled, the profile is published by role until an appointment is confirmed.</p>`;

  const governance = `<section class="np-section" aria-labelledby="governance">
    <h2 id="governance">How decisions are made</h2>
    <p>Governance is the structure that keeps a community organisation accountable. At The Newbie Parent CIC it works in three repeating steps.</p>
    <ol class="np-steps" role="list">
      <li><span class="np-step__number">01</span><div><h3>Set direction</h3><p>The board agrees the CIC's purpose, annual priorities and the programmes it will support.</p></div></li>
      <li><span class="np-step__number">02</span><div><h3>Oversee resources</h3><p>Directors review budgets, funding, risk and delivery, and ask what a decision will change for families.</p></div></li>
      <li><span class="np-step__number">03</span><div><h3>Report back</h3><p>Minutes, decisions and impact reporting keep the board accountable to the community it serves.</p></div></li>
    </ol>
    <p><a href="/the-cic/">Read more about The Newbie Parent CIC</a> or <a href="/safeguarding/">read our safeguarding information</a>.</p>
  </section>`;

  const note = teamProfilesPlaceholder
    ? `<p class="np-note">These are placeholder profiles. Names, biographies and photographs are being confirmed and will be replaced before launch. If you would like to be considered for a director or advisory role, <a href="/contact/">contact the team</a>.</p>`
    : "";

  const html = `${intro}
    ${sectionIndex([
      ["board-of-directors", teamGroups.board.title],
      ["advisory-team", teamGroups.advisory.title],
      ["governance", "How decisions are made"],
    ])}
    ${note}
    <section class="np-section" aria-labelledby="board-of-directors">
      <h2 id="board-of-directors">${escapeHtml(teamGroups.board.title)}</h2>
      <p>${escapeHtml(teamGroups.board.description)}</p>
      <div class="np-wide"><div class="np-team">${board.map(personCard).join("")}</div></div>
    </section>
    <section class="np-section" aria-labelledby="advisory-team">
      <h2 id="advisory-team">${escapeHtml(teamGroups.advisory.title)}</h2>
      <p>${escapeHtml(teamGroups.advisory.description)}</p>
      <div class="np-wide"><div class="np-team">${advisory.map(personCard).join("")}</div></div>
    </section>
    ${governance}`;

  return {
    title,
    description,
    label: "Team and governance",
    blocks: [
      hero(
        {
          title,
          description,
          section: "About us",
          action: { label: "Contact the team", href: "/contact/" },
        },
        communityImage,
      ),
      articleHtml([html]),
      {
        type: "signpost",
        settings: bodySettings,
        is_compact: true,
        layout: "image_right",
        asset: asset(foundersImage),
        asset_mobile: null,
        asset_mobile_options: "desktop",
        label: { text: "Founders" },
        heading: rich("Founded by Paul and Eugenia. Governed by a <em>board</em>."),
        description: copyParagraph(
          "Paul and Eugenia started The Newbie Parent and built the podcast. The organisation has grown into a CIC with directors, advisers and volunteers who share responsibility for its direction, delivery and accountability.",
        ),
        ctas: [cta({ label: "Read the founders’ story", href: "/founders/" })],
      },
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Work with the board"),
        description: copyParagraph(
          "We welcome conversations with funders, community organisations and people who want to contribute specialist skills.",
        ),
        ctas: [
          cta({ label: "Contact the team", href: "/contact/" }),
          cta({ label: "Explore volunteering", href: "/volunteer/" }),
        ],
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* Official World Record Attempt                                              */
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
    label: "I am happy for The Newbie Parent CIC to contact me about volunteering. I understand I can ask to be removed at any time.",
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
    label: "I am happy for The Newbie Parent CIC to contact me about this enquiry.",
    required: true,
  },
];

function recordAttemptPage() {
  const title = recordAttemptProject.title;
  const description =
    `Follow The Newbie Parent CIC’s plans for the ${title}. Find project updates, volunteering opportunities, sponsorship and media information.`;

  const facts = `<p class="np-lede">${escapeHtml(recordAttemptProject.summary)}</p>
    <dl class="np-facts">
      <div><dt>Status</dt><dd>${escapeHtml(recordAttemptProject.status)}</dd></div>
      <div><dt>Record category</dt><dd>${escapeHtml(recordAttemptProject.recordCategory ?? "To be confirmed")}</dd></div>
      <div><dt>Attempt date</dt><dd>${escapeHtml(recordAttemptProject.attemptDate ?? "To be confirmed")}</dd></div>
      <div><dt>Venue</dt><dd>${escapeHtml(recordAttemptProject.venue ?? "To be confirmed")}</dd></div>
    </dl>
    ${sectionIndex([
      ["how-it-works", "How the attempt will come together"],
      ["reserve-slot", "Reserve a slot"],
      ["updates", "Project updates"],
      ["volunteer", "Volunteer"],
      ["sponsor", "Sponsorship"],
      ["faqs", "Questions"],
      ["media", "Press"],
    ])}
    <h2>Why we are doing this</h2>
    <p>A record attempt is a reason to bring people together around a shared goal. It can give families something joyful and ambitious to take part in, while building the volunteer, partner and governance foundations the CIC needs for its next stage.</p>
    <ul class="np-cards np-cards--3" role="list">
      <li class="np-card"><h3>Bring families together</h3><p>Create a safe, accessible event that families can join together rather than watch from the sidelines.</p></li>
      <li class="np-card"><h3>Show what community can do</h3><p>Demonstrate the practical difference of a governed, volunteer-powered organisation working with partners.</p></li>
      <li class="np-card"><h3>Build something lasting</h3><p>Turn the attempt into volunteers, partnerships and learning that continue after the day itself.</p></li>
    </ul>`;

  const booking = `<section class="np-section" aria-labelledby="reserve-slot">
    <p class="np-eyebrow">Participant interviews</p>
    <h2 id="reserve-slot">Reserve my slot</h2>
    <p>200 interviews in 24 hours. Each rehearsal interview lasts six minutes, followed by a one-minute transition. Registration stays closed until the date, event time zone, format and timing rules are confirmed, then the 200-slot schedule is locked.</p>
    <p><a href="${recordAttemptHref}book/">Reserve my slot</a></p>
  </section>`;

  const phases = `<section class="np-section" aria-labelledby="how-it-works">
    <h2 id="how-it-works">How the attempt will come together</h2>
    <p>There are four stages between the idea and a verified result. We will update this page as each one is confirmed.</p>
    <ol class="np-timeline" role="list">
      ${recordAttemptProject.phases.map((phase, index) => `<li data-state="${phase.state}"${phase.state === "current" ? ' aria-current="step"' : ""}>
        <span class="np-step__number">${String(index + 1).padStart(2, "0")}</span>
        <div>
          <h3>${escapeHtml(phase.title)}${phase.state === "current" ? '<span class="np-badge">Current stage</span>' : ""}</h3>
          <p>${escapeHtml(phase.description)}</p>
        </div>
      </li>`).join("")}
    </ol>
  </section>
  <section class="np-section" aria-labelledby="updates">
    <h2 id="updates">Project updates</h2>
    ${recordAttemptProject.updates.length
      ? `<ol class="np-updates" role="list">${recordAttemptProject.updates.map((update) => `<li>
          <p class="np-update__date">${escapeHtml(update.date)}</p>
          <h3>${escapeHtml(update.title)}</h3>
          <p>${escapeHtml(update.body)}</p>
        </li>`).join("")}</ol>`
      : `<div class="np-empty">
          <p>There are no public updates yet. The record category, date and venue are still being confirmed.</p>
          <p><a href="#newsletter">Get project updates by email</a> to hear before anything is announced publicly.</p>
        </div>`}
  </section>`;

  const volunteer = `<span class="np-anchor" id="volunteer" aria-hidden="true"></span>
  <section class="np-section" aria-labelledby="volunteer-heading">
    <p class="np-eyebrow">Volunteer</p>
    <h2 id="volunteer-heading">Be part of the attempt</h2>
    <p>The attempt will need a team of trained volunteers on the day, and help with planning before it. Tell us what interests you and we will send role details when they are agreed.</p>
    <ul class="np-roles" role="list">
      ${recordAttemptProject.volunteerRoles.map((role) => `<li><h3>${escapeHtml(role.title)}</h3><p>${escapeHtml(role.description)}</p></li>`).join("")}
    </ul>
    ${enquiryForm({
      id: "record-attempt-volunteer",
      fields: volunteerFields,
      submitLabel: "Register your interest",
      subject: `${title} — volunteer interest`,
    })}
  </section>`;

  const sponsor = `<span class="np-anchor" id="sponsor" aria-hidden="true"></span>
  <section class="np-section" aria-labelledby="sponsor-heading">
    <p class="np-eyebrow">Sponsorship</p>
    <h2 id="sponsor-heading">Sponsor the attempt</h2>
    <p>Support can be financial, practical or in-kind. Each level below describes what the contribution makes possible and how we would recognise it.</p>
    <ul class="np-tiers" role="list">
      ${recordAttemptProject.sponsorTiers.map((tier) => `<li class="np-tier">
        <h3>${escapeHtml(tier.name)}</h3>
        <p class="np-tier__summary">${escapeHtml(tier.summary)}</p>
        <h4>What it supports</h4>
        <ul>${tier.support.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <p class="np-tier__recognition">${escapeHtml(tier.recognition)}</p>
      </li>`).join("")}
    </ul>
    ${enquiryForm({
      id: "record-attempt-sponsor",
      fields: sponsorFields,
      submitLabel: "Request the sponsorship pack",
      subject: `${title} — sponsorship enquiry`,
    })}
  </section>`;

  const faqs = `<section class="np-section" aria-labelledby="faqs">
    <h2 id="faqs">Questions</h2>
    <div class="np-faq">
      ${recordAttemptProject.faqs.map((faq) => `<details>
        <summary>${escapeHtml(faq.question)}</summary>
        <p>${escapeHtml(faq.answer)}</p>
      </details>`).join("")}
    </div>
  </section>
  <section class="np-section" aria-labelledby="media">
    <div class="np-callout">
      <p class="np-eyebrow">Press</p>
      <h2 id="media">${escapeHtml(recordAttemptProject.media.title)}</h2>
      <p>${escapeHtml(recordAttemptProject.media.description)}</p>
      <p><a href="/media/">Make a media enquiry</a> or <a href="/contact/">contact the team</a>.</p>
    </div>
  </section>`;

  return {
    title,
    description,
    label: title,
    blocks: [
      hero(
        {
          title,
          description:
            "Reserve a time for the 200 interviews in 24 hours, follow the project, volunteer your time or partner with us to make it happen.",
          section: recordAttemptProject.label,
          action: { label: "Reserve my slot", href: `${recordAttemptHref}book/` },
        },
        communityImage,
      ),
      articleHtml([facts + booking + phases + volunteer + sponsor + faqs]),
      {
        type: "signpost_no_image",
        settings: { ...bodySettings, hide_border: true },
        layout: "button_right",
        heading: copy("Help make it happen"),
        description: copyParagraph(
          "Whether you can give an hour, a skill or a partnership, there is a place for you in this attempt.",
        ),
        ctas: [
          cta({ label: "Volunteer on the attempt", href: "#volunteer" }),
          cta({ label: "Sponsor the attempt", href: "#sponsor" }),
        ],
      },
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
        "I am happy for The Newbie Parent CIC to contact me about volunteering. I understand I can ask to be removed at any time.",
      required: true,
    },
  ];

  const html = `<p class="np-lede">Volunteers make the practical side of our work possible: welcoming families, running activities, keeping information accurate and helping the CIC stay accountable. You do not need experience to start, and every role comes with a briefing.</p>
  <ul class="np-stats" role="list">
    <li><strong>${volunteerRoles.length}</strong><span>roles you can apply for</span></li>
    <li><strong>2–4</strong><span>hours a month, typically</span></li>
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
    "How organisations can fund, sponsor or deliver work with The Newbie Parent CIC, and what they can expect in return.";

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
      label: "I am happy for The Newbie Parent CIC to contact me about this enquiry.",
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
    ["sponsorship", "Sponsorship packages"],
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
    <h2 id="sponsorship">Sponsorship packages</h2>
    <p>These are starting points, not fixed prices. Every partnership is scoped individually and the final figure depends on what the work needs.</p>
    <ul class="np-tiers" role="list">
      ${sponsorshipPackages.map((tier) => `<li class="np-tier">
        <p class="np-tier__ask">${escapeHtml(tier.ask)}</p>
        <h3>${escapeHtml(tier.name)}</h3>
        <p class="np-tier__summary">${escapeHtml(tier.summary)}</p>
        <h4>What it supports</h4>
        <ul>${tier.includes.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <p class="np-tier__recognition">Recognition: ${escapeHtml(tier.recognition)}</p>
      </li>`).join("")}
    </ul>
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
    <p>We welcome grant conversations that fit our community purpose. The priorities below are a guide, not a rigid list. If your funding programme works differently, tell us and we will say honestly whether it is a fit.</p>
    <ul class="np-roles" role="list">
      ${grantPriorities.map((priority) => `<li class="np-role">
        <span class="np-role__icon">${icon(priority.icon)}</span>
        <h3>${escapeHtml(priority.title)}</h3>
        <p>${escapeHtml(priority.summary)}</p>
        <p class="np-role__meta">${icon("pound")}Typical grant ${escapeHtml(priority.range)}</p>
      </li>`).join("")}
    </ul>
    <h3 class="np-subhead">What we look for</h3>
    ${bulletList(grantCriteria)}
    <h3 class="np-subhead">How a grant enquiry works</h3>
    <ol class="np-steps" role="list">
      ${grantSteps.map((step, index) => `<li>
        <span class="np-step__number">0${index + 1}</span>
        <div><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.body)}</p></div>
      </li>`).join("")}
    </ol>
    <p class="np-note">${escapeHtml(grantWindow)}</p>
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
        heading: copy("Sponsor the record attempt"),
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
    "How The Newbie Parent CIC measures reach, experience and change, and what it publishes when a reporting cycle closes.";

  const baseline = `<ul class="np-stats np-stats--4" role="list">
      ${impactStats.map((stat) => `<li><strong>${escapeHtml(stat.value)}</strong><span>${escapeHtml(stat.label)}</span></li>`).join("")}
    </ul>
    <h3 id="impact-outcomes-so-far">What we have seen so far</h3>
    <p>These are early outcomes from current delivery. Each one names the measure behind it, so you can see how the claim was checked.</p>
    <div class="np-table-wrap" tabindex="0" role="region" aria-labelledby="impact-outcomes-so-far">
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
    </div>`;

  const html = `<div class="np-wide np-impact-overview">
    <p class="np-lede">Impact is not a number on a page. It is the answer to a question we agreed before the work started: who did this reach, what changed for them and what should we do differently?</p>
    ${sectionIndex([
      ["impact-measures", "What we measure"],
      ["impact-outcomes", "Outcomes we look for"],
      ["impact-reporting", "How reporting works"],
      ["impact-principles", "How we handle information"],
      ["impact-baseline", "Working baseline for review"],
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
    <h2 id="impact-baseline">Working baseline for review</h2>
    <p>${escapeHtml(impactNote)}</p>
    ${disclosure("View baseline figures and draft outcomes", baseline)}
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
    "Community meet-ups, workshops and family days from The Newbie Parent CIC, and how to host one with us.";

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
      label: "I am happy for The Newbie Parent CIC to contact me about this event idea.",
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
    "Contact The Newbie Parent CIC about volunteering, partnerships, funding, podcast guests, press or community events.";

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
      label: "I am happy for The Newbie Parent CIC to contact me about this message.",
      required: true,
    },
  ];

  const html = `<div class="np-wide np-contact-layout">
  <section id="contact-form" aria-labelledby="contact-form-heading">
    <h2 id="contact-form-heading">Send us a message</h2>
    <p class="np-lede">Use the form for a straightforward enquiry, or message us on Instagram or Facebook if that is easier. If your question is about a specific project, mention it so it reaches the right person.</p>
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
        <p class="np-resource__source">Social</p>
        <h3>Instagram and Facebook</h3>
        <p>Quick questions and day-to-day updates. Please keep personal details out of public comments.</p>
        <p class="np-resource__links"><a href="https://www.instagram.com/thenewbieparent">Instagram</a> · <a href="https://www.facebook.com/thenewbieparent">Facebook</a></p>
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
/* The CIC                                                                    */
/* -------------------------------------------------------------------------- */

function cicPage() {
  const title = "The Newbie Parent CIC";
  const description =
    "What The Newbie Parent CIC is, why it exists, how it is governed, the projects it runs and the difference it is trying to make.";

  const html = `<div class="np-wide np-cic-overview">
    <div>
      <p class="np-lede">The Newbie Parent CIC is the organisation behind our programmes, partnerships and podcast. It exists to make practical, inclusive support easier for parents, caregivers and families to find.</p>
      ${sectionIndex([
        ["cic-purpose", "Why the CIC exists"],
        ["cic-what", "What a CIC is"],
        ["cic-governance", "How the CIC is governed"],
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
    <h2 id="cic-purpose">Why the CIC exists</h2>
    <p>Our community purpose sets the boundary for everything the CIC does. Work is only taken on when it can show a benefit to families, and the board is accountable for keeping it that way.</p>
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
    <h2 id="cic-governance">How the CIC is governed</h2>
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
    <p>The CIC is set up to hold more than one project. Each one has a clear purpose, a way to take part and a public account of what happened.</p>
    ${projectList("h3")}
    <p class="np-textlink"><a href="/projects/">See all projects</a></p>
  </section>
  <section class="np-section" aria-labelledby="cic-impact">
    <h2 id="cic-impact">Impact</h2>
    <p>These are the working figures for the current reporting period. They cover activities, resources, the podcast and the volunteer programme.</p>
    <p class="np-note">${escapeHtml(impactNote)}</p>
    <ul class="np-stats np-stats--4" role="list">
      ${impactStats.map((stat) => `<li><strong>${escapeHtml(stat.value)}</strong><span>${escapeHtml(stat.label)}</span></li>`).join("")}
    </ul>
    <p><a href="/impact/">Read how we measure impact</a> and what we publish when a reporting cycle closes.</p>
  </section>
  <section class="np-section" aria-labelledby="cic-support">
    <h2 id="cic-support">Support the work</h2>
    <p>There are three straightforward ways to help: give, volunteer or partner with us. Each one is scoped so you know what it supports before you commit.</p>
    <ul class="np-cards np-cards--3" role="list">
      <li class="np-card">
        <span class="np-role__icon">${icon("gift")}</span>
        <h3>Donate</h3>
        <p>Fund materials, venue costs, volunteer expenses and accessible resources for families.</p>
        <p class="np-textlink"><a href="/donate/">Ways to give</a></p>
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
    label: "The CIC",
    blocks: [
      hero(
        {
          title: "A community interest company, accountable to families.",
          description:
            "The Newbie Parent CIC provides the legal structure, governance and accountability for our community programmes and partnerships.",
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
        heading: copy("Questions about the CIC?"),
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
    "Support The Newbie Parent CIC with a one-off or monthly donation, or fundraise for our work with families.";

  const donationLink = siteConfig.donationUrl;

  const fields: FormField[] = [
    { kind: "text", name: "name", label: "Your name", required: true, autocomplete: "name" },
    { kind: "email", name: "email", label: "Email address", required: true, autocomplete: "email" },
    {
      kind: "select",
      name: "amount",
      label: "How much would you like to give?",
      options: pledgeAmounts,
    },
    {
      kind: "select",
      name: "frequency",
      label: "How often?",
      options: ["One-off", "Monthly"],
    },
    {
      kind: "textarea",
      name: "message",
      label: "Anything you would like us to know?",
      help: "Optional. Tell us if the gift is for a particular project or in memory of someone.",
    },
    {
      kind: "consent",
      name: "consent",
      label:
        "I am happy for The Newbie Parent CIC to contact me about this donation. I understand I can ask to be removed at any time.",
      required: true,
    },
  ];

  const give = donationLink
    ? `<p class="np-lede">Donations are processed securely by our payment provider. You can give once or set up a monthly gift.</p>
      <p><a class="np-button" href="${escapeHtml(donationLink)}" target="_blank" rel="noreferrer noopener">Donate securely</a></p>
      <p class="np-note">You will be taken to a secure payment page. The Newbie Parent CIC does not store your card details.</p>`
    : `<p class="np-lede">Online card giving is being set up. You can still pledge now and we will send the secure payment link as soon as it opens.</p>
      <p class="np-note">${escapeHtml(donationNote)}</p>`;

  const html = `${give}
  <section class="np-section" aria-labelledby="donate-impact">
    <h2 id="donate-impact">What your donation pays for</h2>
    <p>Donations cover the practical costs of delivery. These are indicative examples, not exact prices.</p>
    <ul class="np-amounts" role="list">
      ${donationImpact.map((item) => `<li class="np-amount">
        <strong>${escapeHtml(item.amount)}</strong>
        <span>${escapeHtml(item.body)}</span>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="donate-ways">
    <h2 id="donate-ways">Ways to give</h2>
    <ul class="np-roles np-roles--4" role="list">
      ${givingOptions.map((option) => `<li class="np-role">
        <span class="np-role__icon">${icon(option.icon)}</span>
        <h3>${escapeHtml(option.title)}</h3>
        <p>${escapeHtml(option.summary)}</p>
      </li>`).join("")}
    </ul>
  </section>
  <section class="np-section" aria-labelledby="donate-faqs">
    <h2 id="donate-faqs">Donation questions</h2>
    <div class="np-faq">
      ${donationFaqs.map((faq) => `<details>
        <summary>${escapeHtml(faq.question)}</summary>
        <p>${escapeHtml(faq.answer)}</p>
      </details>`).join("")}
    </div>
  </section>
  <section class="np-section" id="donate-pledge" aria-labelledby="donate-pledge-heading">
    <p class="np-eyebrow">${donationLink ? "Stay in touch" : "Pledge"}</p>
    <h2 id="donate-pledge-heading">${donationLink ? "Tell us about your gift" : "Register your interest"}</h2>
    <p>${donationLink
      ? "If you would like your donation to support a particular project, or need a receipt for a bank transfer, send us a note."
      : "Send this short form and we will email you the secure payment link when online giving opens. There is no commitment until you pay."}</p>
    ${enquiryForm({
      id: "donation-pledge",
      fields,
      submitLabel: donationLink ? "Send a note" : "Pledge a donation",
      subject: "Donation enquiry",
    })}
  </section>
  <section class="np-section" aria-labelledby="donate-other">
    <h2 id="donate-other">Other ways to help</h2>
    <p>If giving money is not possible, time and skills are just as useful.</p>
    <ul class="np-feature-list" role="list">
      <li>${icon("users")}<span><a href="/volunteer/">Volunteer with us</a> at events, workshops or behind the scenes.</span></li>
      <li>${icon("handshake")}<span><a href="/partners/">Partner with us</a> as an organisation, funder or in-kind supporter.</span></li>
      <li>${icon("megaphone")}<span>Share the podcast and <a href="/resources/">resource library</a> with someone who might need them.</span></li>
    </ul>
  </section>`;

  return {
    title,
    description,
    label: "Donate",
    blocks: [
      hero(
        {
          title: "Help us keep support within reach.",
          description:
            "Your donation pays for the materials, venues, volunteer expenses and accessible resources that make our work possible.",
          section: "Support us",
          action: { label: "Ways to give", href: "#donate-ways" },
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
          "Organisations can fund a programme, sponsor the record attempt or agree a multi-year partnership with clear reporting.",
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
    `Explore the community projects The Newbie Parent CIC is developing, including the ${recordAttemptProject.title}.`;

  const list = `<p class="np-lede">Projects are how the CIC turns its community purpose into something specific: a shared goal, a delivery plan and a way to report what changes.</p>
    <div class="np-wide np-project-showcase">${projectList()}</div>
    <section class="np-section" aria-labelledby="next-project">
      <h2 id="next-project">What comes next</h2>
      <p>The CIC is designed to hold several projects at once. As new community initiatives are agreed, they will be published here with the same structure: purpose, updates, ways to take part and a clear account of the outcome.</p>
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

export function buildNewbieInterior(route: string) {
  const slug = route.replace(/^\/|\/$/g, "");
  if (slug === "podcast") return podcast();
  if (slug === "the-cic") return cicPage();
  if (slug === "team-and-governance") return teamPage();
  if (slug === recordAttemptProject.slug) return recordAttemptPage();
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
