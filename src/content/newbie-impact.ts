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

export const impactReports: readonly { title: string; date: string; summary: string }[] = [];
