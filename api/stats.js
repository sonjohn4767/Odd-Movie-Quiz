// 진행자 집계: x-admin-key 헤더가 ADMIN_PASSWORD 환경 변수와 같을 때만 전체 기록을 돌려줍니다
const { redis, KEY } = require("./_redis");

module.exports = async (req, res) => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || req.headers["x-admin-key"] !== pw) return res.status(401).json({ error: "unauthorized" });
  try {
    const list = (await redis("LRANGE", KEY, "0", "-1")) || [];
    const events = list.map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ events });
  } catch (e) {
    res.status(500).json({ error: "read failed" });
  }
};
