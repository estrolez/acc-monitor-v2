import type { Opportunity } from "./arbitrage";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export async function sendTelegramDigest(
  opportunities: Opportunity[],
  stats: { buyCount: number; sellCount: number }
): Promise<{ sent: boolean; reason?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { sent: false, reason: "Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID" };
  }

  const top = opportunities.slice(0, 5);
  if (top.length === 0) {
    return { sent: false, reason: "No profitable opportunities found" };
  }

  const lines: string[] = [
    `<b>📊 Арбитраж-сводка (IG / TT / Email)</b>`,
    `Проверено лотов: закуп <b>${stats.buyCount}</b> | рынок <b>${stats.sellCount}</b>`,
    ``,
  ];

  top.forEach((opp, idx) => {
    const riskEmoji =
      opp.riskScore === "LOW" ? "🟢" : opp.riskScore === "MED" ? "🟡" : "🔴";
    lines.push(
      `<b>${idx + 1}. [${opp.category.toUpperCase()}] +$${opp.estProfitUsd} (${opp.marginPct}%)</b> ${riskEmoji}`,
      `🛒 <b>Купить (${opp.buyOn}):</b> $${opp.buyPrice} (от ${opp.minQty} шт = $${opp.entryCostUsd})`,
      `📦 <i>${escapeHtml(opp.buyTitle.slice(0, 80))}</i>`,
      `💰 <b>Рынок (${opp.sellOn}):</b> медиана $${opp.marketMedianPrice} → ставить $${opp.bestSellPrice}`,
      `🔗 <a href="${opp.buyUrl}">Купить</a> | <a href="${opp.sellUrl}">Конкурент</a>`,
      ``
    );
  });

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: lines.join("\n"),
      parse_mode: "HTML",
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    return { sent: false, reason: err };
  }

  return { sent: true };
}
