// 서버가 믿는 유일한 가격표. 클라이언트에서 넘어온 금액은 반드시 여기와 대조한다.
module.exports = {
  g1: { name: '젬 1개', amount: 1900, gems: 1 },
  g3: { name: '젬 3개', amount: 4900, gems: 3 },
  g7: { name: '젬 7개', amount: 9900, gems: 7 },
  g16: { name: '젬 16개', amount: 18900, gems: 16 },
  pass30: { name: '길일 캘린더 30일 이용권', amount: 2900, passDays: 30 }
};
