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
          { label: "Explore our projects", href: "/projects/" },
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
        links: [{ label: "Explore volunteering", href: "/volunteer/" }, { label: "Guinness World Records volunteering", href: "/guinness-world-records/#volunteer" }],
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
