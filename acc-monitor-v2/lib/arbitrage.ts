import type { NormalizedListing } from "./matcher";

export interface Opportunity {
  id: string;
  buyOn: string;
  sellOn: string;
  category: string;
  fingerprint: string;
  buyTitle: string;
  sellTitle: string;
  buyPrice: number;
  minQty: number;
  entryCostUsd: number;
  marketMedianPrice: number;
  bestSellPrice: number;
  competitorCount: number;
  estProfitUsd: number;
  marginPct: number;
  riskScore: "LOW" | "MED" | "HIGH";
  stock: number;
  listingDraft: string;
  buyUrl: string;
  sellUrl: string;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

function buildListingDraft(item: NormalizedListing, targetPrice: number): string {
  const tags =
    item.matchedAttrs.length > 0
      ? item.matchedAttrs.map((a) => a.toUpperCase()).join(" | ")
      : "Чистый аккаунт";
  const catName =
    item.category === "instagram"
      ? "Instagram"
      : item.category === "tiktok"
      ? "TikTok"
      : "Email";

  return [
    `Аккаунт ${catName} (${tags})`,
    `• Формат выдачи: логин:пароль${item.matchedAttrs.includes("mail") || item.matchedAttrs.includes("почта") ? ":почта" : ""}`,
    `• Безопасность: ${item.matchedAttrs.includes("2fa") ? "включена 2FA (код в комплекте)" : "доступ без привязок"}`,
    `• Моментальная автовыдача после оплаты. Рекомендуемая цена: $${targetPrice.toFixed(2)}`,
  ].join("\n");
}

export function findOpportunities(
  buyItems: NormalizedListing[],
  sellItems: NormalizedListing[],
  sellFeeRate = 0.12, // 10% комиссия площадки + ~2% вывод
  minProfitUsd = 0.5
): Opportunity[] {
  // Группируем розничные лоты по отпечатку характеристик для расчёта медианы рынка
  const sellGroups = new Map<string, NormalizedListing[]>();
  for (const s of sellItems) {
    const list = sellGroups.get(s.fingerprint) ?? [];
    list.push(s);
    sellGroups.set(s.fingerprint, list);
  }

  const results: Opportunity[] = [];
  const seen = new Set<string>();

  for (const b of buyItems) {
    const group = sellGroups.get(b.fingerprint) ?? [];
    if (group.length === 0) continue;

    // Отсекаем явные мусорные выбросы (дешевле $0.05 и дороже $100)
    const validPrices = group
      .map((g) => g.priceUsd)
      .filter((p) => p >= 0.05 && p <= 100);
    if (validPrices.length === 0) continue;

    const marketMedian = median(validPrices);
    // Ориентируемся на 95% от медианы рынка, чтобы продавать быстрее конкурентов
    const targetSellPrice = Math.max(marketMedian * 0.95, 0.1);
    const netSell = targetSellPrice * (1 - sellFeeRate);
    const profit = netSell - b.priceUsd;

    if (profit >= minProfitUsd) {
      const id = `${b.marketplace}-${b.fingerprint}-${b.title.slice(0, 24)}`;
      if (seen.has(id)) continue;
      seen.add(id);

      // Подбираем самый релевантный розничный лот ближе всего к медиане
      const bestMatch = [...group].sort(
        (a, c) =>
          Math.abs(a.priceUsd - marketMedian) -
          Math.abs(c.priceUsd - marketMedian)
      )[0];

      const minQty = b.minQty && b.minQty > 0 ? b.minQty : 1;
      const marginPct = b.priceUsd > 0 ? (profit / b.priceUsd) * 100 : 0;

      results.push({
        id,
        buyOn: b.marketplace,
        sellOn: bestMatch.marketplace,
        category: b.category,
        fingerprint: b.fingerprint,
        buyTitle: b.title,
        sellTitle: bestMatch.title,
        buyPrice: Number(b.priceUsd.toFixed(2)),
        minQty,
        entryCostUsd: Number((b.priceUsd * minQty).toFixed(2)),
        marketMedianPrice: Number(marketMedian.toFixed(2)),
        bestSellPrice: Number(targetSellPrice.toFixed(2)),
        competitorCount: group.length,
        estProfitUsd: Number(profit.toFixed(2)),
        marginPct: Number(marginPct.toFixed(1)),
        riskScore: b.riskScore,
        stock: b.stock,
        listingDraft: buildListingDraft(b, targetSellPrice),
        buyUrl: b.url,
        sellUrl: bestMatch.url,
      });
    }
  }

  return results.sort((a, b) => b.estProfitUsd - a.estProfitUsd).slice(0, 100);
}
