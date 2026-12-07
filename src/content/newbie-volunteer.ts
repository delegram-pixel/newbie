import type { IconName } from "./newbie-icons";

export type VolunteerRole = {
  title: string;
  icon: IconName;
  summary: string;
  commitment: string;
  tasks: readonly string[];
  suitedTo: string;
};

export const volunteerRoles: readonly VolunteerRole[] = [
  {
    title: "Community event helper",
    icon: "users",
    summary: "Help families feel welcome and keep community events running smoothly.",
    commitment: "A few hours per event",
    tasks: [
      "Set up rooms, signage and activity tables",
      "Welcome families and answer practical questions",
      "Help pack down and record attendance",
    ],
    suitedTo: "Friendly, calm people who enjoy meeting others.",
  },
  {
    title: "Workshop support",
    icon: "calendar",
    summary: "Support sessions on feeding, sleep, play and the early years.",
    commitment: "2–4 hours per workshop",
    tasks: [
      "Prepare materials and handouts",
      "Support the facilitator and group activities",
      "Collect short feedback at the end",
    ],
    suitedTo: "People who like structure and helping a session run to time.",
  },
  {
    title: "Communications and content",
    icon: "megaphone",
    summary: "Make information easier to find, read and share.",
    commitment: "Flexible, 2–4 hours a month",
    tasks: [
      "Write or edit short updates and captions",
      "Help keep resource lists accurate",
      "Suggest accessible formats for families",
    ],
    suitedTo: "Clear writers, designers and social media volunteers.",
  },
  {
    title: "Research and feedback",
    icon: "search",
    summary: "Help us hear what families actually need.",
    commitment: "Project-based, 4–8 hours",
    tasks: [
      "Test survey and feedback questions",
      "Help run short listening conversations",
      "Summarise themes without identifying anyone",
    ],
    suitedTo: "Curious people who are comfortable listening and taking notes.",
  },
  {
    title: "Podcast production support",
    icon: "mic",
    summary: "Support the conversations behind The Newbie Parenting Podcast.",
    commitment: "2–3 hours per episode",
    tasks: [
      "Prepare guest notes and running orders",
      "Help with clip selection and show notes",
      "Check episode descriptions and links",
    ],
    suitedTo: "Audio, editorial or admin volunteers who like detail.",
  },
  {
    title: "Governance and administration",
    icon: "clipboard",
    summary: "Keep the CIC's records, meetings and volunteers organised.",
    commitment: "A few hours a month",
    tasks: [
      "Help prepare board papers and minutes",
      "Keep volunteer records and induction notes tidy",
      "Support annual reporting",
    ],
    suitedTo: "Organised people with admin, HR or governance experience.",
  },
];

export const volunteerSteps = [
  {
    title: "Tell us what interests you",
    body: "Send the short form with the roles and time you can offer. There is no commitment at this stage.",
  },
  {
    title: "Have a conversation",
    body: "We talk through the tasks, time, access needs and anything you want to know before deciding.",
  },
  {
    title: "Induction and checks",
    body: "You get a briefing on safeguarding, boundaries and expenses. Roles that involve children may need a reference or DBS check.",
  },
  {
    title: "Start with support",
    body: "You are paired with an experienced volunteer or staff lead, and we check in after your first few sessions.",
  },
] as const;

export const volunteerAsks = [
  "Turn up when you say you will, or let us know early if plans change",
  "Follow the safeguarding and confidentiality briefing",
  "Keep families' personal information private",
  "Ask when something is unclear rather than guessing",
] as const;

export const volunteerGives = [
  "A named contact and a clear briefing before you start",
  "Out-of-pocket expenses agreed in advance",
  "Flexibility around work, caring and health commitments",
  "A reference after a agreed period of volunteering",
  "Training relevant to the role where it is available",
] as const;

export const volunteerNotes = [
  {
    title: "DBS checks",
    body: "Roles that involve unsupervised contact with children need an enhanced DBS check. We will explain the process and cover the cost.",
  },
  {
    title: "Time commitment",
    body: "Most roles ask for a few hours a month. Event roles are one-off. We would rather you offer a small amount you can sustain than overcommit.",
  },
  {
    title: "Access and adjustments",
    body: "Tell us what would make volunteering work for you, including travel, sensory needs, caring responsibilities or a disability. Adjustments are discussed privately.",
  },
] as const;
