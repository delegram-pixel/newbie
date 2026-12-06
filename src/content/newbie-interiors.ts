import { escapeHtml } from "./html";
import { guinnessProject } from "./newbie-guinness";
import { enquiryForm, type FormField } from "./newbie-forms";
import { newbiePages, type EditorialLink, type EditorialPageData } from "./newbie-pages";
import { episodes, playlistUrl } from "./newbie-podcast";
import { projects } from "./newbie-projects";
import { teamGroups, teamMembers, teamProfilesPending, type TeamMember } from "./newbie-team";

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
const foundersImage = { src: "/newbie/founders.webp", alt: "Founders Paul and Eugenia with their children" };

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

const customRoutes = ["podcast", "projects", "team-and-governance", "guinness-world-records"] as const;

export const newbieInteriorRoutes = [...Object.keys(allPages), ...customRoutes].map((slug) => "/" + slug);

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

function articleHtml(blocks: readonly string[]) {
  return {
    type: "article_feature",
    settings: bodySettings,
    content: blocks.map((html) => ({ type: "text", html })),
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
      </div>
    </div>
    <p class="np-person__bio">${escapeHtml(member.bio)}</p>
    <div class="np-person__details">
      <div>
        <h4>Responsibilities</h4>
        <ul>${member.responsibilities.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </div>
      <div>
        <h4>Areas of expertise</h4>
        <ul class="np-chips">${member.expertise.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
      </div>
    </div>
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

  const note = teamProfilesPending
    ? `<p class="np-note">Director and adviser names, biographies and photographs will be added here as appointments are confirmed. If you would like to be considered for an advisory role, <a href="/contact/">contact the team</a>.</p>`
    : "";

  const html = `${intro}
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
    ${governance}
    ${note}`;

  return {
    title,
    description,
    label: "Team and governance",
    blocks: [
      hero({
        title,
        description,
        section: "About us",
        action: { label: "Contact the team", href: "/contact/" },
      }),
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
/* Guinness World Records project                                             */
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
    options: guinnessProject.volunteerRoles.map((role) => role.title),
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

function guinnessPage() {
  const title = guinnessProject.title;
  const description =
    "Follow the proposed Guinness World Records attempt from The Newbie Parent CIC: project updates, volunteering, sponsorship and media information.";

  const facts = `<p class="np-lede">${escapeHtml(guinnessProject.summary)}</p>
    <dl class="np-facts">
      <div><dt>Status</dt><dd>${escapeHtml(guinnessProject.status)}</dd></div>
      <div><dt>Record category</dt><dd>${escapeHtml(guinnessProject.recordCategory ?? "To be confirmed")}</dd></div>
      <div><dt>Attempt date</dt><dd>${escapeHtml(guinnessProject.attemptDate ?? "To be confirmed")}</dd></div>
      <div><dt>Venue</dt><dd>${escapeHtml(guinnessProject.venue ?? "To be confirmed")}</dd></div>
    </dl>
    <h2>Why we are doing this</h2>
    <p>A record attempt is a reason to bring people together around a shared goal. It can give families something joyful and ambitious to take part in, while building the volunteer, partner and governance foundations the CIC needs for its next stage.</p>
    <ul class="np-cards np-cards--3" role="list">
      <li class="np-card"><h3>Bring families together</h3><p>Create a safe, accessible event that families can join together rather than watch from the sidelines.</p></li>
      <li class="np-card"><h3>Show what community can do</h3><p>Demonstrate the practical difference of a governed, volunteer-powered organisation working with partners.</p></li>
      <li class="np-card"><h3>Build something lasting</h3><p>Turn the attempt into volunteers, partnerships and learning that continue after the day itself.</p></li>
    </ul>`;

  const phases = `<section class="np-section" aria-labelledby="how-it-works">
    <h2 id="how-it-works">How the attempt will come together</h2>
    <p>There are four stages between the idea and a verified result. We will update this page as each one is confirmed.</p>
    <ol class="np-timeline" role="list">
      ${guinnessProject.phases.map((phase, index) => `<li data-state="${phase.state}">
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
    ${guinnessProject.updates.length
      ? `<ol class="np-updates" role="list">${guinnessProject.updates.map((update) => `<li>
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
      ${guinnessProject.volunteerRoles.map((role) => `<li><h3>${escapeHtml(role.title)}</h3><p>${escapeHtml(role.description)}</p></li>`).join("")}
    </ul>
    ${enquiryForm({
      id: "guinness-volunteer",
      fields: volunteerFields,
      submitLabel: "Register your interest",
      subject: "Guinness World Records attempt — volunteer interest",
    })}
  </section>`;

  const sponsor = `<span class="np-anchor" id="sponsor" aria-hidden="true"></span>
  <section class="np-section" aria-labelledby="sponsor-heading">
    <p class="np-eyebrow">Sponsorship</p>
    <h2 id="sponsor-heading">Sponsor the attempt</h2>
    <p>Support can be financial, practical or in-kind. Each level below describes what the contribution makes possible and how we would recognise it.</p>
    <ul class="np-tiers" role="list">
      ${guinnessProject.sponsorTiers.map((tier) => `<li class="np-tier">
        <h3>${escapeHtml(tier.name)}</h3>
        <p class="np-tier__summary">${escapeHtml(tier.summary)}</p>
        <h4>What it supports</h4>
        <ul>${tier.support.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
        <p class="np-tier__recognition">${escapeHtml(tier.recognition)}</p>
      </li>`).join("")}
    </ul>
    ${enquiryForm({
      id: "guinness-sponsor",
      fields: sponsorFields,
      submitLabel: "Request the sponsorship pack",
      subject: "Guinness World Records attempt — sponsorship enquiry",
    })}
  </section>`;

  const faqs = `<section class="np-section" aria-labelledby="faqs">
    <h2 id="faqs">Questions</h2>
    <div class="np-faq">
      ${guinnessProject.faqs.map((faq) => `<details>
        <summary>${escapeHtml(faq.question)}</summary>
        <p>${escapeHtml(faq.answer)}</p>
      </details>`).join("")}
    </div>
  </section>
  <section class="np-section" aria-labelledby="media">
    <div class="np-callout">
      <p class="np-eyebrow">Press</p>
      <h2 id="media">${escapeHtml(guinnessProject.media.title)}</h2>
      <p>${escapeHtml(guinnessProject.media.description)}</p>
      <p><a href="/media/">Make a media enquiry</a> or <a href="/contact/">contact the team</a>.</p>
    </div>
  </section>`;

  return {
    title,
    description,
    label: "Guinness World Records",
    blocks: [
      hero(
        {
          title: "A record attempt, built with families.",
          description:
            "The Newbie Parent CIC is developing a proposed Guinness World Records attempt. Follow the project, volunteer your time or partner with us to make it happen.",
          section: "Guinness World Records project",
          action: { label: "Register your interest", href: "#volunteer" },
        },
        communityImage,
      ),
      articleHtml([facts + phases + volunteer + sponsor + faqs]),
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
/* Projects index                                                             */
/* -------------------------------------------------------------------------- */

function projectsPage() {
  const title = "Projects";
  const description =
    "The community projects and initiatives developed by The Newbie Parent CIC, including the proposed Guinness World Records attempt.";

  const list = `<p class="np-lede">Projects are how the CIC turns its community purpose into something specific: a shared goal, a delivery plan and a way to report what changes.</p>
    <ul class="np-projects" role="list">
      ${projects.map((project) => `<li class="np-project">
        <a class="np-project__media" href="${escapeHtml(project.href)}" tabindex="-1" aria-hidden="true">
          <img src="${escapeHtml(project.image)}" alt="" width="1216" height="896" loading="lazy" decoding="async">
        </a>
        <div class="np-project__body">
          <p class="np-eyebrow">${escapeHtml(project.label)} · ${escapeHtml(project.status)}</p>
          <h2><a href="${escapeHtml(project.href)}">${escapeHtml(project.title)}</a></h2>
          <p>${escapeHtml(project.summary)}</p>
          <p class="np-textlink"><a href="${escapeHtml(project.href)}">Explore the project</a></p>
        </div>
      </li>`).join("")}
    </ul>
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
      hero({
        title,
        description,
        section: "Our work",
        action: { label: "Partner with us", href: "/partners/" },
      }),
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
  if (slug === "team-and-governance") return teamPage();
  if (slug === "guinness-world-records") return guinnessPage();
  if (slug === "projects") return projectsPage();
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
