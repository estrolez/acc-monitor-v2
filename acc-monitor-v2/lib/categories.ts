export type CategoryId = "instagram" | "tiktok" | "email";

export interface CategoryRule {
  id: CategoryId;
  label: string;
  keywords: string[];
  attributes: string[];
  baseRisk: "low" | "medium" | "high";
}

export const CATEGORY_RULES: CategoryRule[] = [
  {
    id: "instagram",
    label: "Instagram",
    keywords: ["instagram", "инстаграм", "inst", "инст"],
    attributes: [
      "2fa",
      "mail",
      "почта",
      "native",
      "родная",
      "aged",
      "отлега",
      "2023",
      "2022",
      "2021",
      "2020",
      "followers",
      "подписчики",
      "usa",
      "eu",
    ],
    baseRisk: "medium",
  },
  {
    id: "tiktok",
    label: "TikTok",
    keywords: ["tiktok", "тикток", "тик-ток", "tt"],
    attributes: [
      "mail",
      "почта",
      "2fa",
      "ads",
      "bc",
      "eu",
      "usa",
      "1000",
      "live",
      "стрим",
      "aged",
      "отлега",
    ],
    baseRisk: "medium",
  },
  {
    id: "email",
    label: "Email",
    keywords: ["gmail", "outlook", "hotmail", "yahoo", "rambler", "gmx", "почта"],
    attributes: [
      "2fa",
      "imap",
      "pop3",
      "smtp",
      "phone",
      "номер",
      "aged",
      "отлега",
      "edu",
      "usa",
      "eu",
    ],
    baseRisk: "low",
  },
];
