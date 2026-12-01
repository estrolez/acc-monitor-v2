export type AccountPlatform = "instagram" | "tiktok" | "email";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface AccountLot {
  id: string;
  platform: AccountPlatform;
  title: string;
  source: "buy" | "market";
  price: number;
  followersOrInbox?: string;
  ageMonths: number;
  has2FA: boolean;
  originalMail: boolean;
  url: string;
  foundAt: string;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  reasons: string[];
}

export interface ArbitrageOpportunity {
  id: string;
  platform: AccountPlatform;
  title: string;
  buyPrice: number;
  marketPrice: number;
  medianMarketPrice: number;
  netSellPrice: number;
  netProfit: number;
  roiPercent: number;
  risk: RiskAssessment;
  buyUrl: string;
  marketUrl: string;
  foundAt: string;
}

export const PLATFORM_LABELS: Record<AccountPlatform, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  email: "Email",
};

export const MARKET_COMMISSION_RATE = 0.12;
