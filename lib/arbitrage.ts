import {
  AccountLot,
  ArbitrageOpportunity,
  MARKET_COMMISSION_RATE,
  RiskAssessment,
  RiskLevel,
} from "./categories";

export function calculateMedian(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return Number(
    (sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]).toFixed(2)
  );
}

export function evaluateLotRisk(lot: AccountLot): RiskAssessment {
  let score = 0;
  const reasons: string[] = [];

  if (lot.ageMonths < 2) {
    score += 35;
    reasons.push(`свежий аккаунт (${lot.ageMonths} мес.)`);
  } else if (lot.ageMonths < 6) {
    score += 15;
    reasons.push(`средний возраст (${lot.ageMonths} мес.)`);
  }

  if (!lot.has2FA) {
    score += 25;
    reasons.push("нет 2FA");
  }

  if (!lot.originalMail) {
    score += 35;
    reasons.push("нет родной почты / авторег");
  }

  const clamped = Math.min(100, Math.max(0, score));
  const level: RiskLevel = clamped >= 60 ? "HIGH" : clamped >= 30 ? "MEDIUM" : "LOW";
  if (!reasons.length) reasons.push("отлёга, 2FA и родная почта в норме");

  return { score: clamped, level, reasons };
}

export function buildOpportunity(
  buyLot: AccountLot,
  marketLot: AccountLot,
  medianMarketPrice: number
): ArbitrageOpportunity | null {
  const referenceMarketPrice =
    medianMarketPrice > 0
      ? Number(Math.min(marketLot.price, medianMarketPrice * 1.1).toFixed(2))
      : marketLot.price;

  const netSellPrice = Number((referenceMarketPrice * (1 - MARKET_COMMISSION_RATE)).toFixed(2));
  const netProfit = Number((netSellPrice - buyLot.price).toFixed(2));

  if (netProfit <= 0 || buyLot.price <= 0) return null;

  return {
    id: `${buyLot.id}__${marketLot.id}`,
    platform: buyLot.platform,
    title: buyLot.title,
    buyPrice: buyLot.price,
    marketPrice: marketLot.price,
    medianMarketPrice,
    netSellPrice,
    netProfit,
    roiPercent: Number(((netProfit / buyLot.price) * 100).toFixed(1)),
    risk: evaluateLotRisk(buyLot),
    buyUrl: buyLot.url,
    marketUrl: marketLot.url,
    foundAt: new Date().toISOString(),
  };
}
