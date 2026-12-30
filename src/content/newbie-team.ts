export type TeamGroup = "board" | "advisory";

export type TeamMember = {
  name: string;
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
      "The board is accountable for The Newbie Parent. Directors set direction, oversee resources and make sure decisions stay tied to the organisation's community purpose.",
  },
  advisory: {
    title: "Volunteer leadership and advisory team",
    description:
      "Advisers and volunteer leaders bring specialist knowledge, challenge and community perspective to the board. They do not hold director accountability, but their input shapes how programmes are planned and delivered.",
  },
};

export const teamMembers: TeamMember[] = [
  {
    name: "Eugenia Osaigbovo",
    role: "Director of Community, Engagement & Administration",
    group: "board",
    icon: "community",
    photo: {
      src: "/newbie/team/eugenia-osaigbovo.webp",
      alt: "Eugenia Osaigbovo, Director of Community, Engagement & Administration",
    },
    bio:
      "Bringing together a unique blend of maternal healthcare, operational leadership, and a genuine love for people, she leads community, engagement, and administration for The Newbie Parent. At the heart of her work is a core conviction: the family is the basic unit of society—and building a thriving, compassionate world starts with supporting and strengthening our homes.\n\nHer dedication to walking alongside new parents is rooted in her hands-on role with the NHS, where she works alongside midwives to help bring babies into the world and cares for mothers and newborns during those vital early days. From offering practical breastfeeding support to guiding new mums on safe sleep practices, she brings real-world clinical empathy and reassurance to every family she meets.\n\nBehind the scenes, she holds a Diploma in Administrative Support and previously served as Team Lead for the Education for Purpose Initiative. This organizational expertise ensures The Newbie Parent runs seamlessly while creating an inclusive, structured space where parents feel supported.\n\nA natural connector who loves meeting new people and making sure everyone feels seen, her passion for community extends to both people and the planet. She holds a Master’s degree in Conservation from Anglia Ruskin University, actively volunteers with the Salvation Army, and is a published children’s author—having created books focused on environmental kindness for the UK-based NGO, the Be Kind Movement. Whether running a half-marathon for charity or stepping in front of the camera to document everyday life, she loves bringing people together through shared stories.\n\nAt home, she is married to Paul and is a proud mum to two little boys. In her free time, she combines her love of family, food, and being on camera by teaching baking on YouTube alongside her kids.",
    responsibilities: [
      "Lead community, engagement and administration",
      "Oversee organisational administration and systems",
      "Support parents with practical, person-centred guidance",
      "Build inclusive community connections and partnerships",
    ],
    expertise: [
      "Community engagement",
      "Administration",
      "Maternal healthcare",
      "Public speaking and storytelling",
      "Children’s publishing",
      "Conservation",
    ],
  },
  {
    name: "James Oyinlola",
    role: "Director of Operations and Governance",
    group: "board",
    icon: "operations",
    photo: {
      src: "/newbie/team/james-oyinlola.webp",
      alt: "James Oyinlola, Director of Operations and Governance",
    },
    bio:
      "James Oyinlola is a Senior Product Security Analyst with over a decade of professional experience spanning engineering, project management, and product security. He is also the founder of JAYSTIIKS Production, where he expresses his passion for music, media, and creative storytelling.\n\nA devoted husband, father, and Christian, James actively serves in his local church through leadership, music, and multimedia. He is passionate about personal development, empowering others, and turning ideas into meaningful projects that positively impact people and communities.",
    responsibilities: [
      "Lead operations and delivery planning",
      "Oversee governance, security and risk management",
      "Support project management across programmes",
      "Develop partnerships and creative initiatives",
    ],
    expertise: [
      "Product security",
      "Engineering and project management",
      "Operations",
      "Governance and risk",
      "Music, media and storytelling",
      "Personal development",
    ],
  },
  {
    name: "Favour Okagbue",
    role: "Director of Partnerships and Fundraising",
    group: "board",
    icon: "partnerships",
    photo: {
      src: "/newbie/team/favour-okagbue.webp",
      alt: "Favour Okagbue, Director of Partnerships and Fundraising",
    },
    bio:
      "Favour Okagbue is Director of Partnerships and Fundraising at The Newbie Parent. She leads the organisation's relationships with funders, sponsors and partner organisations, identifying funding opportunities and securing the resources needed to support parents and families across Cambridgeshire and beyond.\n\nFavour holds an LLB in Law from London Metropolitan University. After a management traineeship, she began her career at Euromoney in research and copywriting, where she developed strong analytical and written communication skills. She went on to work as a support worker across residential care, supported living and domiciliary care. This gave her practical experience in person-centred support, safeguarding, confidentiality and working with people who have a wide range of needs.\n\nSince 2023, Favour has built two businesses. She owns a travel business specialising in family and luxury holidays, through which she also mentors people setting up travel businesses of their own. She is also a content creator specialising in technology and software, producing paid user-generated content (UGC) campaigns that clearly explain digital products and show consumers their value.\n\nHer expertise covers partnership and business development, research, strategic communication, negotiation, contracts and digital content. She combines commercial awareness with creativity and a practical focus on turning ideas into results.\n\nAs a UK-based mother of Nigerian heritage, Favour brings a personal understanding of early parenthood to the organisation's work. It drives her commitment to stronger support networks, family wellbeing and more inclusive communities for parents.",
    responsibilities: [
      "Lead relationships with funders, sponsors and partner organisations",
      "Identify funding opportunities and secure resources",
      "Develop partnerships and business development",
      "Advise on contracts, negotiation and strategic communication",
    ],
    expertise: [
      "Partnership and business development",
      "Fundraising",
      "Research",
      "Strategic communication",
      "Negotiation and contracts",
      "Digital content",
    ],
  },
];
