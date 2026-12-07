import type { IconName } from "./newbie-icons";

export type EventType = {
  title: string;
  icon: IconName;
  summary: string;
  whoFor: string;
  cost: string;
};

export const eventTypes: readonly EventType[] = [
  {
    title: "Community meet-ups",
    icon: "users",
    summary: "Informal sessions where parents and caregivers can meet, talk and find out what is available locally.",
    whoFor: "Parents and caregivers of young children",
    cost: "Free",
  },
  {
    title: "Workshops",
    icon: "calendar",
    summary: "Practical sessions on feeding, sleep, play, wellbeing or returning to work, led by people who know the topic.",
    whoFor: "Parents, caregivers and sometimes wider family",
    cost: "Free or low cost",
  },
  {
    title: "Family fun days",
    icon: "spark",
    summary: "Larger events with activities for children alongside information and support for adults.",
    whoFor: "Whole families, including siblings and grandparents",
    cost: "Free",
  },
];

export type EventListing = {
  title: string;
  date: string;
  venue: string;
  summary: string;
  bookingUrl?: string;
};

/**
 * Public listings appear here once details are confirmed. Dates must not be
 * invented: an empty list shows the "no confirmed dates" state instead.
 */
export const upcomingEvents: readonly EventListing[] = [];

export const eventExpectations = [
  {
    title: "Children are welcome",
    body: "Unless a session is advertised as adults-only, children can come with you. Tell us if you need space for a pram or a quiet corner.",
  },
  {
    title: "Access and adjustments",
    body: "Venues are checked for step-free access where possible. Ask about parking, toilets, sensory needs or anything else that would help.",
  },
  {
    title: "Cost and cancellation",
    body: "Most events are free. If there is a cost it is stated in the listing. If plans change we update the listing and contact anyone booked.",
  },
  {
    title: "Photography and privacy",
    body: "We only photograph or film with consent. You can say no to being photographed and still take part.",
  },
] as const;

export const eventSteps = [
  "Tell us about your idea and the families you work with",
  "Agree the purpose, audience, venue and any costs",
  "Check access, safeguarding and consent together",
  "Publish the details and run the event",
  "Share what worked and what should change next time",
] as const;
