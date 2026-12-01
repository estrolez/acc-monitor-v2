const http = require("http");
const { URL } = require("url");

const PORT = process.env.PORT || 3000;
const COMMISSION_RATE = 0.12;

const DEFAULT_LOTS = [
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
  },
];

function median(nums) {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return Number(
    (s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m]).toFixed(2)
  );
}

function evalRisk(lot) {
  let score = 0;
  const reasons = [];
  if (lot.ageMonths < 2) {
    score += 35;
    reasons.push(`свежий (${lot.ageMonths} мес.)`);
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
    reasons.push("нет родной почты");
  }
  score = Math.min(100, score);
  const level = score >= 60 ? "HIGH" : score >= 30 ? "MEDIUM" : "LOW";
  if (!reasons.length) reasons.push("отлёга, 2FA и почта в норме");
  return { score, level, reasons };
}

function tokens(str) {
  return new Set(
    String(str || "")
      .toLowerCase()
      .replace(/[^a-zа-яё0-9]+/gi, " ")
      .split(" ")
      .filter((w) => w.length >= 2)
  );
}

function sim(a, b) {
  const sa = tokens(a);
  const sb = tokens(b);
  if (!sa.size || !sb.size) return 0;
  let inter = 0;
  for (const w of sa) if (sb.has(w)) inter++;
  return inter / new Set([...sa, ...sb]).size;
}

function scanLots(lots = DEFAULT_LOTS, minProfit = 5) {
  const platforms = ["instagram", "tiktok", "email"];
  const opps = [];

  for (const p of platforms) {
    const buys = lots.filter((l) => l.platform === p && l.source === "buy");
    const mkts = lots.filter((l) => l.platform === p && l.source === "market");
    if (!buys.length || !mkts.length) continue;

    const med = median(mkts.map((m) => Number(m.price)));
    for (const b of buys) {
      let best = mkts[0];
      let bestScore = -1;
      for (const m of mkts) {
        const sc = sim(b.title, m.title);
        if (sc > bestScore) {
          bestScore = sc;
          best = m;
        }
      }
      const refPrice =
        med > 0 ? Number(Math.min(best.price, med * 1.1).toFixed(2)) : best.price;
      const netSell = Number((refPrice * (1 - COMMISSION_RATE)).toFixed(2));
      const netProfit = Number((netSell - b.price).toFixed(2));
      if (netProfit >= minProfit && b.price > 0) {
        const roiPercent = Number(((netProfit / b.price) * 100).toFixed(1));
        opps.push({
          id: `${b.id}__${best.id}`,
          platform: p,
          title: b.title,
          buyPrice: b.price,
          medianMarketPrice: med,
          netSellPrice: netSell,
          netProfit,
          roiPercent,
          risk: evalRisk(b),
          buyUrl: b.url,
          marketUrl: best.url,
        });
      }
    }
  }

  return opps.sort((a, b) => b.netProfit - a.netProfit);
}

async function sendTelegram(opp) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return { ok: false, error: "Не заданы TELEGRAM_BOT_TOKEN или TELEGRAM_CHAT_ID" };
  }
  const text = [
    `⚡ <b>СВЯЗКА (${opp.platform.toUpperCase()})</b>`,
    `📌 ${opp.title}`,
    `🛒 Закуп: <b>$${opp.buyPrice}</b> | 🏷 Медиана: <b>$${opp.medianMarketPrice}</b>`,
    `💸 Чистыми (-12%): <b>$${opp.netSellPrice}</b> | 📈 Профит: <b>+$${opp.netProfit}</b> (${opp.roiPercent}%)`,
    `🛡 Риск: <b>${opp.risk.level}</b> (${opp.risk.score}/100) — ${opp.risk.reasons.join(", ")}`,
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
  });
  if (!res.ok) return { ok: false, error: await res.text() };
  return { ok: true };
}

const HTML_PAGE = `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Acc Arbitrage Pro</title>
  <style>
    body{font-family:system-ui,-apple-system,sans-serif;background:#09090b;color:#fafafa;margin:0;padding:24px}
    .wrap{max-width:960px;margin:0 auto}
    .top{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;border-bottom:1px solid #27272a;padding-bottom:16px;margin-bottom:20px}
    button{cursor:pointer;border-radius:8px;padding:8px 14px;font-weight:600;border:1px solid #3f3f46;background:#18181b;color:#fff}
    button.primary{background:#fff;color:#09090b;border-color:#fff}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px}
    .card{background:#111114;border:1px solid #27272a;border-radius:12px;padding:16px}
    .profit{color:#34d399;font-weight:700}
    .muted{color:#a1a1aa;font-size:13px}
    .msg{background:#18181b;border:1px solid #3f3f46;padding:10px 14px;border-radius:8px;margin-bottom:16px;font-size:14px}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="top">
      <div>
        <h1 style="margin:0;font-size:22px">Acc Arbitrage Pro</h1>
        <div class="muted">Медиана · комиссия 12% · скоринг риска (возраст / 2FA / почта)</div>
      </div>
      <div style="display:flex;gap:8px">
        <button onclick="run(true)">Тест в Telegram</button>
        <button class="primary" onclick="run(false)">Обновить</button>
      </div>
    </div>
    <div id="msg" class="msg" style="display:none"></div>
    <div id="list" class="grid">Загрузка...</div>
  </div>
  <script>
    async function run(notify){
      const r = await fetch('/api/scan' + (notify ? '?notify=1' : ''));
      const d = await r.json();
      const msg = document.getElementById('msg');
      if(notify){
        msg.style.display = 'block';
        msg.textContent = d.tg && d.tg.ok ? 'Отправлено в Telegram!' : 'Ошибка Telegram: ' + (d.tg && d.tg.error || 'unknown');
      }
      const list = document.getElementById('list');
      list.innerHTML = d.opportunities.map(o => \`
        <div class="card">
          <div class="muted">\${o.platform.toUpperCase()} · Риск \${o.risk.level} (\${o.risk.score})</div>
          <h3 style="margin:6px 0 10px;font-size:16px">\${o.title}</h3>
          <div>Закуп: <b>$\${o.buyPrice}</b> · Медиана: <b>$\${o.medianMarketPrice}</b></div>
          <div>Чистыми (-12%): <b>$\${o.netSellPrice}</b></div>
          <div class="profit" style="margin-top:6px">Профит: +$\${o.netProfit} (\${o.roiPercent}%)</div>
          <div class="muted" style="margin-top:8px">\${o.risk.reasons.join(' · ')}</div>
        </div>
      \`).join('') || '<div class="muted">Связок нет</div>';
    }
    run(false);
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const parsed = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (parsed.pathname === "/api/scan") {
    const opportunities = scanLots(DEFAULT_LOTS, 5);
    let tg = null;
    if (parsed.searchParams.get("notify") === "1" && opportunities[0]) {
      tg = await sendTelegram(opportunities[0]);
    }
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({ opportunities, tg }));
  }
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(HTML_PAGE);
});

server.listen(PORT, () => console.log(`Server running on ${PORT}`));
