import { AccountLot, AccountPlatform, ArbitrageOpportunity } from "./categories";
import { buildOpportunity, calculateMedian } from "./arbitrage";

function tokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, " ")
      .split(" ")
      .filter((t) => t.length >= 2)
  );
}

function similarity(a: string, b: string): number {
  const sa = tokens(a);
  const sb = tokens(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  return inter / new Set([...sa, ...sb]).size;
}

export function findArbitrageOpportunities(
  lots: AccountLot[],
  minNetProfit = 5,
  minRoiPercent = 15
): ArbitrageOpportunity[] {
  const results: ArbitrageOpportunity[] = [];

  for (const platform of ["instagram", "tiktok", "email"] as AccountPlatform[]) {
    const buys = lots.filter((l) => l.platform === platform && l.source === "buy");
    const mkts = lots.filter((l) => l.platform === platform && l.source === "market");
    if (!buys.length || !mkts.length) continue;

    const medianMarketPrice = calculateMedian(mkts.map((m) => m.price));

    for (const buyLot of buyLotsOr(buys)) {
      let bestMarket = mkts[0];
      let bestSim = -1;
      for (const m of mkts) {
        const s = similarity(buyLot.title, m.title);
        if (s > bestSim) {
          bestSim = s;
          bestMarket = m;
        }
      }

      const opp = buildOpportunity(buyLot, bestMarket, medianMarketPrice);
      if (opp && opp.netProfit >= minNetProfit && opp.roiPercent >= minRoiPercent) {
        results.push(opp);
      }
    }
  }

  return results.sort((a, b) => b.netProfit - a.netProfit);
}

function buyLotsOr(arr: AccountLot[]): AccountLot[] {
  return arr;
}
