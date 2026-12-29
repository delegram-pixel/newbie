import { recordAttemptHref, recordAttemptTitle } from "./newbie-record-attempt";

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

export const newbiePages: Readonly<Record<string, EditorialPageData>> = {
  about: {
    title: "Helping parents learn from parents, one conversation at a time.",
    description:
      "The Newbie Parent is a UK-based organisation supporting parents, caregivers and families through education, shared experiences, community engagement and practical parenting resources.",
    section: "About us",
    sections: [
      {
        title: "Who we are",
        paragraphs: [
          "The Newbie Parent is a UK-based organisation founded to support parents, caregivers and families through education, shared experiences, community engagement and practical parenting resources.",
          "Through The Newbie Parent Podcast, community initiatives, educational resources and partnerships, we aim to create a welcoming platform where parents and families can access practical knowledge, share experiences and build meaningful connections.",
        ],
        links: [
          { label: "Explore our work", href: "/our-work/" },
          { label: "Listen to the podcast", href: "/podcast/" },
        ],
      },
      {
        title: "Our mission",
        paragraphs: [
          "To empower parents and strengthen families through education, storytelling, shared experiences and community support.",
        ],
      },
      {
        title: "Our vision",
        paragraphs: [
          "To build an inclusive and supportive community where parents and caregivers can access knowledge, encouragement and resources that help them navigate their parenting journeys.",
        ],
      },
      {
        title: "Our motto",
        paragraphs: ["Helping Parents Learn from Parents, One Conversation at a Time."],
        links: [
          { label: "Meet the founders", href: "/founders/" },
          { label: "About the organisation", href: "/the-cic/" },
        ],
      },
    ],
    action: { label: "Get involved", href: "/get-involved/" },
  },

  founders: {
    title: "Meet Paul and Eugenia.",
    description:
      "The certified parenting coaches who founded The Newbie Parent to help parents learn from one another.",
    section: "Our founders",
    image: { src: "/newbie/founders.webp", alt: "Paul and Eugenia, founders of The Newbie Parent" },
    sections: [
      {
        title: "Where it began",
        paragraphs: [
          "Founded by Paul and Eugenia who are certified parenting coaches in the UK. The organisation grew from their shared passion for parenting, family wellbeing and helping parents learn from one another.",
          "What began as The Newbie Parent Podcast has grown into a wider platform for practical parenting knowledge, shared experiences and community connection.",
        ],
        links: [{ label: "Explore the podcast", href: "/podcast/" }],
      },
      {
        title: "How the work grew",
        paragraphs: [
          "Through The Newbie Parent Podcast, community initiatives, educational resources and partnerships, The Newbie Parent aims to create a welcoming platform where parents and families can access practical knowledge, share experiences and build meaningful connections.",
          "The Newbie Parent provides the governance structure for that work, with directors, advisers, volunteers and partners helping to shape and deliver it.",
        ],
        links: [
          { label: "Team and governance", href: "/team-and-governance/" },
          { label: "Learn about the organisation", href: "/the-cic/" },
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
        links: [
          { label: "Explore volunteering", href: "/volunteer/" },
          { label: `Volunteer for the ${recordAttemptTitle}`, href: recordAttemptHref + "#volunteer" },
        ],
      },
      {
        title: "Work with us",
        paragraphs: [
          "If your organisation works with families or wants to help them access support, get in touch to discuss a project, sponsorship, funding or another way to collaborate.",
        ],
        links: [{ label: "Explore partnerships and funding", href: "/partners/" }],
      },
      {
        title: "Donate or fundraise",
        paragraphs: [
          "One-off and monthly gifts pay for materials, venue costs, volunteer expenses and accessible resources. You can also fundraise for us through a sponsored event, a workplace collection or a celebration.",
        ],
        links: [{ label: "Ways to give", href: "/donate/" }],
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
      "The Newbie Parent is committed to protecting personal information and providing a safe, respectful and inclusive environment for everyone participating in our activities.",
    sections: [
      {
        title: "Our safeguarding commitment",
        paragraphs: [
          "The Newbie Parent is committed to protecting personal information and providing a safe, respectful and inclusive environment for everyone participating in our activities.",
          "We are developing appropriate safeguarding, privacy and data protection procedures to support our community programmes and events.",
        ],
      },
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
          "If a concern relates to a Newbie Parent activity, contact us at enquiries@thenewbieparent.com or use our contact page to request a suitable way to speak privately. Keep names, images and other sensitive details out of public comments and initial social messages.",
        ],
        links: [
          { label: "Contact the team", href: "/contact/" },
          { label: "Email enquiries@thenewbieparent.com", href: "mailto:enquiries@thenewbieparent.com" },
        ],
      },
    ],
  },

  privacy: {
    title: "Privacy",
    description:
      "How The Newbie Parent approaches personal information and privacy while our procedures are being developed.",
    sections: [
      {
        title: "Our privacy commitment",
        paragraphs: [
          "The Newbie Parent is committed to protecting personal information and providing a safe, respectful and inclusive environment for everyone participating in our activities.",
          "We are developing appropriate safeguarding, privacy and data protection procedures to support our community programmes and events.",
        ],
      },
      {
        title: "Booking an interview",
        paragraphs: [
          "For the Official World Record Attempt, The Newbie Parent uses your name, email, interview topic and any optional details you provide to organise your interview. We record the terms you accept, when you accept them and any attendance confirmation you give.",
          "We use Neon Postgres to store bookings and Resend to send verification codes and calendar invitations and track whether confirmation emails arrive or bounce. The public schedule shows interview times and availability. If you choose Google Calendar, the link shares your interview time, format and booking reference with Google.",
        ],
      },
      {
        title: "Contacting us through social media",
        paragraphs: [
          "If you choose to contact us through Instagram or TikTok, the platform handles your message and account information under its own privacy policy. Please keep personal information about children and families out of your first message.",
        ],
        links: [{ label: "Read Instagram’s privacy policy", href: "https://privacycenter.instagram.com/policy/" }],
      },
      {
        title: "Listening on YouTube or Spotify",
        paragraphs: [
          "When you choose to watch or listen to the podcast on YouTube or Spotify, Google’s or Spotify’s privacy policy applies to your use of that service.",
        ],
        links: [
          { label: "Read Google’s privacy policy", href: "https://policies.google.com/privacy?hl=en-GB" },
          { label: "Read Spotify’s privacy policy", href: "https://www.spotify.com/legal/privacy-policy/" },
        ],
      },
      {
        title: "Site analytics",
        paragraphs: [
          "If you allow site analytics, we use Vercel Web Analytics to understand which pages people visit. We send the page address without query parameters or link fragments. You can change your choice in our cookie preferences.",
        ],
        links: [{ label: "Manage cookie preferences", href: "/cookie-policy/#customise-cookies" }],
      },
      {
        title: "Privacy questions",
        paragraphs: [
          "If you have a question relating to your information and The Newbie Parent, contact us at enquiries@thenewbieparent.com or use the contact page and ask to discuss it privately.",
        ],
        links: [
          { label: "Contact the team", href: "/contact/" },
          { label: "Email enquiries@thenewbieparent.com", href: "mailto:enquiries@thenewbieparent.com" },
        ],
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
          "The Newbie Parent supports parents, caregivers and families through education, podcast conversations, community activities and practical initiatives. The Newbie Parent provides the governance structure for its programmes, partnerships and initiatives.",
        ],
        links: [
          { label: "About the organisation", href: "/about/" },
          { label: "Explore the podcast", href: "/podcast/" },
        ],
      },
    ],
  },
};
