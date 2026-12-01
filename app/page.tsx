"use client";

import { useCallback, useEffect, useState } from "react";
import { AccountPlatform, ArbitrageOpportunity, PLATFORM_LABELS } from "@/lib/categories";

interface ScanResponse {
  scannedAt: string;
  buyLotsCount: number;
  marketLotsCount: number;
  opportunities: ArbitrageOpportunity[];
  telegramSent?: number;
  telegramError?: string;
}

export default function HomePage() {
  const [data, setData] = useState<ScanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<"all" | AccountPlatform>("all");
  const [minProfit, setMinProfit] = useState<number>(5);
  const [msg, setMsg] = useState<string | null>(null);

  const runScan = useCallback(async (notify = false) => {
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch(`/api/scan${notify ? "?notify=1" : ""}`, { cache: "no-store" });
      const j: ScanResponse = await r.json();
      setData(j);
      if (notify) {
        setMsg(
          j.telegramSent
            ? "Тестовый алерт отправлен в Telegram."
            : `Алерт не отправлен: ${j.telegramError ?? "проверь переменные окружения"}`
        );
      }
    } catch {
      setMsg("Ошибка сканера.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runScan(false);
  }, [runScan]);

  const filtered = (data?.opportunities ?? []).filter(
    (o) => (platformFilter === "all" || o.platform === platformFilter) && o.netProfit >= minProfit
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Acc Arbitrage Pro</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Медиана рынка · комиссия 12% · скоринг риска (возраст / 2FA / почта)
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => runScan(true)}
            disabled={loading}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-medium text-emerald-300"
          >
            Тест в Telegram
          </button>
          <button
            onClick={() => runScan(false)}
            disabled={loading}
            className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-zinc-950"
          >
            {loading ? "Сканирую..." : "Обновить"}
          </button>
        </div>
      </header>

      {msg && (
        <div className="mb-6 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-3 text-sm">
          {msg}
        </div>
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
        <div className="flex gap-2">
          {(["all", "instagram", "tiktok", "email"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setPlatformFilter(t)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                platformFilter === t ? "bg-zinc-100 text-zinc-950" : "bg-zinc-800 text-zinc-300"
              }`}
            >
              {t === "all" ? "Все" : PLATFORM_LABELS[t]}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-zinc-300">
          Мин. профит ($):
          <input
            type="number"
            value={minProfit}
            onChange={(e) => setMinProfit(Number(e.target.value) || 0)}
            className="w-20 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-white"
          />
        </label>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((o) => (
          <article key={o.id} className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-5">
            <div className="flex justify-between text-xs">
              <span className="rounded bg-zinc-800 px-2 py-1">{PLATFORM_LABELS[o.platform]}</span>
              <span>
                Риск: {o.risk.level} ({o.risk.score})
              </span>
            </div>
            <h2 className="mt-3 font-semibold text-white">{o.title}</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded bg-zinc-950 p-2">
                Закуп: <b>${o.buyPrice}</b>
              </div>
              <div className="rounded bg-zinc-950 p-2">
                Медиана: <b>${o.medianMarketPrice}</b>
              </div>
              <div className="rounded bg-zinc-950 p-2">
                Чистыми: <b>${o.netSellPrice}</b>
              </div>
              <div className="rounded bg-zinc-950 p-2 text-emerald-400">
                Профит: <b>+${o.netProfit} ({o.roiPercent}%)</b>
              </div>
            </div>
            <p className="mt-3 text-xs text-zinc-400">{o.risk.reasons.join(" · ")}</p>
          </article>
        ))}
      </div>
    </main>
  );
}
