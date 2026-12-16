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
    summary: "Discuss support for a programme, a resource or the core costs that keep delivery steady.",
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

export const sponsorshipEnquiriesOnly =
  "Sponsorship is enquiries only. Please contact us to discuss how your organisation could support our work.";

export const grantEnquiriesOnly =
  "Grant funding is enquiries only. If you would like to discuss a grant or funding idea, contact us and we will talk through the scope together.";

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
