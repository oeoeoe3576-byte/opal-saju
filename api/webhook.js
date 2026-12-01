// 토스페이먼츠 웹훅 수신 (개발자센터 > 웹훅에 https://opal-saju.vercel.app/api/webhook 등록)
// 결제 상태 변경(PAYMENT_STATUS_CHANGED), 취소 등 이벤트가 들어온다.
// 지금은 Vercel 로그에 기록만 한다. DB를 붙이면 여기서 주문 상태를 갱신한다.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  let body = req.body; if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  console.log('[toss-webhook]', JSON.stringify({ eventType: body && body.eventType, orderId: body && body.data && body.data.orderId, status: body && body.data && body.data.status }));
  return res.status(200).json({ received: true });
};
