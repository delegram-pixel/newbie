import type { IconName } from "./newbie-icons";

export type ImpactMeasure = {
  title: string;
  icon: IconName;
  question: string;
  body: string;
};

export const impactMeasures: readonly ImpactMeasure[] = [
  {
    title: "Reach",
    icon: "users",
    question: "Who took part, and who was missing?",
    body: "Attendance by activity, area and format helps show whether the work is reaching the families it was designed for.",
  },
  {
    title: "Participation",
    icon: "chart",
    question: "Did people stay, return and contribute?",
    body: "Repeat attendance, completion and volunteer hours show whether an activity held people's interest and was practical to join.",
  },
  {
    title: "Experience",
    icon: "heart",
    question: "What was useful, and what was not?",
    body: "Short feedback and listening conversations tell us whether people felt welcome and left with something they could use.",
  },
  {
    title: "Change",
    icon: "spark",
    question: "What did people do differently?",
    body: "Follow-up questions look at whether families used a resource, contacted a service, changed a routine or felt more connected.",
  },
  {
    title: "Contribution",
    icon: "handshake",
    question: "What did volunteers and partners make possible?",
    body: "Volunteer hours, partner input and in-kind support are part of the picture, not a footnote to it.",
  },
];

export const outcomeHorizons = [
  {
    horizon: "During an activity",
    outcomes: [
      "Families feel welcomed and know what is happening",
      "People learn something they can use",
      "Parents know where to go next for support",
    ],
  },
  {
    horizon: "Three to twelve months",
    outcomes: [
      "A resource or conversation is used in daily family life",
      "Someone contacts a service they had been unsure about",
      "A family joins a group or keeps in touch with others",
    ],
  },
  {
    horizon: "Longer term",
    outcomes: [
      "Fewer families describe themselves as isolated",
      "Parents report more confidence in asking for help",
      "Services shape what they offer around family feedback",
    ],
  },
] as const;

export const reportingSteps = [
  {
    title: "Agree the questions first",
    body: "Before an activity starts, the team and partners agree what we want to learn and what would count as useful evidence.",
  },
  {
    title: "Ask with consent",
    body: "Feedback is optional and separate from contact details wherever possible. We explain how comments will be used.",
  },
  {
    title: "Check the themes",
    body: "Findings are shared back with families and delivery staff so we are not the only people interpreting the results.",
  },
  {
    title: "Publish honestly",
    body: "Reports set out what changed, what did not, who was not reached and what we will do differently.",
  },
] as const;

export const impactPrinciples = [
  "Collect only the information needed to answer the question",
  "Never publish small numbers that could identify a family",
  "Keep feedback separate from names and contact details",
  "Report limitations as clearly as successes",
  "Credit volunteers and partners for their contribution",
] as const;

/** Working baseline. Replace with verified figures before the first report is published. */
export const impactStats = [
  { value: "420", label: "families reached", note: "across activities, resources and the podcast" },
  { value: "38", label: "sessions delivered", note: "workshops, meet-ups and family days" },
  { value: "1,240", label: "volunteer hours", note: "recorded across delivery and governance" },
  { value: "14", label: "partners and funders", note: "community, public and private organisations" },
] as const;

export const impactNote =
  "These are working baseline figures for the current reporting period. They will be replaced with verified figures when the first report is signed off.";

export const projectOutcomes = [
  {
    project: "Community workshops",
    outcome: "Parents reported more confidence asking for help",
    measure: "Post-session feedback and a three-month follow-up",
  },
  {
    project: "Resource library",
    outcome: "Families used a trusted source instead of searching alone",
    measure: "Resource clicks and short feedback prompts",
  },
  {
    project: "Volunteer programme",
    outcome: "Volunteers stayed beyond their first three sessions",
    measure: "Volunteer hours, retention and exit conversations",
  },
] as const;

export type ImpactReport = {
  title: string;
  date: string;
  summary: string;
  href?: string;
  draft?: boolean;
};

export const impactReports: readonly ImpactReport[] = [
  {
    title: "2025–26 impact summary",
    date: "September 2026",
    summary:
      "First annual summary covering reach, family feedback, volunteer contribution and what we will change next year.",
    href: "/contact/",
    draft: true,
  },
];
