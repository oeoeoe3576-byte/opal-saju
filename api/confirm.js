// 결제 승인 API (토스페이먼츠 결제위젯)
// 흐름: 결제창 인증 성공 → pay-success.html → 이 API → 토스 승인 API → 결과 반환
const PRODUCTS = require('./_products');
const DOC_TEST_SECRET_KEY = 'test_gsk_docs_OaPz8L5KdmQXkzRz3y47BMw6'; // 토스 문서 공개 테스트 키 (실결제 없음)

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ code: 'METHOD_NOT_ALLOWED' });
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const { paymentKey, orderId, amount } = body || {};

  // 1) 주문번호에서 상품 ID를 꺼내고, 서버 가격표와 금액을 대조 (금액 위변조 방지)
  const m = /^opal-([a-z0-9]+)-[A-Za-z0-9]{8,40}$/.exec(String(orderId || ''));
  const product = m && PRODUCTS[m[1]];
  if (!paymentKey || !product) return res.status(400).json({ code: 'INVALID_ORDER', message: '주문 정보가 올바르지 않아요.' });
  if (Number(amount) !== product.amount) return res.status(400).json({ code: 'INVALID_AMOUNT', message: '결제 금액이 상품 가격과 달라요.' });

  // 2) 토스페이먼츠 결제 승인
  const secretKey = process.env.TOSS_SECRET_KEY || DOC_TEST_SECRET_KEY;
  const auth = 'Basic ' + Buffer.from(secretKey + ':').toString('base64');
  try {
    const r = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json', 'Idempotency-Key': orderId },
      body: JSON.stringify({ paymentKey, orderId, amount: product.amount })
    });
    const p = await r.json();
    if (!r.ok) return res.status(r.status).json({ code: p.code, message: p.message });

    // 3) 성공 응답 (실서비스에서는 여기서 DB에 주문·지급 내역을 저장)
    return res.status(200).json({
      ok: true,
      productId: m[1],
      product,
      orderId: p.orderId,
      orderName: p.orderName,
      amount: p.totalAmount,
      method: p.method,
      approvedAt: p.approvedAt,
      receiptUrl: p.receipt && p.receipt.url,
      mode: secretKey.startsWith('live_') ? 'live' : 'test'
    });
  } catch (e) {
    return res.status(502).json({ code: 'CONFIRM_FAILED', message: '결제 승인 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' });
  }
};
