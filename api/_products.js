// 서버가 믿는 유일한 가격표. 클라이언트에서 넘어온 금액은 반드시 여기와 대조한다.
// 1젬 = 리포트 1개 = 2,990원
module.exports = {
  g1: { name: '젬 1개', amount: 2990, gems: 1 },
  g3: { name: '젬 3개', amount: 7990, gems: 3 },
  g5: { name: '젬 5개', amount: 12990, gems: 5 },
  g10: { name: '젬 10개', amount: 24990, gems: 10 },
  pass30: { name: '길일 캘린더 30일 이용권', amount: 2990, passDays: 30 }
};
