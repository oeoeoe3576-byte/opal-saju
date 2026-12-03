// 서버가 믿는 유일한 가격표. 클라이언트에서 넘어온 금액은 반드시 여기와 대조한다.
// 리포트별 바로 결제 (충전형 아님). 주문번호: opal-{상품ID}-{난수}
module.exports = {
  rreport: { name: '풀 리포트', amount: 2990, unlock: true },
  rnewyear: { name: '신년 리포트', amount: 2990, unlock: true },
  rpair: { name: '정밀 궁합', amount: 2990, unlock: true },
  rgroup: { name: '모임 케미', amount: 5980, unlock: true },
  rtaekil: { name: '택일', amount: 2990, unlock: true },
  rask: { name: '추가 질문 1회', amount: 2990, unlock: true },
  pass30: { name: '길일 캘린더 30일 이용권', amount: 2990, passDays: 30 }
};
