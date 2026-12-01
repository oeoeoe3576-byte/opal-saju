// 브라우저에 공개해도 되는 결제 설정만 내려준다. (시크릿 키는 절대 포함하지 않음)
// 라이브 전환: Vercel 환경변수 TOSS_CLIENT_KEY(live_gck_...), TOSS_SECRET_KEY(live_gsk_...) 를 설정하면 끝.
const DOC_TEST_CLIENT_KEY = 'test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm';

module.exports = (req, res) => {
  const clientKey = process.env.TOSS_CLIENT_KEY || DOC_TEST_CLIENT_KEY;
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    clientKey,
    mode: clientKey.startsWith('live_') ? 'live' : 'test',
    products: require('./_products')
  });
};
