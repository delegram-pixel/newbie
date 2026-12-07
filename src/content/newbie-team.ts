export type TeamGroup = "board" | "advisory";

export type TeamMember = {
  /** Placeholder name until the appointment is confirmed. Replace before launch. */
  name?: string;
  /** Marks dummy content that must be reviewed before the site goes live. */
  placeholder?: boolean;
  role: string;
  group: TeamGroup;
  bio: string;
  responsibilities: string[];
  expertise: string[];
  /** A headshot in public/newbie/team/. Falls back to a branded role icon. */
  photo?: { src: string; alt: string };
  /** Small role icon used when no photograph is available. */
  icon: "community" | "operations" | "partnerships" | "strategy" | "legal" | "finance" | "research" | "secretary";
};

export const teamGroups: Readonly<Record<TeamGroup, { title: string; description: string }>> = {
  board: {
    title: "Board of directors",
    description:
      "The board is accountable for The Newbie Parent CIC. Directors set direction, oversee resources and make sure decisions stay tied to the CIC's community purpose.",
  },
  advisory: {
    title: "Volunteer leadership and advisory team",
    description:
      "Advisers and volunteer leaders bring specialist knowledge, challenge and community perspective to the board. They do not hold director accountability, but their input shapes how programmes are planned and delivered.",
  },
};

export const teamMembers: TeamMember[] = [
  {
    name: "Amara Okafor",
    placeholder: true,
    role: "Chairperson & Director of Community Engagement and Administration",
    group: "board",
    icon: "community",
    bio:
      "Chairs the board and keeps families and community partners at the centre of decisions. Leads community engagement and makes sure board administration, records and safeguarding oversight stay in order.",
    responsibilities: [
      "Chair board meetings and agree the agenda",
      "Lead community engagement and consultation",
      "Oversee board records and administration",
      "Keep safeguarding and complaints oversight visible",
    ],
    expertise: ["Community engagement", "Governance", "Family participation", "Administration"],
  },
  {
    name: "Daniel Whitfield",
    placeholder: true,
    role: "Director of Operations and Governance",
    group: "board",
    icon: "operations",
    bio:
      "Turns board decisions into clear plans, policies and reporting. Keeps the CIC's operations, compliance and governance calendar on track so programmes can grow without losing accountability.",
    responsibilities: [
      "Lead delivery planning and operations",
      "Maintain policies, risk and the governance calendar",
      "Prepare CIC reporting and statutory filings",
      "Support director and volunteer inductions",
    ],
    expertise: ["Operations", "Governance", "Compliance", "Risk management"],
  },
  {
    name: "Priya Raman",
    placeholder: true,
    role: "Director of Partnerships and Fundraising",
    group: "board",
    icon: "partnerships",
    bio:
      "Builds relationships with funders, sponsors and community partners. Leads grant applications and makes sure every partnership has a clear purpose, budget and reporting plan.",
    responsibilities: [
      "Develop the partnerships and funding pipeline",
      "Lead grant applications and funder reporting",
      "Manage sponsor relationships and recognition",
      "Agree partnership roles and agreements",
    ],
    expertise: ["Fundraising", "Grant writing", "Partnerships", "Funder reporting"],
  },
  {
    name: "Helen Marsh",
    placeholder: true,
    role: "Strategic Adviser",
    group: "advisory",
    icon: "strategy",
    bio:
      "Brings an outside view on strategy, growth and organisational design. Helps the board test plans against what families need and against the CIC's community purpose.",
    responsibilities: [
      "Challenge and shape organisational strategy",
      "Review business and delivery plans",
      "Advise on scaling community programmes",
    ],
    expertise: ["Strategy", "Organisational design", "Social impact"],
  },
  {
    name: "Tomás Ferreira",
    placeholder: true,
    role: "Legal Adviser",
    group: "advisory",
    icon: "legal",
    bio:
      "Advises on the legal questions that come with running a CIC, from governing documents and contracts to safeguarding and data protection policy.",
    responsibilities: [
      "Review governing documents and constitutional questions",
      "Advise on contracts and partnership agreements",
      "Sense-check safeguarding and data policies",
    ],
    expertise: ["CIC and charity law", "Contracts", "Safeguarding policy", "Data protection"],
  },
  {
    name: "Grace Adeyemi",
    placeholder: true,
    role: "Financial Adviser",
    group: "advisory",
    icon: "finance",
    bio:
      "Helps the board keep budgets realistic and reporting transparent, from grant budgets and management accounts to reserves and financial risk.",
    responsibilities: [
      "Review budgets and management accounts",
      "Advise on grant financial reporting",
      "Support reserves and risk planning",
    ],
    expertise: ["Financial planning", "Management accounts", "Grant finance", "Reserves"],
  },
  {
    name: "Jade Chen",
    placeholder: true,
    role: "Research & Impact Coordinator",
    group: "advisory",
    icon: "research",
    bio:
      "Designs simple ways to hear from families and report what changes. Turns feedback and participation data into learning the board, funders and partners can use.",
    responsibilities: [
      "Design feedback and evaluation tools",
      "Coordinate research with families and partners",
      "Report impact, participation and volunteer hours",
      "Share learning across programmes",
    ],
    expertise: ["Evaluation", "Qualitative research", "Impact reporting", "Data"],
  },
  {
    name: "Ruth Bennett",
    placeholder: true,
    role: "Secretary (Volunteer)",
    group: "advisory",
    icon: "secretary",
    bio:
      "Keeps board papers, minutes and actions in order so decisions are clear, recorded and followed through.",
    responsibilities: [
      "Circulate board papers and agendas",
      "Take minutes and track actions",
      "Maintain the governance calendar",
      "Support annual reporting",
    ],
    expertise: ["Board administration", "Minute taking", "Governance records"],
  },
];

export const teamProfilesPlaceholder = teamMembers.some((member) => member.placeholder);
