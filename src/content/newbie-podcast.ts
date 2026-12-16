import { contactChannels } from "./newbie-site";

export const playlistUrl = contactChannels.youtube;
export const spotifyShowUrl = contactChannels.spotify;

const episodeDetails = [
  { id: "b_eioacV1V8", title: "How to survive the newborn phase", topic: "Early years" },
  { id: "I0-DDoH9gdk", title: "Should kids fight back? What we should actually be teaching our kids", topic: "Growing up" },
  { id: "mUSXMDMz5S0", title: "Embrace the silence: how boredom builds confident, creative kids", topic: "Growing up" },
  { id: "dgjZAqOkdh0", title: "Don’t blame the child", topic: "Growing up" },
  { id: "R1tFk2GLW0s", title: "How to help kids through tantrums", topic: "Early years" },
  { id: "j9xwsmpHswo", title: "When parenting gets hard: how to cope with burnout, stress and overwhelm", topic: "Family wellbeing" },
  { id: "nHgVreN8e6A", title: "Raising creators, not just consumers", topic: "Growing up" },
  { id: "m2YFpiuSu_o", title: "When the system steps in: navigating forced separation from her son", topic: "Family wellbeing" },
  { id: "TJEDZvRTQxA", title: "Family business blueprint: start smart, stay grounded", topic: "Family wellbeing" },
  { id: "u2dCqBCFv44", title: "How to connect with your kids and reduce parenting stress with Craig Parks", topic: "Family wellbeing" },
  { id: "kYtpXqAv4lw", title: "Parenting as a team: marriage, stress and sharing roles", topic: "Family wellbeing" },
  { id: "7WIjOXXqUK4", title: "Talking to tiny humans: communication that actually works", topic: "Early years" },
  { id: "HqWOmzLI2sE", title: "You are not failing, you are learning", topic: "Family wellbeing" },
] as const;

export const episodes = episodeDetails.map((episode) => ({
  ...episode,
  url: `https://www.youtube.com/watch?v=${episode.id}`,
}));
