import { recordAttemptHref, recordAttemptProject } from "./newbie-record-attempt";

export type ProjectSummary = {
  slug: string;
  title: string;
  label: string;
  status: string;
  summary: string;
  href: string;
  image: string;
  imageAlt: string;
};

export const projects: ProjectSummary[] = [
  {
    slug: recordAttemptProject.slug,
    title: recordAttemptProject.title,
    label: recordAttemptProject.label,
    status: recordAttemptProject.status,
    summary:
      "A proposed record attempt designed to bring families, volunteers and partners together — with updates, volunteering, sponsorship and media information in one place.",
    href: recordAttemptHref,
    image: "/newbie/community.webp",
    imageAlt: "Parents and caregivers sitting together with their children",
  },
];
