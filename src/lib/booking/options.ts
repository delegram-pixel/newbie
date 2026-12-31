export const participantTypes = [
  "Parent",
  "Grandparent",
  "Foster Parent",
  "Adoptive Parent",
  "Family Professional",
  "Community Member",
  "Other",
] as const;

export type ParticipantType = (typeof participantTypes)[number];

export const discussionTopicGroups = [
  {
    label: "Parenting & Family",
    topics: [
      "New Parenthood",
      "Parenting Challenges",
      "Raising Toddlers",
      "Parenting Teenagers",
      "Work-Life Balance",
      "Single Parenting",
      "Blended Families",
      "Special Needs Parenting",
      "Family Relationships",
      "Faith & Family Life",
    ],
  },
  {
    label: "Additional topics",
    topics: [
      "Education & Learning",
      "Mental Health & Wellbeing",
      "Community Building",
      "Personal Development",
      "Leadership & Life Lessons",
    ],
  },
] as const;

export const otherTopicOption = "Other";

export const discussionTopics: readonly string[] = discussionTopicGroups.flatMap(group => [...group.topics]);

export function isParticipantType(value: unknown): value is ParticipantType {
  return typeof value === "string" && (participantTypes as readonly string[]).includes(value);
}
