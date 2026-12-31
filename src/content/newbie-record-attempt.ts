export type ProjectPhase = {
  title: string;
  description: string;
  state: "current" | "next" | "later";
};

export type ProjectUpdate = {
  date: string;
  title: string;
  body: string;
};

export type VolunteerRole = {
  title: string;
  description: string;
  icon: "steward" | "welcome" | "family" | "media" | "access" | "logistics";
};

export type SponsorTier = {
  name: string;
  summary: string;
  support: string[];
  recognition: string;
};

export type Faq = { question: string; answer: string };

const slug = "200-parenting-voices";
export const recordAttemptHref = `/${slug}/`;
export const recordAttemptTitle = "200 Parenting Voices";
export const recordAttemptInvitePath = `${recordAttemptHref}book/?invite=qr`;
export const recordAttemptInviteUrl = `https://www.thenewbieparent.com${recordAttemptInvitePath}`;

/**
 * Project facts live here so the page can be updated without touching layout.
 * The record category, date and venue are deliberately null until confirmed.
 */
export const recordAttemptProject = {
  slug,
  title: recordAttemptTitle,
  label: "Community project",
  status: "In development",
  summary:
    "A proposed event designed to bring families, volunteers and partners together — and to show what community support can achieve when it is properly organised.",
  recordCategory: null as string | null,
  attemptDate: null as string | null,
  venue: null as string | null,
  phases: [
    {
      title: "Planning and consultation",
      description:
        "Agree the purpose of 200 Parenting Voices, speak to families and partners, and test whether the idea can be delivered safely and accessibly.",
      state: "current",
    },
    {
      title: "Record registration",
      description:
        "Submit the proposed event for record registration, confirm the category and rules, and publish what participants will need to do.",
      state: "next",
    },
    {
      title: "Recruitment and rehearsal",
      description:
        "Open volunteer and participant sign-up, confirm the venue, train stewards and rehearse 200 Parenting Voices with accessibility in mind.",
      state: "later",
    },
    {
      title: "Event and verification",
      description:
        "Deliver 200 Parenting Voices with independent witnesses and evidence collection, then publish the verified outcome and project report.",
      state: "later",
    },
  ] satisfies ProjectPhase[],
  updates: [] as ProjectUpdate[],
  volunteerRoles: [
    {
      title: "Event stewards",
      description: "Guide participants, manage zones and keep 200 Parenting Voices running to the record rules.",
      icon: "steward",
    },
    {
      title: "Registration and welcome",
      description: "Check people in, confirm participation and make the first ten minutes feel easy.",
      icon: "welcome",
    },
    {
      title: "Family activity helpers",
      description: "Support children and caregivers during 200 Parenting Voices and the activities around it.",
      icon: "family",
    },
    {
      title: "Media and content",
      description: "Capture photographs, film and interviews that tell the story accurately.",
      icon: "media",
    },
    {
      title: "Accessibility support",
      description: "Help remove barriers so disabled parents, caregivers and children can take part.",
      icon: "access",
    },
    {
      title: "Logistics and setup",
      description: "Move equipment, set up the site and help everything pack down at the end.",
      icon: "logistics",
    },
  ] satisfies VolunteerRole[],
  sponsorTiers: [
    {
      name: "Community supporter",
      summary: "Help cover the practical costs that make participation possible.",
      support: ["Volunteer expenses", "Accessible materials", "Family activity supplies"],
      recognition: "Named on the project supporters list",
    },
    {
      name: "Project partner",
      summary: "Provide a venue, equipment or a service 200 Parenting Voices depends on.",
      support: ["Venue or facilities", "Equipment and logistics", "Catering or transport"],
      recognition: "Partner credit on the project page and at 200 Parenting Voices",
    },
    {
      name: "Headline partner",
      summary: "Back 200 Parenting Voices as its principal sponsor and help shape the public story.",
      support: ["Core delivery costs", "Media and production", "Community engagement work"],
      recognition: "Headline billing across project communications",
    },
  ] satisfies SponsorTier[],
  faqs: [
    {
      question: "What is 200 Parenting Voices?",
      answer:
        "200 Parenting Voices is an event built around 200 interviews in 24 hours. The record category is still being finalised. Once it is confirmed, we will publish the category, the rules, who can take part and what participants will need to do on the day.",
    },
    {
      question: "Has 200 Parenting Voices been registered?",
      answer:
        "The event is in the planning stage. We will publish an update here when registration is confirmed.",
    },
    {
      question: "Who can take part?",
      answer:
        "When interview registration opens, anyone can reserve a time by verifying their email and accepting the participation, recording and privacy consents. Volunteer roles have a separate interest form.",
    },
    {
      question: "When and where will it happen?",
      answer:
        "The date and venue are not confirmed. Register your interest and we will contact you as soon as the details are agreed, before any public announcement.",
    },
    {
      question: "Do I need experience to volunteer?",
      answer:
        "No. Every role has a briefing on the day. Some roles, such as stewarding or supporting children, may need a short induction or a background check — we will explain that before you commit.",
    },
    {
      question: "How will safeguarding work?",
      answer:
        "200 Parenting Voices will have a named safeguarding lead, clear ratios for activities involving children, a risk assessment and a simple way to raise a concern. Read our safeguarding information for how concerns are handled.",
    },
    {
      question: "Can my organisation sponsor or partner on 200 Parenting Voices?",
      answer:
        "Yes. We are looking for community supporters, project partners and a headline partner. Tell us what you can offer and we will send the sponsorship pack with costs and recognition options.",
    },
    {
      question: "How do media enquiries work?",
      answer:
        "Contact the team with your outlet, the angle you are covering and your deadline. We can arrange interviews, photography and access to the project leads around 200 Parenting Voices.",
    },
  ] satisfies Faq[],
  media: {
    title: "Media information",
    description:
      "For interviews, photography or filming around 200 Parenting Voices, contact the team with your outlet and deadline. A media pack will be published once the record category is confirmed.",
  },
};
