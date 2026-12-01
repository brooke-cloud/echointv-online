export const COMMUNITY_CATEGORIES = [
  "CODING_ALGORITHMS", "SYSTEM_DESIGN", "INTERVIEW_EXPERIENCES",
  "BEHAVIORAL_INTERVIEWS", "CAREER_RECRUITING", "GENERAL_DISCUSSION",
] as const;

export type CommunityCategoryId = (typeof COMMUNITY_CATEGORIES)[number];

export const COMMUNITY_CATEGORY_LABELS: Record<CommunityCategoryId, { en: string; zh: string }> = {
  CODING_ALGORITHMS: { en: "Coding & Algorithms", zh: "算法与编程题" },
  SYSTEM_DESIGN: { en: "System Design", zh: "系统设计" },
  INTERVIEW_EXPERIENCES: { en: "Interview Experiences", zh: "面试经验" },
  BEHAVIORAL_INTERVIEWS: { en: "Behavioral Interviews", zh: "行为面试" },
  CAREER_RECRUITING: { en: "Career & Recruiting", zh: "求职与招聘" },
  GENERAL_DISCUSSION: { en: "General Discussion", zh: "综合讨论" },
};

export function isCommunityCategory(value: unknown): value is CommunityCategoryId {
  return typeof value === "string" && COMMUNITY_CATEGORIES.some(category => category === value);
}
