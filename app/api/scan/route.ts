import { NextRequest, NextResponse } from "next/server";
import { AccountLot } from "@/lib/categories";
import { findArbitrageOpportunities } from "@/lib/matcher";
import { sendTelegramAlert } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const DEFAULT_LOTS: AccountLot[] = [
  {
    id: "ig-buy-1",
    platform: "instagram",
    title: "Instagram 10k active reels niche crypto",
    source: "buy",
    price: 42,
    ageMonths: 14,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/buy/ig-1",
    foundAt: new Date().toISOString(),
  },
  {
    id: "ig-mkt-1",
    platform: "instagram",
    title: "Instagram 10k active crypto niche",
    source: "market",
    price: 74,
    ageMonths: 18,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/market/ig-1",
    foundAt: new Date().toISOString(),
  },
  {
    id: "ig-mkt-2",
    platform: "instagram",
    title: "Instagram 10k niche account",
    source: "market",
    price: 68,
    ageMonths: 12,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/market/ig-2",
    foundAt: new Date().toISOString(),
  },
  {
    id: "tt-buy-1",
    platform: "tiktok",
    title: "TikTok 25k US audience gaming",
    source: "buy",
    price: 35,
    ageMonths: 1,
    has2FA: false,
    originalMail: false,
    url: "https://example.com/buy/tt-1",
    foundAt: new Date().toISOString(),
  },
  {
    id: "tt-mkt-1",
    platform: "tiktok",
    title: "TikTok 25k gaming US",
    source: "market",
    price: 62,
    ageMonths: 9,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/market/tt-1",
    foundAt: new Date().toISOString(),
  },
  {
    id: "em-buy-1",
    platform: "email",
    title: "Gmail aged 2019 clean inbox",
    source: "buy",
    price: 6,
    ageMonths: 60,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/buy/em-1",
    foundAt: new Date().toISOString(),
  },
  {
    id: "em-mkt-1",
    platform: "email",
    title: "Gmail aged 2019 verified",
    source: "market",
    price: 15,
    ageMonths: 60,
    has2FA: true,
    originalMail: true,
    url: "https://example.com/market/em-1",
    foundAt: new Date().toISOString(),
  },
];

export async function GET(req: NextRequest) {
  const notify = req.nextUrl.searchParams.get("notify") === "1";
  const opportunities = findArbitrageOpportunities(DEFAULT_LOTS);

  let telegramSent = 0;
  let telegramError: string | undefined;

  if (notify && opportunities.length > 0) {
    const res = await sendTelegramAlert(opportunities[0]);
    if (res.ok) telegramSent = 1;
    else telegramError = res.error;
  }

  return NextResponse.json({
    scannedAt: new Date().toISOString(),
    buyLotsCount: DEFAULT_LOTS.filter((l) => l.source === "buy").length,
    marketLotsCount: DEFAULT_LOTS.filter((l) => l.source === "market").length,
    opportunities,
    telegramSent,
    telegramError,
  });
}
