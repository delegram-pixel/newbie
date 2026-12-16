import type { IconName } from "./newbie-icons";

export type VolunteerRole = {
  title: string;
  icon: IconName;
  summary: string;
  commitment: string;
  tasks: readonly string[];
  suitedTo: string;
};

const flexibleCommitment = "Flexible, depending on the role and project requirements.";

export const volunteerRoles: readonly VolunteerRole[] = [
  {
    title: "Guest Coordination",
    icon: "mic",
    summary: "Welcome podcast guests and event speakers and help them feel prepared.",
    commitment: flexibleCommitment,
    tasks: [
      "Confirm availability and practical arrangements with guests",
      "Share briefing notes and joining details",
      "Help guests feel prepared and supported",
    ],
    suitedTo: "Organised people who communicate clearly and enjoy welcoming others.",
  },
  {
    title: "Event Operations",
    icon: "calendar",
    summary: "Help plan and deliver community events, workshops and project activities.",
    commitment: flexibleCommitment,
    tasks: [
      "Support venue setup, logistics and supplies",
      "Coordinate schedules and participant check-in",
      "Help sessions run smoothly on the day",
    ],
    suitedTo: "Practical people who enjoy making an event run well.",
  },
  {
    title: "Volunteer Coordination",
    icon: "users",
    summary: "Support the recruitment, onboarding and scheduling of volunteers.",
    commitment: flexibleCommitment,
    tasks: [
      "Respond to volunteer enquiries and questions",
      "Help with induction and scheduling",
      "Keep volunteer records and updates organised",
    ],
    suitedTo: "Friendly, organised people who like helping others get involved.",
  },
  {
    title: "Communications and Social Media",
    icon: "megaphone",
    summary: "Make information easier to find, read and share across our channels.",
    commitment: flexibleCommitment,
    tasks: [
      "Write or edit short updates and captions",
      "Help keep resource lists accurate",
      "Share accessible formats for families",
    ],
    suitedTo: "Clear writers, designers and social media volunteers.",
  },
  {
    title: "Photography and Video Production",
    icon: "spark",
    summary: "Capture photographs and film that tell the story of our work accurately.",
    commitment: flexibleCommitment,
    tasks: [
      "Capture photographs or video at events and activities",
      "Help with editing and organising media",
      "Check consent and privacy before sharing",
    ],
    suitedTo: "Photographers, videographers and editors who work thoughtfully with families.",
  },
  {
    title: "Community Outreach",
    icon: "handshake",
    summary: "Build relationships with community groups, services and families.",
    commitment: flexibleCommitment,
    tasks: [
      "Share opportunities with local groups and networks",
      "Represent The Newbie Parent CIC at community meetings",
      "Feed back what families and partners need",
    ],
    suitedTo: "Approachable people who are connected to their local community.",
  },
  {
    title: "Administration",
    icon: "clipboard",
    summary: "Keep records, correspondence and meeting notes organised.",
    commitment: flexibleCommitment,
    tasks: [
      "Help keep records and documents tidy",
      "Support meeting notes and follow-up actions",
      "Assist with correspondence and scheduling",
    ],
    suitedTo: "Organised people with admin or governance experience.",
  },
  {
    title: "Research and Impact Support",
    icon: "search",
    summary: "Help us hear what families need and report what changes.",
    commitment: flexibleCommitment,
    tasks: [
      "Test survey and feedback questions",
      "Help run short listening conversations",
      "Summarise themes without identifying anyone",
    ],
    suitedTo: "Curious people who are comfortable listening and taking notes.",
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
    body: "Commitment is flexible and depends on the role and project requirements. Tell us how much time you can offer.",
  },
  {
    title: "Access and adjustments",
    body: "Tell us what would make volunteering work for you, including travel, sensory needs, caring responsibilities or a disability. Adjustments are discussed privately.",
  },
] as const;
