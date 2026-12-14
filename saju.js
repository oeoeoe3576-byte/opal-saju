/* 명월당 사주 - 사주 계산 엔진 + 풀이 데이터
 * 만세력 계산: lunar-javascript (MIT) 사용
 */
(function (global) {
  const L = global; // lunar.js globals: Solar, Lunar
  const GAN = '甲乙丙丁戊己庚辛壬癸';
  const ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const GAN_KO = '갑을병정무기경신임계';
  const ZHI_KO = '자축인묘진사오미신유술해';
  const GAN_EL = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  const ZHI_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
  const ZHI_MAIN = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]; // 지지 본기(천간 index)
  const EL = ['목', '화', '토', '금', '수'];
  const EL_HAN = ['木', '火', '土', '金', '水'];
  const EL_CLS = ['wood', 'fire', 'earth', 'metal', 'water'];
  const TEN = ['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'];
  const TEN_KEY = {
    비견: '주체성', 겁재: '경쟁심', 식신: '손재주', 상관: '말솔씨', 편재: '사업 감각',
    정재: '알뜰함', 편관: '돌파력', 정관: '신뢰', 편인: '직관', 정인: '학습력'
  };
  const GROUP = ['비겁', '식상', '재성', '관성', '인성'];

  function tenGod(dm, g) {
    const rel = (GAN_EL[g] - GAN_EL[dm] + 5) % 5; // 0 same,1 내가생,2 내가극,3 나를극,4 나를생
    const same = (dm % 2) === (g % 2);
    return TEN[rel * 2 + (same ? 0 : 1)];
  }
  function groupOf(ten) { return Math.floor(TEN.indexOf(ten) / 2); }
  function ganIdx(ch) { return GAN.indexOf(ch); }
  function zhiIdx(ch) { return ZHI.indexOf(ch); }
  function ko(gz) { return GAN_KO[ganIdx(gz[0])] + ZHI_KO[zhiIdx(gz[1])]; }
  function yearGZ(y) { return GAN[((y - 4) % 10 + 10) % 10] + ZHI[((y - 4) % 12 + 12) % 12]; }


  // 한국 시계 UTC 오프셋(분). 표준시 변경(1954~1961 UTC+8:30)과 서머타임(일광절약시간) 반영
  const KR_DST = [[1948,6,1,1948,9,13],[1949,4,3,1949,9,11],[1950,4,1,1950,9,10],[1951,5,6,1951,9,9],[1955,5,5,1955,9,9],[1956,5,20,1956,9,30],[1957,5,5,1957,9,22],[1958,5,4,1958,9,21],[1959,5,3,1959,9,20],[1960,5,1,1960,9,18],[1987,5,10,1987,10,11],[1988,5,8,1988,10,9]];
  // 균시차(분): 진태양시 = 평균태양시 + 균시차
  function equationOfTime(y, m, d) {
    const n = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 864e5);
    const B = 2 * Math.PI * (n - 81) / 364;
    return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  }
  function koreaClockOffsetMin(y, m, d, hh) {
    const t = Date.UTC(y, m - 1, d, hh || 0);
    let off = (t >= Date.UTC(1954, 2, 21) && t < Date.UTC(1961, 7, 10)) ? 510 : 540;
    if (KR_DST.some(([a, b, c, e, f, g]) => t >= Date.UTC(a, b - 1, c) && t < Date.UTC(e, f - 1, g))) off += 60;
    return off;
  }


  // 지장간 [천간index, 비율] (본기 먼저)
  const JIJANG = [[[9, 1]], [[5, .6], [9, .2], [7, .2]], [[0, .6], [2, .2], [4, .2]], [[1, 1]], [[4, .6], [1, .2], [9, .2]], [[2, .6], [6, .2], [4, .2]], [[3, .7], [5, .3]], [[5, .6], [3, .2], [1, .2]], [[6, .6], [8, .2], [4, .2]], [[7, 1]], [[4, .6], [7, .2], [3, .2]], [[8, .7], [0, .3]]];
  // 12운성: 양간은 순행, 음간은 역행. 장생 위치
  const STAGES = ['장생', '목욕', '관대', '건록', '제왕', '쇠', '병', '사', '묘', '절', '태', '양'];
  const SAENG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3];
  function unseong(g, z) { return STAGES[g % 2 === 0 ? (z - SAENG[g] + 12) % 12 : (SAENG[g] - z + 12) % 12]; }
  // 출생지 경도
  const PLACES = { '서울': { lon: 126.98 }, '경기': { lon: 127.01 }, '강원': { lon: 128.20 }, '충북': { lon: 127.60 }, '충남': { lon: 126.85 }, '전북': { lon: 127.10 }, '전남': { lon: 126.75 }, '경북': { lon: 128.75 }, '경남': { lon: 128.40 }, '해외·모름': { lon: 126.98 }, '부산': { lon: 129.08 }, '대구': { lon: 128.60 }, '인천': { lon: 126.71 }, '광주': { lon: 126.85 }, '대전': { lon: 127.38 }, '울산': { lon: 129.31 }, '세종': { lon: 127.29 }, '수원': { lon: 127.03 }, '성남': { lon: 127.13 }, '고양': { lon: 126.83 }, '용인': { lon: 127.18 }, '부천': { lon: 126.78 }, '안산': { lon: 126.83 }, '의정부': { lon: 127.05 }, '춘천': { lon: 127.73 }, '원주': { lon: 127.95 }, '강릉': { lon: 128.88 }, '속초': { lon: 128.59 }, '청주': { lon: 127.49 }, '충주': { lon: 127.93 }, '천안': { lon: 127.15 }, '공주': { lon: 127.12 }, '서산': { lon: 126.45 }, '전주': { lon: 127.15 }, '군산': { lon: 126.71 }, '익산': { lon: 126.96 }, '목포': { lon: 126.39 }, '여수': { lon: 127.66 }, '순천': { lon: 127.49 }, '포항': { lon: 129.37 }, '경주': { lon: 129.22 }, '안동': { lon: 128.73 }, '구미': { lon: 128.34 }, '창원': { lon: 128.68 }, '진주': { lon: 128.11 }, '김해': { lon: 128.89 }, '통영': { lon: 128.43 }, '거제': { lon: 128.62 }, '제주': { lon: 126.53 }, '서귀포': { lon: 126.56 }, '울릉': { lon: 130.90 }, '평양': { lon: 125.75 }, '개성': { lon: 126.55 }, '함흥': { lon: 127.53 } };

  /* 입력 → 사주 원국 */
  function compute(input) {
    // input: {name, y,m,d, cal:'solar'|'lunar'|'leap', hh, mi, timeUnknown, gender:'M'|'F'}
    let y = input.y, m = input.m, d = input.d;
    const hh = input.timeUnknown ? 12 : input.hh, mi = input.timeUnknown ? 0 : input.mi;
    if (input.cal !== 'solar') {
      // 음력 → 양력: 한국 음력(한국천문연구원 기준)을 우선 사용. 중국 음력과 하루 차이 나는 달이 있음
      const KLC = global.KoreanLunarCalendar;
      if (KLC) {
        const kc = new KLC();
        if (!kc.setLunarDate(y, m, d, input.cal === 'leap')) throw new Error(input.cal === 'leap' ? '그 해 그 달에는 윤달이 없어요. 평달(음력)로 바꿔 보세요.' : '없는 음력 날짜예요. 날짜를 다시 확인해 주세요.');
        const s = kc.getSolarCalendar(); y = s.year; m = s.month; d = s.day;
      } else {
        const s = L.Lunar.fromYmdHms(y, input.cal === 'leap' ? -m : m, d, hh, mi, 0).getSolar();
        y = s.getYear(); m = s.getMonth(); d = s.getDay();
      }
    }
    // ── 시간 보정 ──
    // 1) 그 시절 한국 시계의 UTC 오프셋: 1954.3.21~1961.8.9 는 UTC+8:30, 그 외 UTC+9, 서머타임 기간은 +1시간
    // 2) 연주·월주(절기)는 절기 시각표 기준인 베이징 시간(UTC+8)으로 환산해 판정
    // 3) 일주·시주는 출생지의 진태양시(경도 1° = 4분 + 균시차)로 판정
    //    input.tmode === 'std' 이면 일반 만세력 관행(동경 127.5° 고정, 표준시 -30분)으로 판정
    const place = PLACES[input.place] || PLACES['서울'];
    const clockOff = koreaClockOffsetMin(y, m, d, hh);
    const utcMs = Date.UTC(y, m - 1, d, hh, mi) - clockOff * 60000;
    const asClock = off => { const t = new Date(utcMs + off * 60000); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate(), t.getUTCHours(), t.getUTCMinutes()]; };
    const eot = equationOfTime(y, m, d);
    const trueOff = Math.round(place.lon * 4 + eot), stdOff = 510;
    const lmtOff = input.tmode === 'std' ? stdOff : trueOff;
    const bj = asClock(480), lmt = input.timeUnknown ? [y, m, d, 12, 0] : asClock(lmtOff);
    // 다른 기준으로 봤을 때 시주가 달라지는지(시 경계 근처인지)
    let altHour = null;
    if (!input.timeUnknown) {
      const altOff = input.tmode === 'std' ? trueOff : stdOff, al = asClock(altOff);
      const ecAlt = L.Solar.fromYmdHms(al[0], al[1], al[2], al[3], al[4], 0).getLunar().getEightChar();
      const mine = L.Solar.fromYmdHms(lmt[0], lmt[1], lmt[2], lmt[3], lmt[4], 0).getLunar().getEightChar();
      if (ecAlt.getTime() !== mine.getTime() || ecAlt.getDay() !== mine.getDay()) altHour = { mode: input.tmode === 'std' ? 'true' : 'std', time: ecAlt.getTime(), day: ecAlt.getDay(), clock: `${String(al[3]).padStart(2, '0')}:${String(al[4]).padStart(2, '0')}` };
    }
    const solarClock = `${String(lmt[3]).padStart(2, '0')}:${String(lmt[4]).padStart(2, '0')}`;
    const ec = L.Solar.fromYmdHms(bj[0], bj[1], bj[2], bj[3], bj[4], 0).getLunar().getEightChar();
    const ecDH = L.Solar.fromYmdHms(lmt[0], lmt[1], lmt[2], lmt[3], lmt[4], 0).getLunar().getEightChar();
    const pillars = [ec.getYear(), ec.getMonth(), ecDH.getDay(), ecDH.getTime()];
    const dm = ganIdx(pillars[2][0]);
    const dmEl = GAN_EL[dm];
    const birthYear = y;
    const correction = input.timeUnknown ? 0 : lmtOff - clockOff; // 시계 대비 보정 분

    const cols = ['년주', '월주', '일주', '시주'].map((label, i) => {
      const gz = pillars[i];
      const g = ganIdx(gz[0]), z = zhiIdx(gz[1]);
      const hidden = input.timeUnknown && i === 3;
      return {
        label, gz, hidden,
        gan: { ch: gz[0], ko: GAN_KO[g], el: GAN_EL[g], ten: i === 2 ? '일간' : tenGod(dm, g) },
        zhi: { ch: gz[1], ko: ZHI_KO[z], el: ZHI_EL[z], ten: tenGod(dm, ZHI_MAIN[z]), stage: unseong(dm, z), jj: JIJANG[z].map(([gg, w]) => ({ ch: GAN[gg], ko: GAN_KO[gg], el: GAN_EL[gg], ten: tenGod(dm, gg), w })) }
      };
    });
    const active = cols.filter(c => !c.hidden);
    const elCount = [0, 0, 0, 0, 0];
    const tenCount = {}; TEN.forEach(t => tenCount[t] = 0);
    const groupCount = [0, 0, 0, 0, 0];
    active.forEach(c => {
      elCount[c.gan.el]++; elCount[c.zhi.el]++;
      if (c.gan.ten !== '일간') { tenCount[c.gan.ten]++; groupCount[groupOf(c.gan.ten)]++; }
      tenCount[c.zhi.ten]++; groupCount[groupOf(c.zhi.ten)]++;
    });

    // 오행 세력(지장간 포함 가중치): 천간 1, 지지는 년1·월2.4·일1.4·시1 을 지장간 비율대로 나눔
    const BW = [1, 2.4, 1.4, 1];
    const elPow = [0, 0, 0, 0, 0], tenPow = {}; TEN.forEach(t => tenPow[t] = 0);
    cols.forEach((c, i) => {
      if (c.hidden) return;
      if (i !== 2) { elPow[c.gan.el] += 1; tenPow[c.gan.ten] += 1; } else elPow[c.gan.el] += 1;
      c.zhi.jj.forEach(h => { elPow[h.el] += BW[i] * h.w; tenPow[h.ten] += BW[i] * h.w; });
    });
    const powSum = elPow.reduce((a, b) => a + b, 0);
    const elPct = elPow.map(v => Math.round(v / powSum * 100));

    // 신강·신약 5단계 (일간 제외, 비겁+인성 세력 비율)
    const supportEls = [dmEl, (dmEl + 4) % 5];
    const sup = elPow.reduce((a, v, e) => a + (supportEls.includes(e) ? v : 0), 0) - 1; // 일간 자신 제외
    const ratio = sup / (powSum - 1);
    // 기준값은 1950~2010년생 무작위 표본의 분포(하위10%·30%·상위30%·10%)로 보정
    const strengthLv = ratio >= 0.627 ? 4 : ratio >= 0.41 ? 3 : ratio >= 0.316 ? 2 : ratio >= 0.191 ? 1 : 0;
    const strength = ['극신약', '신약', '중화', '신강', '극신강'][strengthLv];
    const strong = ratio >= 0.41;

    // 계절·조후
    const mz = zhiIdx(pillars[1][1]);
    const season = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][mz]; // 0봄 1여름 2가을 3겨울
    const joho = season === 1 ? 4 : season === 3 ? 1 : -1; // 여름은 수, 겨울은 화가 필요

    // 용신: 억부 기준 후보 중 가장 약한 기운, 조후가 급하면 조후 우선
    const cand = strong ? [1, 2, 3] : [4, 0];
    const candEls = cand.map(gi => (dmEl + gi) % 5).sort((a, b) => elPow[a] - elPow[b]);
    let yong = candEls[0], yongWhy = strong ? '억부' : '억부';
    if (joho >= 0 && elPct[joho] < 12 && (candEls.includes(joho) || elPct[joho] === 0)) { yong = joho; yongWhy = '조후'; }
    const favorable = strong ? [(dmEl + 1) % 5, (dmEl + 2) % 5, (dmEl + 3) % 5] : [dmEl, (dmEl + 4) % 5];
    if (!favorable.includes(yong)) favorable.push(yong);
    const unfavorable = [0, 1, 2, 3, 4].filter(e => !favorable.includes(e));

    // 격국(월지 지장간 중 천간에 드러난 것 우선, 없으면 본기)
    const stemsShown = [0, 1, 3].filter(i => !cols[i].hidden).map(i => ganIdx(pillars[i][0]));
    const mjj = JIJANG[mz].map(([gg]) => gg);
    const gyeokStem = mjj.find(gg => stemsShown.includes(gg)) ?? mjj[0];
    let gyeokTen = tenGod(dm, gyeokStem);
    const gyeok = gyeokTen === '비견' ? '건록격' : gyeokTen === '겁재' ? '양인격' : gyeokTen + '격';

    // 대표 십신(세력 기준 상위 2)
    const tenTop = TEN.map(t => [t, tenPow[t]]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);

    // 대운
    const yun = ec.getYun(input.gender === 'M' ? 1 : 0);
    const ss = yun.getStartSolar();
    const sY = ss.getYear();
    let dws = Math.max(1, sY - birthYear);
    const dy = yun.getDaYun(11).slice(1, 11).map((x, i) => {
      const startAge = dws + 10 * i;
      return { gz: x.getGanZhi(), ko: ko(x.getGanZhi()), startAge, endAge: startAge + 9, startYear: sY + 10 * i, endYear: sY + 10 * i + 9 };
    });

    const base = { input, birthYear, pillars, cols, dm, dmEl, elCount, elPow, elPct, tenCount, tenPow, tenTop, groupCount, strong, strength, strengthLv, ratio, season, joho, yong, yongWhy, favorable, unfavorable, gyeok, gyeokTen, place: input.place && PLACES[input.place] ? input.place : '서울', correction, tmode: input.tmode === 'std' ? 'std' : 'true', altHour, solarClock, eot: Math.round(eot), dws, daeun: dy, solarStr: `${y}/${String(m).padStart(2, '0')}/${String(d).padStart(2, '0')}` };
    base.daeun.forEach(x => Object.assign(x, scoreGZ(base, x.gz)));
    base.sinsal = sinsal(base);
    return base;
  }

  /* 간지 하나의 운 점수 (총운/돈/연애/일/사람) */
  function scoreGZ(s, gz) {
    const g = ganIdx(gz[0]), z = zhiIdx(gz[1]);
    const ge = GAN_EL[g], ze = ZHI_EL[z];
    const f = e => s.favorable.includes(e) ? 1 : -1;
    let total = f(ge) * 1 + f(ze) * 1.5;
    const dayZ = zhiIdx(s.pillars[2][1]);
    if ((z + 6) % 12 === dayZ) total -= 0.7; // 일지 충
    if (ZHI_EL[z] === s.yong || GAN_EL[g] === s.yong) total += 0.6;
    const rel = e => (e - s.dmEl + 5) % 5; // 0비겁 1식상 2재성 3관성 4인성
    const has = gi => (rel(ge) === gi ? 1 : 0) + (rel(ze) === gi ? 1.2 : 0);
    const clamp = v => Math.max(8, Math.min(96, Math.round(v)));
    const t = 50 + total * 11;
    const loveGroup = s.input.gender === 'F' ? 3 : 2;
    const peach = [0, 3, 6, 9].includes(z) ? 8 : 0;
    return {
      total: clamp(t),
      money: clamp(t + has(2) * 12 * (s.favorable.includes((s.dmEl + 2) % 5) ? 1 : 0.4) - has(0) * 5),
      love: clamp(t + has(loveGroup) * 10 + peach - (s.input.gender === 'M' ? has(0) * 4 : has(1) * 4)),
      work: clamp(t + has(3) * 9 + has(1) * 6),
      people: clamp(t + has(4) * 8 + has(0) * (s.strong ? -4 : 7)),
      label: total >= 1.6 ? '전성기' : total >= 0.5 ? '상승세' : total > -0.6 ? '안정기' : '재정비'
    };
  }

  function sinsal(s) {
    const dz = zhiIdx(s.pillars[2][1]);
    const yz = zhiIdx(s.pillars[0][1]);
    const grp = z => [8, 0, 4].includes(z) ? 0 : [2, 6, 10].includes(z) ? 1 : [5, 9, 1].includes(z) ? 2 : 3;
    const PEACH = [9, 3, 6, 0], HORSE = [2, 8, 11, 5], ART = [4, 10, 1, 7];
    const zs = s.cols.filter(c => !c.hidden).map(c => zhiIdx(c.gz[1]));
    const out = [];
    const chk = (arr, name, desc) => {
      const t = new Set([arr[grp(dz)], arr[grp(yz)]]);
      if (zs.some(z => t.has(z))) out.push({ name, desc });
    };
    chk(PEACH, '도화살', '사람을 끄는 매력. 연애·인기·예술 쪽에서 존재감이 커.');
    chk(HORSE, '역마살', '움직여야 풀리는 기운. 이동·출장·해외·변화에서 기회가 와.');
    chk(ART, '화개살', '혼자 깊게 파고드는 힘. 학문·종교·예술·전문 분야와 인연.');
    const NOBLE = { 0: [1, 7], 4: [1, 7], 6: [1, 7], 1: [0, 8], 5: [0, 8], 2: [11, 9], 3: [11, 9], 7: [2, 6], 8: [5, 3], 9: [5, 3] };
    if (zs.some(z => NOBLE[s.dm].includes(z))) out.push({ name: '천을귀인', desc: '위기 때 손 내밀어 주는 사람이 나타나는 최고의 귀인성.' });
    const WC = [5, 6, 8, 9, 8, 9, 11, 0, 2, 3];
    if (zs.includes(WC[s.dm])) out.push({ name: '문창귀인', desc: '공부·문서·시험·글쓰기에서 빛나는 총명함.' });
    if (s.tenCount['상관'] + s.tenCount['편관'] >= 3) out.push({ name: '백호 기질', desc: '강한 추진력과 카리스마. 대신 사고·다툼은 조심.' });
    return out;
  }

  function monthGZ(y, m) {
    return L.Solar.fromYmd(y, m, 20).getLunar().getMonthInGanZhiExact();
  }

  /* ───────── 풀이 데이터 ───────── */
  const DM = [
    { img: '하늘로 곧게 뻗은 큰 나무', strong: ['내 힘으로 해내기', '큰 그림 그리기', '끝까지 밀고 가기'], weak: ['고집만 부리기', '굽힐 줄 모름'],
      spicy: '곧게 뻗은 건 좋은데, 휘어질 줄 몰라서 혼자 부러지기 딱 좋은 사주야.', heal: '누가 뭐래도 하늘을 향해 자라는 사람. 그 곧음이 너의 가장 큰 무기야.',
      body: '너는 숲에서 제일 먼저 하늘로 고개를 내미는 큰 나무 같은 사람이야. 시작하는 힘, 앞장서는 힘이 강해서 처음 길을 내는 역할을 자주 맡게 돼. 원칙과 명분을 중요하게 여기고, 한 번 정한 방향은 쉽게 바꾸지 않지.' },
    { img: '바람에 휘어도 꺾이지 않는 덩굴과 꽃', strong: ['유연하게 살아남기', '사람 사이 파고들기', '현실 감각'], weak: ['남 눈치 보기', '속으로만 끙끙'],
      spicy: '어디서든 적응하는 능력은 최고인데, 정작 네 몫은 자꾸 양보하고 있어.', heal: '부드럽게 휘어서 끝내 꽃을 피우는 사람. 그 유연함이 진짜 강함이야.',
      body: '너는 바위 틈에서도 길을 찾아 뻗어 나가는 덩굴 같은 사람이야. 겉으론 부드러워 보여도 생존력과 적응력은 누구보다 강해. 사람 사이의 흐름을 빨리 읽고, 필요한 곳에 자연스럽게 스며드는 재주가 있어.' },
    { img: '세상을 비추는 한낮의 태양', strong: ['분위기 메이커', '시원한 추진력', '숨김없는 솔직함'], weak: ['욱하는 성질', '시작만 화려함'],
      spicy: '켜지면 세상을 다 비추는데, 꺼질 때도 확 꺼져. 지구력은 어디 두고 왔니?', heal: '네가 있는 곳은 늘 환해져. 사람들이 너한테 모이는 데는 다 이유가 있어.',
      body: '너는 하늘 한가운데 뜬 태양 같은 사람이야. 밝고 뜨겁고, 감정을 숨기지 않아. 사람들 앞에 서는 일, 분위기를 끌어올리는 일에서 누구보다 빛나지. 공평하게 모두를 비추고 싶어 하는 마음도 커.' },
    { img: '어둠 속을 밝히는 촛불', strong: ['섬세한 관찰력', '한 사람에게 깊은 정', '집중력'], weak: ['예민함 폭발', '혼자 타들어 감'],
      spicy: '남들 마음은 귀신같이 읽으면서, 네 마음 타는 건 왜 모른 척해?', heal: '작지만 꺼지지 않는 불빛. 누군가에게 너는 길을 비춰 주는 등불이야.',
      body: '너는 어두운 방을 밝히는 촛불 같은 사람이야. 넓게 퍼지기보다 한곳을 깊고 따뜻하게 비추지. 섬세하고 감각이 예민해서 남들이 못 보는 걸 먼저 알아채고, 마음을 준 사람에게는 끝까지 정성을 다해.' },
    { img: '흔들리지 않는 큰 산', strong: ['묵직한 신뢰감', '버티는 힘', '중재 능력'], weak: ['변화에 느림', '속을 안 보여 줌'],
      spicy: '산처럼 듬직한 건 인정. 근데 너무 안 움직여서 기회가 옆으로 지나가는 중이야.', heal: '네 곁에 있으면 사람들이 안심해. 그 묵직함이 너만의 품이야.',
      body: '너는 사계절 내내 그 자리를 지키는 큰 산 같은 사람이야. 쉽게 흔들리지 않고, 맡은 것은 묵묵히 책임지지. 사람들 사이에서 중심을 잡아 주는 역할을 자주 하게 되고, 믿음직하다는 말을 많이 들어.' },
    { img: '곡식을 길러 내는 기름진 논밭', strong: ['사람 키우는 능력', '꼼꼼한 실속', '살림 감각'], weak: ['걱정 과다', '남 챙기다 지침'],
      spicy: '남 밭은 기가 막히게 가꾸면서 네 밭엔 잡초가 무성해. 이제 네 것부터 챙겨.', heal: '무엇이든 품어서 자라게 하는 사람. 너를 만난 사람들은 조금씩 단단해져.',
      body: '너는 씨앗을 품어 곡식으로 키워 내는 기름진 논밭 같은 사람이야. 실속 있고 꼼꼼하며, 사람과 일을 길러 내는 재주가 있어. 현실적인 계산이 빠르고, 내 사람을 챙기는 마음이 깊지.' },
    { img: '단단한 바위와 무쇠', strong: ['결단력', '의리', '정면 돌파'], weak: ['말이 칼 같음', '융통성 부족'],
      spicy: '의리는 끝내주는데 말이 칼이라서, 너 때문에 베인 사람 꽤 있을걸?', heal: '한 번 맺은 인연은 끝까지 지키는 사람. 그 단단함 덕에 다들 너를 믿어.',
      body: '너는 불에 달궈질수록 단단해지는 무쇠 같은 사람이야. 옳고 그름이 분명하고, 결정이 빠르며, 한 번 맺은 의리는 끝까지 지켜. 위기 상황에서 오히려 침착해지는 타입이라 리더 자리가 잘 어울려.' },
    { img: '세공을 거친 빛나는 보석', strong: ['고급스러운 감각', '완벽주의', '자존심'], weak: ['상처를 오래 품음', '기준이 너무 높음'],
      spicy: '반짝이는 건 맞는데, 그 높은 기준 때문에 네가 제일 피곤한 사람이야.', heal: '다듬어질수록 빛나는 보석. 지금의 시련은 너를 세공하는 과정이야.',
      body: '너는 정교하게 다듬어진 보석 같은 사람이야. 감각이 예리하고 취향이 분명해서, 대충 하는 걸 못 견뎌. 자존심이 강하고 품위를 중요하게 여기며, 인정받을 때 가장 크게 빛나.' },
    { img: '모든 것을 품고 흐르는 큰 바다', strong: ['넓은 포용력', '전략적 사고', '흐름 읽기'], weak: ['속을 알 수 없음', '생각만 많음'],
      spicy: '머릿속엔 바다만큼 계획이 많은데, 실행은 아직 항구에 묶여 있지?', heal: '무엇이든 받아들이고 결국 길을 찾아 흐르는 사람. 너의 그릇은 정말 커.',
      body: '너는 모든 물줄기를 받아들이는 큰 바다 같은 사람이야. 아는 게 많고 생각이 깊으며, 큰 흐름을 읽는 눈이 있어. 겉으로는 잔잔해도 속에는 엄청난 에너지와 야망이 흐르고 있지.' },
    { img: '대지를 적시는 봄비와 이슬', strong: ['직관력', '배려심', '조용한 지혜'], weak: ['걱정이 많음', '자기 확신 부족'],
      spicy: '촉은 무당급인데 너 스스로를 못 믿어서 다 놓치는 중이야.', heal: '조용히 스며들어 모든 걸 살리는 비. 너의 다정함은 생각보다 큰 힘이야.',
      body: '너는 메마른 땅을 촉촉하게 적시는 봄비 같은 사람이야. 직관이 뛰어나고 감수성이 깊어서, 말하지 않아도 분위기를 알아채. 드러나지 않게 사람을 돕고, 조용히 자기 영역에서 지혜를 쌓아 가는 타입이야.' }
  ];

  const GROUP_TXT = [
    { name: '비겁', key: '나·동료·경쟁', many: '자존심과 독립심이 강해. 남 밑에 있기보다 내 판을 짜야 직성이 풀리는 타입이야.', none: '혼자 다 짊어지는 경향이 있어. 내 편을 만들고 기대는 연습이 필요해.',
      spicy: '다 혼자 하려다 혼자 망하는 패턴, 이제 그만할 때 됐어.', heal: '네 곁에 같이 걸을 사람을 두면 훨씬 멀리 갈 수 있어.' },
    { name: '식상', key: '표현·재능·자녀', many: '아이디어와 끼가 넘쳐. 말·글·창작으로 먹고살 수 있는 재능이야.', none: '머릿속 생각을 밖으로 꺼내는 힘이 약해. 기록하고 말로 표현하는 습관이 운을 열어 줘.',
      spicy: '생각만 하고 안 꺼내면 그건 재능이 아니라 상상이야.', heal: '조금 서툴러도 괜찮아. 꺼내는 순간 네 재능은 현실이 돼.' },
    { name: '재성', key: '돈·현실·결과', many: '현실 감각과 돈 냄새를 맡는 촉이 좋아. 다만 욕심이 앞서면 크게 잃을 수 있어.', none: '돈 자체보다 의미를 좇는 편이야. 돈 관리는 시스템으로 자동화해 두는 게 답이야.',
      spicy: '통장이 텅장인 건 운 탓이 아니라 관리 탓일 수도 있어.', heal: '돈은 너를 따라오게 돼 있어. 흐름만 만들어 두면 돼.' },
    { name: '관성', key: '직장·명예·규칙', many: '책임감과 체면을 중시해. 조직에서 인정받는 힘이 크지만 스트레스도 같이 커.', none: '규칙에 얽매이는 걸 싫어해. 자유로운 직업이나 내 사업에서 더 빛나.',
      spicy: '남 눈치에 맞춰 사느라 정작 네 인생은 누가 사는 중이야?', heal: '정해진 틀이 없다는 건, 네가 새 틀을 만들 수 있다는 뜻이야.' },
    { name: '인성', key: '배움·문서·어머니', many: '생각이 깊고 공부 머리가 좋아. 대신 생각만 하다 타이밍을 놓치기 쉬워.', none: '배우기보다 부딪히며 익히는 실전형이야. 자격증·문서 하나가 큰 힘이 돼 줘.',
      spicy: '공부만 백 년 할 거야? 이제 써먹을 때야.', heal: '네가 쌓아 온 지식은 언젠가 꼭 쓰임을 받아.' }
  ];

  const ELI = [
    { name: '목', color: '초록·청록', dir: '동쪽', num: '3, 8', food: '신맛 나는 과일, 푸른 채소', organ: '간·담·눈·근육', item: '식물, 나무 소재 소품', act: '아침 산책, 새로운 공부 시작' },
    { name: '화', color: '빨강·주황·보라', dir: '남쪽', num: '2, 7', food: '쓴맛 차, 붉은 과일', organ: '심장·소장·혈관', item: '캔들, 밝은 조명', act: '사람 만나기, 발표·홍보' },
    { name: '토', color: '노랑·베이지·브라운', dir: '중앙', num: '5, 10', food: '단호박, 고구마, 곡물', organ: '위장·비장·소화기', item: '도자기, 흙 소재 소품', act: '정리정돈, 루틴 만들기' },
    { name: '금', color: '흰색·실버·골드', dir: '서쪽', num: '4, 9', food: '무, 배, 매운 향신료', organ: '폐·대장·피부·호흡기', item: '금속 액세서리, 시계', act: '결단 내리기, 불필요한 것 버리기' },
    { name: '수', color: '검정·네이비', dir: '북쪽', num: '1, 6', food: '검은콩, 해조류, 물 자주 마시기', organ: '신장·방광·생식기', item: '어항, 물 그림', act: '충분한 수면, 명상·독서' }
  ];

  const CAREER = [
    ['창업·프리랜서', '영업·협상', '스포츠·현장 리더'],
    ['콘텐츠 크리에이터', '디자인·예술', '강의·교육', '요리·서비스 기획'],
    ['사업·투자', '마케팅·유통', '재무·회계', '부동산'],
    ['공무원·공기업', '대기업 관리직', '법·행정', '군·경찰'],
    ['연구·개발', '교육·상담', '문서·출판', '의료·전문 자격직']
  ];

  global.Saju = { PLACES, STAGES, JIJANG, compute, scoreGZ, monthGZ, yearGZ, ko, tenGod, groupOf, ganIdx, zhiIdx, GAN, ZHI, GAN_KO, ZHI_KO, GAN_EL, ZHI_EL, EL, EL_HAN, EL_CLS, TEN, TEN_KEY, GROUP, DM, GROUP_TXT, ELI, CAREER };
})(window);
