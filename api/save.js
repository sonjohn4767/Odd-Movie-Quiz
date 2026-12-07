// 참가자의 풀이 결과(kind: "play")와 퀴즈 평가(kind: "eval")를 저장합니다
const { redis, KEY } = require("./_redis");

const str = (v, n) => String(v ?? "").slice(0, n);

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  let b = req.body;
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = null; } }
  if (!b || typeof b !== "object") return res.status(400).json({ error: "bad body" });

  const ev = { sid: str(b.sid, 40), name: str(b.name, 20), kind: b.kind, ts: Date.now() };
  if (b.kind === "play" && Array.isArray(b.records)) {
    ev.records = b.records.slice(0, 40).map(r => ({
      id: str(r.id, 10), t: str(r.t, 60), o: r.o === "c" ? "c" : "s",
      h: Math.max(0, Math.min(3, Number(r.h) || 0)),
      w: Array.isArray(r.w) ? r.w.slice(0, 5).map(x => str(x, 40)) : [],
    }));
  } else if (b.kind === "eval" && b.eval && typeof b.eval === "object") {
    const e = b.eval;
    ev.eval = {
      d: Math.max(1, Math.min(5, Number(e.d) || 3)), m: str(e.m, 10), mt: str(e.mt, 60),
      imp: str(e.imp, 1000), n: Math.max(0, Math.min(100, Number(e.n) || 0)),
    };
  } else {
    return res.status(400).json({ error: "bad kind" });
  }

  try {
    await redis("LPUSH", KEY, JSON.stringify(ev));
    await redis("LTRIM", KEY, "0", "19999");
  } catch (e) {
    return res.status(500).json({ error: "save failed" });
  }
  await notify(ev);
  res.status(200).json({ ok: true });
};

// ntfy 앱으로 휴대폰 알림 보내기 (NTFY_TOPIC 환경 변수가 있을 때만)
const DL = ["", "너무 쉬움", "쉬움", "적당함", "어려움", "너무 어려움"];
async function notify(ev) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  const who = ev.name || "익명";
  let title, message, tags;
  if (ev.kind === "play") {
    const n = ev.records.length, c = ev.records.filter(r => r.o === "c").length;
    const hints = ev.records.reduce((a, r) => a + r.h, 0);
    title = `퀴즈 완료: ${who}`;
    message = `${n}문제 중 ${c}개 맞힘 · 힌트 ${hints}개 사용`;
    tags = ["popcorn"];
  } else {
    const e = ev.eval;
    title = `새 평가: ${who}`;
    message = `난이도: ${DL[e.d]}\n기억에 남는 문제: ${e.mt || "없음"}\n개선점: ${e.imp || "없음"}`;
    tags = ["memo"];
  }
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3000);
    await fetch("https://ntfy.sh/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic, title, message, tags }),
      signal: ctrl.signal,
    });
    clearTimeout(t);
  } catch {}
}
