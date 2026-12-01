import { NextRequest, NextResponse } from "next/server";
import * as cheerio from "cheerio";
import { classifyListing, type RawListing } from "@/lib/matcher";
import { findOpportunities } from "@/lib/arbitrage";
import { sendTelegramDigest } from "@/lib/telegram";

export const dynamic = "force-dynamic";

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  "Accept-Language": "ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7",
};

async function fetchAccsMarket(path: string): Promise<RawListing[]> {
  try {
    const res = await fetch(`https://accsmarket.com${path}`, {
      headers: HEADERS,
      cache: "no-store",
    });
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const items: RawListing[] = [];

    $(".soc-bl").each((_, el) => {
      const title = $(el).find(".soc-text a").text().trim();
      const href = $(el).find(".soc-text a").attr("href") || "";
      const priceText = $(el)
        .find(".soc-price")
        .text()
        .replace(/[^0-9.,]/g, "")
        .replace(",", ".");
      const stockText = $(el).find(".soc-qty").text().replace(/\D/g, "");
      const minText = $(el)
        .text()
        .match(/от\s*(\d+)\s*шт/i)?.[1];

      const priceUsd = parseFloat(priceText);
      const stock = parseInt(stockText || "0", 10);
      const minQty = minText ? parseInt(minText, 10) : 1;

      if (title && !isNaN(priceUsd) && stock > 0) {
        items.push({
          marketplace: "AccsMarket",
          title,
          priceUsd,
          stock,
          minQty,
          url: href.startsWith("http") ? href : `https://accsmarket.com${href}`,
        });
      }
    });

    return items;
  } catch {
    return [];
  }
}

async function fetchGgselSearch(query: string): Promise<RawListing[]> {
  try {
    const res = await fetch(
      `https://ggsel.net/catalog/search?search=${encodeURIComponent(query)}`,
      { headers: HEADERS, cache: "no-store" }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const $ = cheerio.load(html);
    const items: RawListing[] = [];

    $("a[href*='/catalog/product/']").each((_, el) => {
      const card = $(el).closest("div");
      const title = $(el).text().trim();
      const href = $(el).attr("href") || "";
      const priceText = card
        .text()
        .match(/(\d+[.,]?\d*)\s*\$/)?.[1]
        ?.replace(",", ".");
      const priceUsd = priceText ? parseFloat(priceText) : NaN;

      if (title && !isNaN(priceUsd) && priceUsd > 0) {
        items.push({
          marketplace: "GGSEL",
          title,
          priceUsd,
          stock: 99,
          url: href.startsWith("http") ? href : `https://ggsel.net${href}`,
        });
      }
    });

    return items;
  } catch {
    return [];
  }
}

export async function GET(req: NextRequest) {
  const shouldNotify = req.nextUrl.searchParams.get("notify") === "1";

  const [amInsta, amTiktok, amGmail, amOutlook, ggInsta, ggTiktok, ggEmail] =
    await Promise.all([
      fetchAccsMarket("/ru/catalog/instagram"),
      fetchAccsMarket("/ru/catalog/tiktok"),
      fetchAccsMarket("/ru/catalog/gmail"),
      fetchAccsMarket("/ru/catalog/outlook"),
      fetchGgselSearch("Instagram аккаунт"),
      fetchGgselSearch("TikTok аккаунт"),
      fetchGgselSearch("Gmail аккаунт"),
    ]);

  const rawBuy = [...amInsta, ...amTiktok, ...amGmail, ...amOutlook];
  const rawSell = [...ggInsta, ...ggTiktok, ...ggEmail];

  const buyNormalized = rawBuy
    .map(classifyListing)
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const sellNormalized = rawSell
    .map(classifyListing)
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const opportunities = findOpportunities(
    buyNormalized,
    sellNormalized,
    0.12,
    0.5
  );

  let telegramStatus = null;
  if (shouldNotify) {
    telegramStatus = await sendTelegramDigest(opportunities, {
      buyCount: buyNormalized.length,
      sellCount: sellNormalized.length,
    });
  }

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    scannedBuyCount: buyNormalized.length,
    scannedSellCount: sellNormalized.length,
    telegramStatus,
    opportunities,
  });
}
