"use client";

import { useState, useEffect } from "react";
import type { Opportunity } from "@/lib/arbitrage";

export default function Dashboard() {
  const [items, setItems] = useState<Opportunity[]>([]);
  const [stats, setStats] = useState({ buy: 0, sell: 0 });
  const [minProfit, setMinProfit] = useState<number>(0.5);
  const [onlyLowRisk, setOnlyLowRisk] = useState<boolean>(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [loading, setLoading] = useState(false);
  const [tgToast, setTgToast] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string>("");

  const runScan = async (notify = false) => {
    setLoading(true);
    setTgToast("");
    try {
      const res = await fetch(`/api/scan${notify ? "?notify=1" : ""}`);
      const data = await res.json();
      setItems(data.opportunities || []);
      setStats({
        buy: data.scannedBuyCount || 0,
        sell: data.scannedSellCount || 0,
      });
      if (notify && data.telegramStatus) {
        setTgToast(
          data.telegramStatus.sent
            ? "Сводка отправлена в Telegram!"
            : `Telegram: ${data.telegramStatus.reason}`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runScan(false);
  }, []);

  const copyDraft = async (opp: Opportunity) => {
    await navigator.clipboard.writeText(opp.listingDraft);
    setCopiedId(opp.id);
    setTimeout(() => setCopiedId(""), 2000);
  };

  const filtered = items.filter((i) => {
    if (i.estProfitUsd < minProfit) return false;
    if (categoryFilter !== "all" && i.category !== categoryFilter) return false;
    if (onlyLowRisk && i.riskScore === "HIGH") return false;
    return true;
  });

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 p-4 max-w-md mx-auto pb-20">
      <header className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-lg font-bold">Acc Arbitrage Pro</h1>
          <p className="text-[11px] text-zinc-400">
            Закуп: {stats.buy} лотов | Рынок: {stats.sell} лотов
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => runScan(true)}
            disabled={loading}
            title="Отправить сводку в Telegram"
            className="bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold px-2.5 py-2 rounded-xl text-xs active:scale-95 disabled:opacity-50"
          >
            TG ✈️
          </button>
          <button
            onClick={() => runScan(false)}
            disabled={loading}
            className="bg-emerald-500 text-zinc-950 font-semibold px-3.5 py-2 rounded-xl text-xs active:scale-95 disabled:opacity-50"
          >
            {loading ? "Скан..." : "Обновить"}
          </button>
        </div>
      </header>

      {tgToast && (
        <div className="mb-3 bg-sky-950/70 border border-sky-700/50 text-sky-200 text-xs px-3 py-2 rounded-xl">
          {tgToast}
        </div>
      )}

      <div className="flex gap-1.5 mb-3 overflow-x-auto">
        {[
          { id: "all", label: "Все" },
          { id: "instagram", label: "Instagram" },
          { id: "tiktok", label: "TikTok" },
          { id: "email", label: "Email" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setCategoryFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              categoryFilter === tab.id
                ? "bg-zinc-100 text-zinc-950"
                : "bg-zinc-900 text-zinc-400"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="mb-4 bg-zinc-900 p-3 rounded-xl space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="text-xs text-zinc-400">Мин. чистый профит ($):</label>
          <input
            type="number"
            step="0.5"
            value={minProfit}
            onChange={(e) => setMinProfit(Number(e.target.value))}
            className="bg-zinc-800 rounded-lg px-2.5 py-1 text-sm w-24 text-right text-white"
          />
        </div>
        <label className="flex items-center justify-between text-xs text-zinc-400 cursor-pointer">
          <span>Скрыть высокий риск (свежие без 2FA)</span>
          <input
            type="checkbox"
            checked={onlyLowRisk}
            onChange={(e) => setOnlyLowRisk(e.target.checked)}
            className="accent-emerald-500 w-4 h-4"
          />
        </label>
      </div>

      {filtered.length === 0 && !loading && (
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-6 text-center text-xs text-zinc-400">
          Нет связок под выбранный фильтр. Снизь мин. профит или нажми «Обновить».
        </div>
      )}

      <div className="space-y-3">
        {filtered.map((opp) => {
          const riskBadge =
            opp.riskScore === "LOW"
              ? "bg-emerald-500/15 text-emerald-400"
              : opp.riskScore === "MED"
              ? "bg-amber-500/15 text-amber-300"
              : "bg-rose-500/15 text-rose-400";

          return (
            <div
              key={opp.id}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex justify-between items-center gap-2">
                <span className="text-xs font-medium text-zinc-400">
                  {opp.buyOn} → {opp.sellOn}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${riskBadge}`}>
                    РИСК: {opp.riskScore}
                  </span>
                  <span className="text-xs font-bold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded">
                    +${opp.estProfitUsd} ({opp.marginPct}%)
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium leading-snug">{opp.buyTitle}</p>
                <p className="text-[11px] text-zinc-400">
                  Сток: {opp.stock} шт. | Мин. заказ: {opp.minQty} шт. (${opp.entryCostUsd})
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px] text-zinc-300 bg-zinc-950/70 p-2 rounded-lg text-center">
                <div>
                  <span className="block text-zinc-500">Закуп</span>
                  <b>${opp.buyPrice}</b>
                </div>
                <div>
                  <span className="block text-zinc-500">Медиана</span>
                  <b>${opp.marketMedianPrice}</b>
                </div>
                <div>
                  <span className="block text-zinc-500">Ставить</span>
                  <b className="text-emerald-400">${opp.bestSellPrice}</b>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <a
                  href={opp.buyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-center bg-zinc-800 hover:bg-zinc-700 py-2 rounded-lg text-xs font-semibold"
                >
                  Купить ↗
                </a>
                <button
                  onClick={() => copyDraft(opp)}
                  className="text-center bg-zinc-800 hover:bg-zinc-700 py-2 rounded-lg text-xs font-semibold text-amber-300"
                >
                  {copiedId === opp.id ? "Скопировано!" : "Текст лота"}
                </button>
                <a
                  href={opp.sellUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-center bg-emerald-600 hover:bg-emerald-500 py-2 rounded-lg text-xs font-semibold text-white"
                >
                  Рынок ↗
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
