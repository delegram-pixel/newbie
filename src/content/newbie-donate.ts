import type { IconName } from "./newbie-icons";

export const donationStatement = [
  "The organisation is establishing its financial and administrative systems to support community projects.",
  "A public donation facility will be introduced once appropriate payment arrangements and financial controls are in place.",
] as const;

export const donationNote =
  "No public donation facility is open yet. We will publish the secure link here once payment arrangements and financial controls are in place.";

export const donationFaqs = [
  {
    question: "Can I donate now?",
    answer:
      "Not yet. The organisation is establishing its financial and administrative systems to support community projects. A public donation facility will be introduced once appropriate payment arrangements and financial controls are in place.",
  },
  {
    question: "Can The Newbie Parent CIC claim Gift Aid?",
    answer:
      "The Newbie Parent CIC is a community interest company, not a registered charity, so it cannot currently claim Gift Aid on donations. If that changes we will update this page before asking anyone to opt in.",
  },
] as const;

export const alternativeSupport: readonly {
  title: string;
  icon: IconName;
  summary: string;
  href: string;
  linkLabel: string;
}[] = [
  {
    title: "Volunteer your time",
    icon: "users",
    summary:
      "The Newbie Parent CIC welcomes volunteers interested in supporting parenting education, community engagement and event delivery.",
    href: "/volunteer/",
    linkLabel: "Explore volunteer opportunities",
  },
  {
    title: "Partner with us",
    icon: "handshake",
    summary:
      "Community organisations, services and institutions can work with us on projects, events and research.",
    href: "/partners/",
    linkLabel: "Start a partnership conversation",
  },
  {
    title: "Share our work",
    icon: "megaphone",
    summary:
      "Share the podcast and resource library with someone who might find them useful.",
    href: "/podcast/",
    linkLabel: "Explore the podcast",
  },
];
