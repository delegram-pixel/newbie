import type { IconName } from "./newbie-icons";

export type PartnerType = {
  title: string;
  icon: IconName;
  summary: string;
  examples: readonly string[];
};

export const partnerTypes: readonly PartnerType[] = [
  {
    title: "Project partner",
    icon: "handshake",
    summary: "Deliver something specific together, with shared planning and reporting.",
    examples: [
      "A workshop series with a local family group",
      "A research or listening project",
      "An event with a venue, school or service",
    ],
  },
  {
    title: "Funder",
    icon: "pound",
    summary: "Fund a programme, a resource or the core costs that keep delivery steady.",
    examples: [
      "A grant for a defined project",
      "Support for accessible materials",
      "Multi-year support for core delivery",
    ],
  },
  {
    title: "In-kind supporter",
    icon: "gift",
    summary: "Contribute space, equipment, expertise or services instead of money.",
    examples: [
      "A room for workshops or meetings",
      "Printing, photography or transport",
      "Professional advice or training",
    ],
  },
];

export type SponsorshipPackage = {
  name: string;
  ask: string;
  summary: string;
  includes: readonly string[];
  recognition: string;
  featured?: boolean;
};

export const sponsorshipPackages: readonly SponsorshipPackage[] = [
  {
    name: "Community supporter",
    ask: "From £250",
    summary: "Help cover the practical costs that make a family activity possible.",
    includes: [
      "Materials, refreshments and room costs",
      "Volunteer expenses for one activity",
      "Accessible formats where needed",
    ],
    recognition: "Named on the supporters list and thanked in a social post.",
  },
  {
    name: "Programme partner",
    ask: "From £1,000",
    summary: "Support a workshop series, resource or community project from start to finish.",
    includes: [
      "A defined programme of sessions",
      "Materials and accessibility costs",
      "Feedback and a short impact summary",
    ],
    recognition: "Logo on the programme page and materials, plus an impact summary.",
    featured: true,
  },
  {
    name: "Strategic partner",
    ask: "From £5,000 or multi-year",
    summary: "Back the CIC's core delivery and help shape what comes next.",
    includes: [
      "Core costs across a reporting year",
      "Capacity for planning and evaluation",
      "A quarterly update and annual report credit",
    ],
    recognition: "Logo on the partners page and annual report, joint announcements, quarterly briefings.",
  },
];

export const partnerAsks = [
  "A named contact who can make decisions",
  "A clear purpose and a realistic timeline",
  "Commitment to safeguarding, privacy and family consent",
  "Honest feedback if something is not working",
] as const;

export const partnerGives = [
  "One point of contact for the whole partnership",
  "A written scope, budget and reporting plan",
  "Recognition agreed in advance, including an option to stay anonymous",
  "No direct marketing to families or access to their details",
  "A clear exit conversation if the partnership ends",
] as const;

export const recognitionChannels = [
  "The partners and supporters section of this site",
  "Event programmes and printed materials",
  "Project pages and announcements related to the work you support",
  "The annual report, once published",
] as const;

export const grantPriorities = [
  {
    title: "Early years support",
    icon: "baby",
    summary: "Practical information and peer support for families in the first thousand days.",
    range: "£500–£5,000",
  },
  {
    title: "Community events",
    icon: "users",
    summary: "Accessible meet-ups and workshops that reduce isolation and build local connection.",
    range: "£250–£3,000",
  },
  {
    title: "Research and listening",
    icon: "search",
    summary: "Small-scale projects that help services hear what families actually need.",
    range: "£1,000–£8,000",
  },
] as const;

export const grantCriteria = [
  "The work benefits parents, caregivers and families",
  "Families help shape the questions and the delivery",
  "The budget is proportionate and clearly costed",
  "Access and safeguarding are planned from the start",
  "You are willing to share what worked and what did not",
] as const;

export const grantSteps = [
  {
    title: "Check the fit",
    body: "Read the priorities above and send a short enquiry through the form on this page.",
  },
  {
    title: "Agree the scope",
    body: "We turn the idea into a one-page plan: purpose, audience, budget and reporting.",
  },
  {
    title: "Make a decision",
    body: "The board or delegated panel decides, and we tell you either way with reasons.",
  },
  {
    title: "Deliver and report",
    body: "We agree reporting points before work starts and share a short summary at the end.",
  },
] as const;

export const grantWindow =
  "Enquiries are reviewed in March and September. If your funder has a fixed deadline, tell us the date and we will try to fit the conversation around it.";
