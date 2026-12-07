import type { IconName } from "./newbie-icons";

export type Resource = {
  title: string;
  source: string;
  category: "Early years" | "Wellbeing" | "Money and rights" | "Local support";
  description: string;
  href: string;
};

export const resourceCategories: readonly { name: Resource["category"]; icon: IconName; summary: string }[] = [
  {
    name: "Early years",
    icon: "baby",
    summary: "Pregnancy, feeding, sleep, development and the first years.",
  },
  {
    name: "Wellbeing",
    icon: "heart",
    summary: "Mental health support for parents, caregivers and families.",
  },
  {
    name: "Money and rights",
    icon: "pound",
    summary: "Childcare costs, benefits, work and knowing what you are entitled to.",
  },
  {
    name: "Local support",
    icon: "home",
    summary: "Finding services, groups and help in your own area.",
  },
];

export const resources: readonly Resource[] = [
  {
    title: "Start for Life",
    source: "NHS",
    category: "Early years",
    description:
      "Official guidance on pregnancy, feeding, caring for a baby and the early years, including what to expect at appointments.",
    href: "https://www.nhs.uk/start-for-life/",
  },
  {
    title: "Baby and toddler health",
    source: "NHS",
    category: "Early years",
    description:
      "Health information for babies and toddlers, from common illnesses to development reviews and vaccinations.",
    href: "https://www.nhs.uk/baby/",
  },
  {
    title: "Antenatal and postnatal support",
    source: "NCT",
    category: "Early years",
    description:
      "Courses, groups and information for pregnancy, birth and the first months with a new baby.",
    href: "https://www.nct.org.uk/",
  },
  {
    title: "Every Mind Matters",
    source: "NHS",
    category: "Wellbeing",
    description:
      "Practical advice and tools for looking after your mental wellbeing, including stress, sleep and low mood.",
    href: "https://www.nhs.uk/every-mind-matters/",
  },
  {
    title: "Perinatal mental health",
    source: "PANDAS Foundation",
    category: "Wellbeing",
    description:
      "Support for people experiencing anxiety, depression or other mental health difficulties before and after birth.",
    href: "https://www.pandasfoundation.org.uk/",
  },
  {
    title: "Samaritans",
    source: "Samaritans",
    category: "Wellbeing",
    description:
      "Free, confidential listening for anyone who is struggling, whatever the time of day.",
    href: "https://www.samaritans.org/",
  },
  {
    title: "Help with childcare costs",
    source: "GOV.UK",
    category: "Money and rights",
    description:
      "Check what support is available for childcare, including free hours and tax-free childcare.",
    href: "https://www.gov.uk/help-with-childcare-costs",
  },
  {
    title: "Benefits and money advice",
    source: "Citizens Advice",
    category: "Money and rights",
    description:
      "Independent advice on benefits, debt, housing and the practical questions that affect family budgets.",
    href: "https://www.citizensadvice.org.uk/",
  },
  {
    title: "Work and family",
    source: "Working Families",
    category: "Money and rights",
    description:
      "Information on parental leave, flexible working and rights at work when you are caring for a family.",
    href: "https://workingfamilies.org.uk/",
  },
  {
    title: "Find your local council",
    source: "GOV.UK",
    category: "Local support",
    description:
      "Find your council to ask about family services, local groups and support available in your area.",
    href: "https://www.gov.uk/find-local-council",
  },
  {
    title: "Home-Start UK",
    source: "Home-Start",
    category: "Local support",
    description:
      "Volunteer home visiting and group support for families with young children who are going through a difficult time.",
    href: "https://www.home-start.org.uk/",
  },
];

export const resourceToolkits = [
  {
    title: "New baby checklist",
    summary: "A short, plain-English list of what to sort before and after birth, with links to official guidance.",
  },
  {
    title: "Talking to your health visitor",
    summary: "Questions you can take to an appointment, and what to do if you are worried about a development check.",
  },
  {
    title: "Starting a family group",
    summary: "A practical guide for parents who want to set up a small, inclusive group in their own community.",
  },
] as const;
