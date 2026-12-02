// 관리자 확인 API: POST /api/admin  본문 { "token": "..." }
// Vercel 환경변수 ADMIN_TOKEN 과 같으면 ok. 설정이 없으면 꺼져 있다.
const crypto = require('crypto');
module.exports = async (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return res.status(404).json({ code: 'DISABLED' });
  if (req.method !== 'POST') return res.status(405).json({ code: 'METHOD' });
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const a = Buffer.from(String((body && body.token) || '')), b = Buffer.from(token);
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if (!ok) { await new Promise(r => setTimeout(r, 600)); return res.status(401).json({ ok: false }); }
  const sk = process.env.TOSS_SECRET_KEY || '';
  return res.status(200).json({ ok: true, payMode: sk.startsWith('live_') ? 'live' : 'test', clientKeyType: (process.env.TOSS_CLIENT_KEY || '').includes('_gck_') ? '결제위젯' : 'API 개별 연동' });
};
