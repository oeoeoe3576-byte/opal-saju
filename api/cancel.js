// 운영자 전용 환불(결제 취소) API
// 사용: POST /api/cancel  헤더 x-admin-token: (Vercel 환경변수 ADMIN_TOKEN 값)
// 본문: { "paymentKey": "...", "reason": "고객 요청 환불", "cancelAmount": 1900(부분취소 시 선택) }
// ADMIN_TOKEN 이 설정되지 않으면 이 API는 꺼져 있다.
const DOC_TEST_SECRET_KEY = 'test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6';

module.exports = async (req, res) => {
  const token = process.env.ADMIN_TOKEN;
  if (!token) return res.status(404).json({ code: 'DISABLED' });
  if (req.method !== 'POST' || req.headers['x-admin-token'] !== token) return res.status(401).json({ code: 'UNAUTHORIZED' });
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const { paymentKey, reason, cancelAmount } = body || {};
  if (!paymentKey || !reason) return res.status(400).json({ code: 'INVALID_REQUEST' });
  const secretKey = process.env.TOSS_SECRET_KEY || DOC_TEST_SECRET_KEY;
  const r = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(secretKey + ':').toString('base64'), 'Content-Type': 'application/json' },
    body: JSON.stringify(cancelAmount ? { cancelReason: reason, cancelAmount } : { cancelReason: reason })
  });
  const p = await r.json();
  return res.status(r.status).json(r.ok ? { ok: true, status: p.status, cancels: p.cancels } : p);
};
