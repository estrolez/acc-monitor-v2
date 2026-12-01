import { ArbitrageOpportunity, PLATFORM_LABELS } from "./categories";

function escapeHtml(str: string): string {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export async function sendTelegramAlert(
  opp: ArbitrageOpportunity
): Promise<{ ok: boolean; error?: string }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return { ok: false, error: "TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID is not configured" };
  }

  const emoji = opp.risk.level === "LOW" ? "🟢" : opp.risk.level === "MEDIUM" ? "🟡" : "🔴";

  const text = [
    `⚡ <b>СВЯЗКА (${PLATFORM_LABELS[opp.platform]})</b>`,
    `📌 ${escapeHtml(opp.title)}`,
    ``,
    `🛒 Закуп: <b>$${opp.buyPrice.toFixed(2)}</b>`,
    `🏷 Рынок (медиана): <b>$${opp.medianMarketPrice.toFixed(2)}</b>`,
    `💸 Чистыми (-12%): <b>$${opp.netSellPrice.toFixed(2)}</b>`,
    `📈 Профит: <b>+$${opp.netProfit.toFixed(2)}</b> (<b>${opp.roiPercent}%</b> ROI)`,
    `${emoji} Риск: <b>${opp.risk.level}</b> (${opp.risk.score}/100) — ${escapeHtml(
      opp.risk.reasons.join(", ")
    )}`,
    ``,
    `<a href="${opp.buyUrl}">Купить</a> · <a href="${opp.marketUrl}">Рынок</a>`,
  ].join("\n");

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });

    if (!res.ok) {
      return { ok: false, error: `Telegram HTTP ${res.status}: ${await res.text()}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown Telegram error" };
  }
}
