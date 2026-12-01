import { CATEGORY_RULES, type CategoryId } from "./categories";

export interface RawListing {
  marketplace: string;
  title: string;
  priceUsd: number;
  stock: number;
  minQty?: number;
  url: string;
}

export interface NormalizedListing extends RawListing {
  category: CategoryId;
  fingerprint: string;
  matchedAttrs: string[];
  riskScore: "LOW" | "MED" | "HIGH";
}

export function classifyListing(item: RawListing): NormalizedListing | null {
  const lower = item.title.toLowerCase();

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      const matchedAttrs = rule.attributes
        .filter((attr) => lower.includes(attr))
        .sort();
      const fingerprint = `${rule.id}::${matchedAttrs.join("+") || "base"}`;

      // Оценка риска возврата/бана по признакам безопасности
      const hasSecurity =
        matchedAttrs.includes("2fa") ||
        matchedAttrs.includes("mail") ||
        matchedAttrs.includes("почта") ||
        matchedAttrs.includes("native") ||
        matchedAttrs.includes("родная");
      const hasAge =
        matchedAttrs.includes("aged") ||
        matchedAttrs.includes("отлега") ||
        ["2020", "2021", "2022", "2023"].some((y) => matchedAttrs.includes(y));

      let riskScore: "LOW" | "MED" | "HIGH" = "HIGH";
      if (hasSecurity && hasAge) riskScore = "LOW";
      else if (hasSecurity || hasAge || rule.id === "email") riskScore = "MED";

      return {
        ...item,
        category: rule.id,
        fingerprint,
        matchedAttrs,
        riskScore,
      };
    }
  }
  return null;
}
