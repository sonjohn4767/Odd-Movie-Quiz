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
    res.status(200).json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: "save failed" });
  }
};
