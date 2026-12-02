export type EditorialLink = {
  label: string;
  href: string;
};

export type EditorialPageData = {
  title: string;
  description: string;
  section?: string;
  image?: { src: string; alt: string };
  sections: {
    title: string;
    paragraphs: string[];
    links?: EditorialLink[];
  }[];
  action?: EditorialLink;
};

const instagram = "https://www.instagram.com/thenewbieparent";
const facebook = "https://www.facebook.com/thenewbieparent";

export const newbiePages: Readonly<Record<string, EditorialPageData>> = {
  about: {
    title: "Every family deserves support.",
    description:
      "The Newbie Parent brings parents, caregivers and communities together to share what they know and find the support they need.",
    section: "About us",
    sections: [
      {
        title: "Our purpose",
        paragraphs: [
          "Parenting can bring joy and connection alongside questions that feel hard to ask. We make it easier for families to find useful information, hear from people with lived experience and take part in conversations about the things that affect them.",
          "We use education, podcast conversations, community events and practical resources to support families in different circumstances and at different stages of life.",
        ],
        links: [
          { label: "Explore our work", href: "/our-work/" },
          { label: "Listen to the podcast", href: "/podcast/" },
        ],
      },
      {
        title: "An organisation built around community",
        paragraphs: [
          "Paul and Eugenia started The Newbie Parent with a focus on honest conversations about parenting. The organisation now brings together directors, advisers, volunteers and community partners around a shared purpose.",
          "The Newbie Parent CIC provides the governance structure for our community programmes, partnerships and initiatives.",
        ],
        links: [
          { label: "Meet the founders", href: "/founders/" },
          { label: "Team and governance", href: "/team-and-governance/" },
          { label: "About the CIC", href: "/the-cic/" },
        ],
      },
    ],
    action: { label: "Get involved", href: "/get-involved/" },
  },

  "the-cic": {
    title: "The Newbie Parent CIC",
    description:
      "The Community Interest Company provides the governance structure for our programmes, partnerships and initiatives.",
    section: "About us",
    sections: [
      {
        title: "Our community purpose",
        paragraphs: [
          "The CIC exists to support work that benefits parents, caregivers and families. That includes community education, family wellbeing, research and awareness initiatives, and collaboration with people and organisations working towards similar goals.",
        ],
        links: [{ label: "Explore our work", href: "/our-work/" }],
      },
      {
        title: "How the CIC is governed",
        paragraphs: [
          "The board of directors has oversight of the CIC. Advisers contribute specialist perspectives, while volunteers and partners help shape and deliver work with communities.",
          "When discussing a new project, we want to understand who it will serve, what they need and how we will assess its benefit to families.",
        ],
        links: [
          { label: "Team and governance", href: "/team-and-governance/" },
          { label: "How we approach impact", href: "/impact/" },
        ],
      },
      {
        title: "Work with the CIC",
        paragraphs: [
          "We welcome conversations with funders, community groups and organisations interested in developing practical support with families. Tell us who you work with and what you would like to achieve together.",
        ],
        links: [{ label: "Partnerships and funding", href: "/partners/" }],
      },
    ],
    action: { label: "Start a conversation", href: "/contact/" },
  },

  "team-and-governance": {
    title: "Team and governance",
    description:
      "Directors, advisers, volunteers and community partners contribute to the work of The Newbie Parent.",
    section: "About us",
    sections: [
      {
        title: "Board of directors",
        paragraphs: [
          "The board oversees The Newbie Parent CIC and its responsibility to serve a community purpose. Governance includes setting direction, overseeing the use of resources and considering how decisions affect families and communities.",
        ],
        links: [{ label: "About The Newbie Parent CIC", href: "/the-cic/" }],
      },
      {
        title: "Advisers",
        paragraphs: [
          "Advisers bring specialist knowledge and community perspectives to the questions programmes need to address. Their input can help make activities more accessible, relevant and responsive to what families tell us.",
        ],
      },
      {
        title: "Volunteers and community partners",
        paragraphs: [
          "Volunteers contribute skills and time. Community partners bring local knowledge, trusted relationships and a wider range of ways for families to take part. These contributions help connect our work to the people it serves.",
        ],
        links: [
          { label: "Explore volunteering", href: "/volunteer/" },
          { label: "Explore partnerships", href: "/partners/" },
        ],
      },
      {
        title: "Founders",
        paragraphs: [
          "Paul and Eugenia founded The Newbie Parent and launched the podcast to give families space for honest conversations about parenting.",
        ],
        links: [{ label: "Read the founders’ story", href: "/founders/" }],
      },
    ],
    action: { label: "Contact the team", href: "/contact/" },
  },

  founders: {
    title: "Meet Paul and Eugenia.",
    description:
      "The founders of The Newbie Parent started with a simple idea. Make good parenting conversations easier to find.",
    section: "Our founders",
    image: { src: "/newbie/founders.webp", alt: "Paul and Eugenia with their children" },
    sections: [
      {
        title: "Where it began",
        paragraphs: [
          "Paul and Eugenia are certified parenting coaches. They founded The Newbie Parenting Podcast to make practical support feel as approachable as a conversation with someone who understands.",
          "The podcast creates space for the questions that come with caring for a family, with room for different experiences and perspectives.",
        ],
        links: [{ label: "Explore the podcast", href: "/podcast/" }],
      },
      {
        title: "How the work grew",
        paragraphs: [
          "The conversations that began on the podcast inform a broader purpose today. The Newbie Parent supports families through shared learning, community engagement and practical initiatives, with the CIC providing the governance structure for that work.",
        ],
        links: [
          { label: "Team and governance", href: "/team-and-governance/" },
          { label: "Learn about the CIC", href: "/the-cic/" },
        ],
      },
    ],
  },

  "our-work": {
    title: "Support in more ways than one.",
    description:
      "We help families find information they can use, people they can learn from and opportunities to connect.",
    section: "Our work",
    image: { src: "/newbie/community.webp", alt: "Adults sitting in a circle with their babies" },
    sections: [
      {
        title: "Shared learning",
        paragraphs: [
          "Through podcast interviews, educational resources and workshops, we make room for practical questions and different experiences of parenting and caregiving.",
        ],
        links: [
          { label: "Explore the podcast", href: "/podcast/" },
          { label: "Browse family resources", href: "/resources/" },
        ],
      },
      {
        title: "Community and wellbeing",
        paragraphs: [
          "Community events and wellbeing initiatives create opportunities to meet other families, share experiences and learn what support is available. We welcome collaboration that helps more people take part.",
        ],
        links: [{ label: "See events and workshops", href: "/events/" }],
      },
      {
        title: "Research and awareness",
        paragraphs: [
          "Listening to families can show where information, access or support is missing. Research and awareness work helps us ask better questions and bring attention to priorities families identify.",
        ],
        links: [{ label: "How we approach community impact", href: "/impact/" }],
      },
    ],
    action: { label: "Work with us", href: "/partners/" },
  },

  impact: {
    title: "What changes for families?",
    description:
      "We look at who our work reaches, what families find useful and what they say still needs to change.",
    section: "Community impact",
    sections: [
      {
        title: "Who takes part",
        paragraphs: [
          "Attendance, participation and volunteer hours can show whether an initiative is reaching people. They also help us ask who is missing and what might make it easier for them to join in.",
        ],
      },
      {
        title: "What families take away",
        paragraphs: [
          "Feedback helps us understand whether a resource was useful, a workshop helped someone feel better equipped or an event created a connection they wanted to keep. What people share can guide the next round of work.",
        ],
      },
      {
        title: "What partners can help us learn",
        paragraphs: [
          "Community partners bring insight from the families they work with. In a joint project we can agree what information to capture, how to ask for feedback and how to report what we learn.",
        ],
        links: [{ label: "Explore partnership opportunities", href: "/partners/" }],
      },
    ],
    action: { label: "Talk to us about impact", href: "/contact/" },
  },

  resources: {
    title: "Good information, close at hand.",
    description:
      "Find trusted starting points for questions that come up as you prepare for a baby, settle into a new routine or look for local support.",
    section: "Family resources",
    image: { src: "/newbie/family.webp", alt: "A parent and child sitting together" },
    sections: [
      {
        title: "Pregnancy and the early years",
        paragraphs: [
          "NHS Start for Life covers pregnancy, feeding, caring for a baby and the early years. You can use it to get familiar with a topic and prepare questions for your midwife, health visitor or other care professional.",
        ],
        links: [{ label: "Explore NHS Start for Life", href: "https://www.nhs.uk/start-for-life/" }],
      },
      {
        title: "Find support near you",
        paragraphs: [
          "Your local council can help you find out about family services in your area. Ask what is available for your family, how to take part and whether they can help with access needs.",
        ],
        links: [{ label: "Find your local council", href: "https://www.gov.uk/find-local-council" }],
      },
      {
        title: "Listen on your own time",
        paragraphs: [
          "Our podcast is a place to hear different perspectives on parenting and family life. Browse the playlist and choose the conversation that feels most useful to you today.",
        ],
        links: [{ label: "Explore the podcast", href: "/podcast/" }],
      },
    ],
  },

  events: {
    title: "Make time to come together.",
    description:
      "Our community events and workshops bring parents and caregivers together to share experiences and learn something useful.",
    section: "Events and workshops",
    sections: [
      {
        title: "Find out what’s coming up",
        paragraphs: [
          "Follow The Newbie Parent for event announcements and booking information. If you have a question about joining, including accessibility or who can come with you, get in touch before making plans.",
        ],
        links: [
          { label: "Follow us on Instagram", href: instagram },
          { label: "Follow us on Facebook", href: facebook },
        ],
      },
      {
        title: "Propose a workshop or event",
        paragraphs: [
          "If you run a family group, community space or local service, tell us about the families you support and a topic you would like to explore together.",
        ],
        links: [{ label: "Work with us on an event", href: "/partners/" }],
      },
    ],
    action: { label: "Ask about an event", href: "/contact/" },
  },

  "get-involved": {
    title: "Make more support possible.",
    description:
      "Give your time, bring an idea or help fund practical support for parents, caregivers and families.",
    section: "Get involved",
    sections: [
      {
        title: "Volunteer your time",
        paragraphs: [
          "There are different ways to help. You might bring experience in community events, communications or research, or be looking for your first opportunity to volunteer.",
        ],
        links: [{ label: "Explore volunteering", href: "/volunteer/" }],
      },
      {
        title: "Work with us",
        paragraphs: [
          "If your organisation works with families or wants to help them access support, get in touch to discuss a project, sponsorship, funding or another way to collaborate.",
        ],
        links: [{ label: "Explore partnerships and funding", href: "/partners/" }],
      },
      {
        title: "Bring a perspective to the podcast",
        paragraphs: [
          "Pitch a topic or tell us about personal or professional experience you think families would find useful. Say a little about the conversation you would like to have.",
        ],
        links: [{ label: "Contact the team", href: "/contact/" }],
      },
    ],
    action: { label: "Start a conversation", href: "/contact/" },
  },

  volunteer: {
    title: "Give your time to families.",
    description:
      "Help organise a community event, make information easier to use or put your professional skills to work on a project.",
    section: "Volunteer centre",
    sections: [
      {
        title: "Where you could help",
        paragraphs: [
          "Event support could include preparing materials or helping people find their way around. Communications work could include making information easier to read or helping share event updates. Project support could include research or organising feedback.",
          "Tell us what you are interested in and what time you can offer. That helps us see where there may be a fit.",
        ],
      },
      {
        title: "What to talk through",
        paragraphs: [
          "Ask about the tasks, time commitment, accessibility and any induction or checks relevant to a role. If you need flexibility around work, care or other commitments, we can discuss that when you get in touch.",
        ],
        links: [{ label: "Read our safeguarding information", href: "/safeguarding/" }],
      },
    ],
    action: { label: "Enquire about volunteering", href: "/contact/" },
  },

  partners: {
    title: "Work with us for families.",
    description:
      "We welcome conversations with organisations that want to help families access practical, inclusive support.",
    section: "Partners and funders",
    sections: [
      {
        title: "Create a project together",
        paragraphs: [
          "Community organisations, educators and family services can bring local knowledge, expertise or space for a workshop. Start with the families you work with and what would make participation easier for them.",
        ],
        links: [{ label: "Explore our community work", href: "/our-work/" }],
      },
      {
        title: "Fund or sponsor the work",
        paragraphs: [
          "Grants, sponsorship and in-kind support can help with things like accessible learning materials, community events and the costs of delivering a family wellbeing project.",
          "If you have a budget, a funding deadline or a particular area of interest, share it with us so we can discuss what the contribution could make possible.",
        ],
      },
      {
        title: "Agree how to track progress",
        paragraphs: [
          "The CIC provides a governance structure for partnerships. A project conversation can cover responsibilities, the resources needed and what we want to learn from participation and feedback.",
        ],
        links: [
          { label: "Learn about the CIC", href: "/the-cic/" },
          { label: "Explore our approach to impact", href: "/impact/" },
        ],
      },
    ],
    action: { label: "Discuss a partnership", href: "/contact/" },
  },

  contact: {
    title: "Let’s talk.",
    description:
      "Get in touch about volunteering, partnerships, funding, podcast guests, press or community events.",
    section: "Contact",
    sections: [
      {
        title: "Send us a message",
        paragraphs: [
          "Use an official social channel to introduce yourself and tell us what you would like to discuss. Share the essentials in your first message and keep personal information about children or families private.",
        ],
        links: [
          { label: "Contact us on Instagram", href: instagram },
          { label: "Contact us on Facebook", href: facebook },
        ],
      },
      {
        title: "What to include",
        paragraphs: [
          "For partnerships or funding, let us know your organisation, the families you work with and the kind of support you have in mind. For a podcast or press enquiry, tell us your topic and any deadline.",
        ],
        links: [
          { label: "More about partnerships", href: "/partners/" },
          { label: "Media enquiries", href: "/media/" },
        ],
      },
    ],
  },

  safeguarding: {
    title: "Safeguarding",
    description:
      "Everyone should be able to take part in community activities with dignity and feel able to raise a concern.",
    sections: [
      {
        title: "If someone is in immediate danger",
        paragraphs: [
          "Call 999 in the UK. If you are worried that a child is at risk, GOV.UK explains how to report your concern to your local council. You can report a concern even if you are unsure about what has happened.",
        ],
        links: [{ label: "Report a concern about a child", href: "https://www.gov.uk/report-child-abuse" }],
      },
      {
        title: "Concerns about an activity",
        paragraphs: [
          "If a concern relates to a Newbie Parent activity, ask the event organiser or use our contact page to request a suitable way to speak privately. Keep names, images and other sensitive details out of public comments and initial social messages.",
        ],
        links: [{ label: "Contact the team", href: "/contact/" }],
      },
    ],
  },

  privacy: {
    title: "Privacy",
    description:
      "Find out what to consider when visiting our site, opening an external link or getting in touch.",
    sections: [
      {
        title: "Contacting us through social media",
        paragraphs: [
          "If you choose to contact us through Instagram or Facebook, the platform handles your message and account information under its own privacy policy. Please keep personal information about children and families out of your first message.",
        ],
        links: [{ label: "Read Meta’s privacy policy", href: "https://www.facebook.com/privacy/policy/" }],
      },
      {
        title: "Listening on YouTube",
        paragraphs: [
          "When you choose to watch the podcast on YouTube, Google’s privacy policy applies to your use of that service.",
        ],
        links: [{ label: "Read Google’s privacy policy", href: "https://policies.google.com/privacy?hl=en-GB" }],
      },
      {
        title: "Privacy questions",
        paragraphs: [
          "If you have a question relating to your information and The Newbie Parent, contact us and ask to discuss it privately.",
        ],
        links: [{ label: "Contact the team", href: "/contact/" }],
      },
    ],
  },

  media: {
    title: "Media and press",
    description:
      "Get in touch about interviews, coverage and conversations about parenting, family wellbeing and community support.",
    sections: [
      {
        title: "Make a press enquiry",
        paragraphs: [
          "Send us your outlet, the topic you are covering and your deadline. Mention any interview format, photography or other material you need.",
        ],
        links: [{ label: "Contact the team", href: "/contact/" }],
      },
      {
        title: "About The Newbie Parent",
        paragraphs: [
          "The Newbie Parent supports parents, caregivers and families through education, podcast conversations, community activities and practical initiatives. The Newbie Parent CIC provides the governance structure for its programmes, partnerships and initiatives.",
        ],
        links: [
          { label: "About the organisation", href: "/about/" },
          { label: "Explore the podcast", href: "/podcast/" },
        ],
      },
    ],
  },
};
