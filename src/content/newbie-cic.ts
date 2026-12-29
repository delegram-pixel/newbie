import type { IconName } from "./newbie-icons";

export const cicFacts = [
  { term: "Public name", detail: "The Newbie Parent" },
  { term: "Registered organisation", detail: "The Newbie Parent" },
  { term: "Legal form", detail: "Community Interest Company (CIC), limited by guarantee" },
  { term: "Registration status", detail: "Successfully incorporated in the UK" },
  { term: "Company number", detail: "17618930" },
  {
    term: "Registered office",
    detail: "167-169 Great Portland Street, 5th Floor, London W1W 5PF, United Kingdom",
  },
  { term: "Website", detail: "www.thenewbieparent.com" },
  { term: "Regulator", detail: "Office of the Regulator of Community Interest Companies" },
] as const;

export const cicPillars: readonly { title: string; icon: IconName; body: string }[] = [
  {
    title: "Community education",
    icon: "book",
    body: "Practical information, workshops and conversations that help families understand their options and ask better questions.",
  },
  {
    title: "Family wellbeing",
    icon: "heart",
    body: "Activities and peer support that reduce isolation and make it easier for parents and caregivers to look after themselves.",
  },
  {
    title: "Research and awareness",
    icon: "search",
    body: "Small-scale listening and research projects that show services what families need and where support is missing.",
  },
];

export const cicGovernance = [
  {
    title: "The board sets direction",
    body: "Directors agree the organisation's purpose, annual priorities and the programmes it will support. They are accountable for how resources are used.",
  },
  {
    title: "Advisers test decisions",
    body: "Specialist advisers challenge plans on legal, financial, research and strategic questions before commitments are made.",
  },
  {
    title: "Volunteers and partners deliver",
    body: "Volunteers and community partners shape and deliver the work. Their feedback goes back to the board through reporting and review.",
  },
] as const;

export const cicMeaning = [
  "A CIC is a limited company created to benefit the community rather than private shareholders.",
  "It has an asset lock, which means assets and profits must stay in the company or move to another organisation with a similar community purpose.",
  "It reports to the Office of the Regulator of Community Interest Companies on how it serves that purpose.",
] as const;
