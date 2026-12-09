import type { IconName } from "./newbie-icons";
import { recordAttemptTitle } from "./newbie-record-attempt";

export const givingOptions: readonly { title: string; icon: IconName; summary: string }[] = [
  {
    title: "One-off donation",
    icon: "gift",
    summary: "Give once, at a level that works for you. Every contribution goes towards delivery costs.",
  },
  {
    title: "Monthly giving",
    icon: "heart",
    summary: "Regular support lets us plan workshops and resources instead of funding them one event at a time.",
  },
  {
    title: "Fundraise for us",
    icon: "users",
    summary: "A sponsored walk, a bake sale or a birthday fundraiser. We will send a pack and thank your supporters.",
  },
  {
    title: "Corporate giving",
    icon: "handshake",
    summary: "Match funding, payroll giving or a corporate donation linked to a project you care about.",
  },
];

export const donationImpact = [
  { amount: "£10", body: "Materials for a family at a community workshop." },
  { amount: "£25", body: "A volunteer's travel and expenses for one session." },
  { amount: "£50", body: "An accessible resource pack for a family." },
  { amount: "£100", body: "A community meet-up with room, refreshments and materials." },
] as const;

export const pledgeAmounts = ["£10", "£25", "£50", "£100", "£250", "Other amount"] as const;

export const donationFaqs = [
  {
    question: "How is a donation used?",
    answer:
      "Donations pay for delivery costs: materials, venue hire, volunteer expenses, accessible formats and the time needed to plan and report. We publish a summary of reach and spending in the annual report.",
  },
  {
    question: "Can I choose what my donation supports?",
    answer:
      `Yes. Tell us in the message box if you want to support a particular project, such as the ${recordAttemptTitle}, and we will confirm whether that is possible before accepting the gift.`,
  },
  {
    question: "Can you claim Gift Aid?",
    answer:
      "The Newbie Parent CIC is a community interest company, not a registered charity, so we cannot currently claim Gift Aid on donations. If that changes we will update this page before asking anyone to opt in.",
  },
  {
    question: "How do I change or cancel a monthly donation?",
    answer:
      "Monthly gifts are managed by our payment provider. You will receive a receipt with a link to manage or cancel the plan, and you can always contact us and we will help.",
  },
  {
    question: "Will I get a receipt?",
    answer:
      "Yes. Online donations produce an automatic receipt. For bank transfers or fundraising, ask us and we will send one.",
  },
] as const;

export const donationNote =
  "We are choosing a UK payment provider that handles one-off and monthly gifts. Nothing is taken until you follow the secure link.";
