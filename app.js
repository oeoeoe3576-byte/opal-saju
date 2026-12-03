/* OPAL 오팔 — 나를 이루는 다섯 가지 빛 */
(function () {
  const S = window.Saju, $app = document.getElementById('app');
  const NOW = new Date(), CY = NOW.getFullYear();
  const INK_WON = 2990;
  const PACKS = [{ id: 'g1', n: 1, won: 2990 }, { id: 'g3', n: 3, won: 7990 }, { id: 'g5', n: 5, won: 12990, tag: '가장 많이 골라요' }, { id: 'g10', n: 10, won: 24990, tag: '최대 할인' }];
  const PASS = { id: 'pass30', name: '길일 캘린더 30일 이용권', won: 2990, days: 30 };
  const PAY_LIVE = /^https?:$/.test(location.protocol) && !/github\.io$/.test(location.hostname);
  const PRODUCT = {
    report: { name: '풀 리포트', ink: 1, desc: '9챕터 정밀 풀이 + 추가 질문 2회' },
    newyear: { name: `${CY + 1} 신년 리포트`, ink: 1, desc: '열두 달 흐름과 분야별 좋은 달' },
    pair: { name: '정밀 궁합', ink: 1, desc: '끌림과 부딪힘, 함께하기 좋은 달' },
    group: { name: '모임 케미', ink: 2, desc: '세 명 이상의 역할과 궁합 지도' },
    taekil: { name: '택일', ink: 1, desc: '목적별 좋은 날 다섯, 피할 날 셋' },
    ask: { name: '추가 질문 1회', ink: 1, desc: '오늘의 무료 질문을 다 썼을 때' }
  };
  const SUB_WON = 2990; // 30일 이용권(자동결제 아님)
  const EC = ['var(--wood)', 'var(--fire)', 'var(--earth)', 'var(--metal)', 'var(--water)'];
  const ECHEX = ['#2bd9a0', '#ff5470', '#ffc24b', '#c9d2e3', '#5b7cff'];
  const NUMHZ = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'];
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];

  /* ── util ── */
  const won = n => n.toLocaleString('ko-KR') + '원';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const jo = (w, a, b) => { const m = String(w).match(/[가-힣](?=[^가-힣]*$)/); if (!m) return a; return (m[0].charCodeAt(0) - 0xac00) % 28 ? a : b; };
  const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem('op_' + k)) ?? d; } catch { return d; } }, set(k, v) { localStorage.setItem('op_' + k, JSON.stringify(v)); } };
  const enc = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const dec = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
  const hsh = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const TODAY = ymd(NOW);
  const dayGZ = (y, m, d) => Solar.fromYmd(y, m, d).getLunar().getDayInGanZhi();
  function toast(m) { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2200); }
  function mode(m) { document.documentElement.dataset.mode = m; LS.set('mode', m); }
  mode(LS.get('mode', 'day'));
  async function share(title, url = location.href) {
    try { if (navigator.share) { await navigator.share({ title, url }); return; } } catch { return; }
    try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요'); } catch { prompt('링크를 복사하세요', url); }
  }

  /* ── state ── */
  const profiles = () => LS.get('profiles', []);
  const mainP = () => profiles().find(p => p.me) || null;
  function addProfile(code, me, rel) {
    const list = profiles().filter(p => p.code !== code);
    if (me) list.forEach(p => p.me = false);
    list.unshift({ code, me: !!me, rel: rel || (me ? '나' : '지인'), at: Date.now() });
    LS.set('profiles', list);
  }
  const inkBal = () => LS.get('ink', 0);
  function addInk(n, why) { LS.set('ink', inkBal() + n); const l = LS.get('ledger', []); l.unshift({ at: Date.now(), n, why }); LS.set('ledger', l.slice(0, 50)); }
  // 관리자 모드: 저장된 토큰을 서버(/api/admin)에서 확인한 뒤에만 켜짐
  let ADMIN = null;
  const adminOn = () => !!ADMIN && !LS.get('adminCustomer', false);
  async function verifyAdmin(tok) {
    try { const r = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: tok }) }); if (!r.ok) return null; return await r.json(); } catch { return null; }
  }
  const unl = k => adminOn() || !!LS.get('unl', {})[k];
  function moveUnl(oldCode, newCode) { const u = LS.get('unl', {}), o = hsh(oldCode), n = hsh(newCode); Object.keys(u).forEach(k => { if (k.includes(o)) u[k.split(o).join(n)] = u[k]; }); LS.set('unl', u); }
  function replaceProfile(oldCode, newCode) { const list = profiles(); const i = list.findIndex(p => p.code === oldCode); if (i >= 0) { list[i] = Object.assign({}, list[i], { code: newCode }); LS.set('profiles', list); } moveUnl(oldCode, newCode); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-tmode]'); if (!b) return; const m = location.hash.match(/#\/me\/?([^/?]*)/); const cur = (m && m[1]) || (mainP() && mainP().code); if (!cur) return; const o = dec(cur); o.tmode = b.dataset.tmode; const nc = enc(o); replaceProfile(cur, nc); toast('기준을 바꿨어요'); location.hash = '#/me/' + nc; });
  function setUnl(k) { const u = LS.get('unl', {}); u[k] = Date.now(); LS.set('unl', u); }
  const brush = () => LS.get('brush', 'straight');
  const subOn = () => adminOn() || (LS.get('sub', 0) || 0) > Date.now();

  /* ── saju ── */
  const cache = {};
  function sj(code) {
    if (cache[code]) return cache[code];
    const s = S.compute(dec(code));
    s.code = code; s.key = hsh(code);
    s.age = CY - s.birthYear + 1;
    s.curIdx = s.daeun.findIndex(d => s.age >= d.startAge && s.age <= d.endAge);
    s.ys = y => { const a = S.scoreGZ(s, S.yearGZ(y)), ag = y - s.birthYear + 1, d = s.daeun.find(x => ag >= x.startAge && ag <= x.endAge); if (!d) return a; const o = { label: a.label }; ['total', 'money', 'love', 'work', 'people'].forEach(k => o[k] = Math.round(a[k] * .6 + d[k] * .4)); return o; };
    s.ms = (y, m) => S.scoreGZ(s, S.monthGZ(y, m));
    s.ds = (y, m, d) => { const g = dayGZ(y, m, d), a = S.scoreGZ(s, g); const dz = S.zhiIdx(s.pillars[2][1]), z = S.zhiIdx(g[1]); return Object.assign(a, { gz: g, ten: S.tenGod(s.dm, S.ganIdx(g[0])), clash: (z + 6) % 12 === dz }); };
    let best = { v: -1 }; for (let a = Math.max(20, s.age); a <= Math.max(75, s.age + 10); a++) { const y = s.birthYear + a - 1, v = s.ys(y).money; if (v > best.v) best = { v, age: a, year: y }; } s.moneyPeak = best;
    s.name = s.input.name || '나';
    cache[code] = s; return s;
  }
  const N = s => esc(s.name);
  const ilju = s => `${s.cols[2].gan.ko}${s.cols[2].zhi.ko}`;
  const meaning = (s, d) => ['나 자신·경쟁·독립', '표현·창작·새로운 시도', '돈과 현실의 결과', '일·책임·사회적 자리', '배움·문서·내면의 성장'][S.groupOf(S.tenGod(s.dm, S.ganIdx(d.gz[0])))];
  const SEASON = { '전성기': ['여름', '지금 움직이지 않으면 이 계절이 아깝다. 판을 키울 때다.', '볕이 가장 좋은 계절이에요. 미뤄 둔 일을 펼쳐도 좋아요.'], '상승세': ['봄', '길은 열렸는데 걸음이 느리다. 속도를 한 단계 올려라.', '천천히 오르는 중이에요. 지금 걸음이면 충분해요.'], '안정기': ['가을', '크게 흔들리지 않지만, 멈추면 뒤처진다.', '잔잔하게 다지는 시기예요. 평범한 날들이 힘이 돼요.'], '재정비': ['겨울', '억지로 밀면 부러진다. 지금은 칼을 갈 때다.', '쉬어 가도 괜찮은 계절이에요. 숨 고르기도 실력이에요.'] };
  function yongYears(s) { const o = []; for (let y = CY; o.length < 3 && y < CY + 15; y++) { const g = S.yearGZ(y); if (S.GAN_EL[S.ganIdx(g[0])] === s.yong || S.ZHI_EL[S.zhiIdx(g[1])] === s.yong) o.push(y); } return o; }
  const groupTop = s => s.groupCount.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]);

  /* 궁합 */
  const HAP_GAN = [[0, 5], [1, 6], [2, 7], [3, 8], [4, 9]], HAP_ZHI = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]], SAMHAP = [[8, 0, 4], [2, 6, 10], [5, 9, 1], [11, 3, 7]];
  function compat(a, b) {
    let sc = 58; const why = [];
    const ga = a.dm, gb = b.dm, za = S.zhiIdx(a.pillars[2][1]), zb = S.zhiIdx(b.pillars[2][1]);
    if (HAP_GAN.some(([x, y]) => (x === ga && y === gb) || (x === gb && y === ga))) { sc += 15; why.push(['끌림', '두 사람의 중심 글자가 합을 이뤄요. 처음부터 자연스럽게 끌리는 사이예요.']); }
    const ea = a.dmEl, eb = b.dmEl;
    if ((ea + 1) % 5 === eb) { sc += 8; why.push(['돌봄', `${N(a)}의 기운이 ${N(b)}${jo(b.name, '을', '를')} 키워 주는 관계예요.`]); }
    else if ((eb + 1) % 5 === ea) { sc += 8; why.push(['돌봄', `${N(b)}의 기운이 ${N(a)}${jo(a.name, '을', '를')} 키워 주는 관계예요.`]); }
    else if ((ea + 2) % 5 === eb || (eb + 2) % 5 === ea) { sc -= 6; why.push(['긴장', '한쪽이 다른 쪽을 누르는 구조라 주도권 다툼이 생기기 쉬워요.']); }
    else if (ea === eb) { sc += 3; why.push(['닮음', '같은 기운을 타고나 서로를 잘 알지만, 고집도 닮았어요.']); }
    if (HAP_ZHI.some(([x, y]) => (x === za && y === zb) || (x === zb && y === za))) { sc += 12; why.push(['생활', '생활 리듬이 잘 맞물려요. 같이 지낼수록 편해지는 사이예요.']); }
    if ((za + 6) % 12 === zb) { sc -= 12; why.push(['부딪힘', '생활 방식이 정면으로 부딪혀요. 공간과 시간을 나누는 약속이 필요해요.']); }
    if (SAMHAP.some(g => g.includes(za) && g.includes(zb) && za !== zb)) { sc += 6; why.push(['한편', '같은 목표 앞에서 한 팀이 되는 기운이 있어요.']); }
    const domB = b.elCount.indexOf(Math.max(...b.elCount)), domA = a.elCount.indexOf(Math.max(...a.elCount));
    if (domB === a.yong) { sc += 8; why.push(['채움', `${N(a)}에게 부족한 ${S.EL[a.yong]} 기운을 ${N(b)}${jo(b.name, '이', '가')} 채워 줘요.`]); }
    if (domA === b.yong) { sc += 8; why.push(['채움', `${N(b)}에게 부족한 ${S.EL[b.yong]} 기운을 ${N(a)}${jo(a.name, '이', '가')} 채워 줘요.`]); }
    sc = Math.max(28, Math.min(97, sc));
    const label = sc >= 82 ? '서로를 키우는 사이' : sc >= 68 ? '편안하게 맞는 사이' : sc >= 52 ? '맞춰 가는 사이' : '노력이 필요한 사이';
    return { sc, label, why };
  }

  /* ── 공통 UI ── */
  function top(sub) {
    const night = document.documentElement.dataset.mode === 'night';
    return `<header class="top"><a href="#/" class="seal logo" aria-label="오팔 홈"></a>
      <a class="brand" href="#/"><b>OPAL</b><small>${sub || '나를 이루는 다섯 가지 빛'}</small></a>${ADMIN ? `<a href="#/admin" class="tag ${adminOn() ? 'f' : ''}" style="font-size:11px;padding:2px 8px;white-space:nowrap">${adminOn() ? '관리자' : '고객 보기'}</a>` : ''}
      
      <button class="ibtn" data-act="mode" aria-label="밤낮 전환">${night ? '☾' : '☀'}</button>
      <button class="ibtn" data-act="menu" aria-label="메뉴">≡</button></header>`;
  }
  function nav(on) {
    const t = [['#/me', '◆', 'MY'], ['#/people', '∞', '케미'], ['#/timing', '◷', '타이밍'], ['#/diary', '✎', '로그'], ['#/today', '☀', '오늘']];
    return `<nav class="nav">${t.map(([h, z, n]) => `<a href="${h}" class="${on === h ? 'on' : ''}"><b>${z}</b>${n}</a>`).join('')}</nav>`;
  }
  function bindTop(title) {
    $app.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      if (b.dataset.act === 'mode') { mode(document.documentElement.dataset.mode === 'night' ? 'day' : 'night'); route(); }
      if (b.dataset.act === 'menu') menuSheet(title);
    });
  }
  function sheet(html, bind) {
    const bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.innerHTML = `<div class="sheet">${html}</div>`;
    document.body.appendChild(bg); bg.onclick = e => { if (e.target === bg) bg.remove(); };
    bind && bind(bg.querySelector('.sheet'), () => bg.remove());
    return bg;
  }
  function menuSheet(title) {
    sheet(`<p class="eyebrow">MENU</p><div class="toc" style="margin-top:8px">
      ${[['#/', '처음으로', '오팔 소개'], ['#/library', '보관함', '사람들과 열어 둔 풀이'], ['#/ask', 'Q&A', '하루 한 번 무료'], ['#/shop', '가격·결제 내역', '모든 리포트 2,990원'], ['#/faq', '자주 묻는 질문', '계산 방식과 환불'], ...(ADMIN ? [['#/admin', '관리자', '테스트 도구']] : [])].map(([h, a, b]) => `<a class="it" href="${h}" data-close><div><b>${a}</b><small>${b}</small></div><span class="lk">›</span></a>`).join('')}</div>
      <div class="grid2" style="margin-top:16px"><button class="btn line sm" data-share>이 화면 공유</button><button class="btn sm" data-login>로그인</button></div>`, (el, close) => {
      el.querySelectorAll('[data-close]').forEach(a => a.onclick = close);
      el.querySelector('[data-share]').onclick = () => { close(); share(title); };
      el.querySelector('[data-login]').onclick = () => { close(); loginSheet(); };
    });
  }
  function loginSheet() {
    sheet(`<p class="eyebrow">SIGN IN</p><h3 class="h2" style="margin:8px 0 6px">오팔을 어디서든 열려면</h3><p class="lead small">로그인하면 휴대폰을 바꿔도 사람들과 풀이가 그대로 남아요.</p>
      <div style="display:grid;gap:8px;margin-top:18px"><button class="btn" style="background:#fee500;color:#191919" data-l>카카오로 계속하기</button><button class="btn" style="background:#03c75a;color:#fff" data-l>네이버로 계속하기</button><button class="btn line" data-l>Google로 계속하기</button></div>
      <p class="notice">지금은 데모 버전이라 로그인 없이 이 기기에만 저장돼요. 실제 서비스에서는 Supabase Auth 같은 인증 서비스로 연결해요.</p>`, (el, close) => el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { close(); toast('데모 버전: 로그인 연결은 준비 중이에요'); }));
  }

  /* 구매 시트 */
  const priceOf = pid => PRODUCT[pid].ink * INK_WON;
  function buy(key, pid, after) {
    if (unl(key)) return after();
    const p = PRODUCT[pid], price = priceOf(pid), credit = pid === 'ask';
    if (credit && LS.get('askc', 0) > 0) { LS.set('askc', LS.get('askc', 0) - 1); return after(); }
    sheet('', (el, close) => {
      el.innerHTML = `<p class="eyebrow">OPEN</p><h3 class="h2" style="margin:8px 0 4px">${p.name}</h3><p class="lead small">${p.desc}</p>
        <div class="card" style="display:flex;justify-content:space-between;align-items:center"><span>가격</span><b class="price" style="font-size:22px">${won(price)}</b></div>
        <button class="btn seal-b" data-go style="margin-top:16px">${won(price)} 결제하고 바로 보기</button>
        <p class="notice">결제하면 바로 열려요 · 자동결제 없음 · 안전결제</p>`;
      el.querySelector('[data-go]').onclick = () => goCheckout('r' + pid, after, credit ? 'askc' : key);
    });
  }

  function packList() { return `<div>${PACKS.map((k, i) => `<div class="pack" data-pk="${i}"><span class="mk" style="font-size:16px">${k.n}</span><div><b>젬 ${k.n}개</b>${k.tag ? `<span class="badge">${k.tag}</span>` : ''}<br><small>개당 ${won(Math.round(k.won / k.n))}</small></div><b class="price">${won(k.won)}</b></div>`).join('')}</div>`; }
  function bindPacks(el, done) {
    let sel = -1; const btn = el.querySelector('[data-charge]');
    el.querySelectorAll('[data-pk]').forEach(p => p.onclick = () => { sel = +p.dataset.pk; el.querySelectorAll('[data-pk]').forEach(x => x.classList.toggle('on', x === p)); btn.disabled = false; btn.textContent = `${won(PACKS[sel].won)} 결제하기`; });
    btn.onclick = () => { if (sel < 0) return; goCheckout(PACKS[sel].id, done); };
  }

  /* ── 결제 (토스페이먼츠 결제위젯) ── */
  function grantUnlock(k) { if (!k) return; if (k === 'askc') LS.set('askc', LS.get('askc', 0) + 1); else setUnl(k); }
  function goCheckout(id, done, ukey) {
    if (!PAY_LIVE) { // 로컬 파일 미리보기 등 서버가 없는 환경 → 데모 지급
      if (!confirm('서버 없는 미리보기 환경이라 데모로 열어 둘게요. (실제 결제 없음)')) return;
      if (id === PASS.id) LS.set('sub', Math.max(Date.now(), LS.get('sub', 0)) + PASS.days * 864e5); else grantUnlock(ukey);
      document.querySelector('.sheet-bg')?.remove(); toast('데모로 지급했어요'); return done && done();
    }
    sessionStorage.setItem('op_return', location.pathname + location.hash);
    if (ukey) sessionStorage.setItem('op_ukey', ukey); else sessionStorage.removeItem('op_ukey');
    document.querySelector('.sheet-bg')?.remove();
    location.hash = '#/checkout/' + id;
  }
  function loadScript(src) { return new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  async function checkout(id) {
    const rp = /^r([a-z]+)$/.exec(id || ''), pd = rp && PRODUCT[rp[1]], pass = id === PASS.id ? PASS : null;
    if (!pd && !pass) { location.hash = '#/shop'; return; }
    const ukey = sessionStorage.getItem('op_ukey') || '';
    if (pd && !ukey) { toast('열 리포트를 먼저 골라 주세요'); location.hash = '#/me'; return; }
    const name = pd ? pd.name : pass.name, amount = pd ? priceOf(rp[1]) : pass.won;
    const what = pd ? `${pd.desc} · 결제하면 바로 열려요` : `모든 달의 길일 캘린더 보기 · 결제일로부터 30일 · 자동결제 없음`;
    $app.innerHTML = top('결제') + `<div class="page">
      <div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">CHECKOUT</p><h1 class="who" style="margin-top:6px">${name}</h1><p class="lead small" style="margin-top:4px">${what}</p></div></div>
      <div class="card" style="display:flex;justify-content:space-between;align-items:center"><span class="lead">결제 금액</span><b class="price" style="font-size:24px">${won(amount)}</b></div>
      <div id="mode"></div>
      <div id="wbox" style="background:#fff;border-radius:20px;margin-top:12px;overflow:hidden"><div id="pm"></div><div id="agree"></div></div>
      <label class="card" style="display:flex;gap:10px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="ack" style="margin-top:4px;accent-color:#b26bff"><span class="small" style="line-height:1.7">풀이는 결제하는 즉시 열리는 디지털 콘텐츠라 <b>결제 후에는 청약철회가 제한</b>된다는 점을 확인했어요. 단, 결제 후 풀이가 열리지 않는 등 제공에 문제가 있으면 전액 환불돼요. <a href="#/refund" style="color:var(--water)">환불 규정</a></span></label>
      <button class="btn seal-b" id="pay" style="margin-top:14px" disabled>결제 수단 불러오는 중…</button>
      <p class="small mute" style="margin-top:12px;text-align:center">결제는 토스페이먼츠가 안전하게 처리해요. 카드 정보는 OPAL에 저장되지 않아요.</p>
    </div>`;
    bindTop('결제');
    const btn = $app.querySelector('#pay'), ack = $app.querySelector('#ack');
    try {
      const [cfg] = await Promise.all([fetch('/api/config').then(r => { if (!r.ok) throw new Error('config'); return r.json(); }), loadScript('https://js.tosspayments.com/v2/standard')]);
      if (cfg.mode === 'test') $app.querySelector('#mode').innerHTML = '<div class="notice" style="border:1px solid var(--earth);color:var(--earth)">지금은 <b>테스트 결제 모드</b>예요. 실제로 청구되지 않으니 아무 카드 정보로 끝까지 진행해 봐도 돼요. 토스페이먼츠 계약 후 라이브 키를 넣으면 실제 결제로 바뀌어요.</div>';
      const orderIdNew = () => { const rnd = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join(''); return `opal-${id}-${Date.now().toString(36)}${rnd}`; };
      const base = { orderName: `OPAL ${name}`, successUrl: location.origin + '/pay-success.html' + (ukey ? '?k=' + encodeURIComponent(ukey) : ''), failUrl: location.origin + '/pay-fail.html' };
      const needAck = () => { if (ack.checked) return true; toast('환불 규정 확인에 체크해 주세요'); ack.closest('label').scrollIntoView({ behavior: 'smooth', block: 'center' }); return false; };
      if (/_gck_/.test(cfg.clientKey)) {
        // 결제위젯(주문서형) 키
        const widgets = TossPayments(cfg.clientKey).widgets({ customerKey: TossPayments.ANONYMOUS });
        await widgets.setAmount({ currency: 'KRW', value: amount });
        await Promise.all([widgets.renderPaymentMethods({ selector: '#pm', variantKey: 'DEFAULT' }), widgets.renderAgreement({ selector: '#agree', variantKey: 'AGREEMENT' })]);
        btn.onclick = async () => { if (!needAck()) return; try { await widgets.requestPayment({ orderId: orderIdNew(), ...base }); } catch (e) { if (e && e.code !== 'USER_CANCEL') toast(e.message || '결제를 시작하지 못했어요'); } };
      } else {
        // API 개별 연동 키(결제창): 결제수단은 OPAL 화면에서 고르고 토스 결제창으로 이동
        const wb = $app.querySelector('#wbox'); wb.style.background = 'transparent';
        wb.innerHTML = '<p class="small mute" style="margin:6px 2px 10px;font-weight:700">결제 수단</p><div class="opts">' + [['CARD', '카드 · 간편결제', '신용·체크카드, 토스페이, 카카오페이, 네이버페이 등'], ['TRANSFER', '계좌이체', '내 은행 계좌에서 바로 결제']].map(([k, t, d], i) => `<button class="opt ${i ? '' : 'on'}" data-m="${k}"><span><b>${t}</b><br><small class="mute" style="font-weight:500">${d}</small></span></button>`).join('') + '</div>';
        let method = 'CARD';
        wb.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { method = b.dataset.m; wb.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); });
        const payment = TossPayments(cfg.clientKey).payment({ customerKey: TossPayments.ANONYMOUS });
        btn.onclick = async () => {
          if (!needAck()) return;
          const extra = method === 'CARD' ? { card: { useEscrow: false, flowMode: 'DEFAULT', useCardPoint: false, useAppCardOnly: false } } : { transfer: { cashReceipt: { type: '소득공제' }, useEscrow: false } };
          try { await payment.requestPayment({ method, amount: { currency: 'KRW', value: amount }, orderId: orderIdNew(), ...base, ...extra }); } catch (e) { if (e && e.code !== 'USER_CANCEL') toast(e.message || '결제를 시작하지 못했어요'); }
        };
      }
      btn.disabled = false; btn.textContent = `${won(amount)} 결제하기`;
    } catch (e) {
      btn.textContent = '결제를 불러오지 못했어요';
      $app.querySelector('#mode').innerHTML = '<div class="notice">결제 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.</div>';
    }
  }

  /* ── 홈 ── */
  function home() {
    const me = mainP(), s = me ? sj(me.code) : null;
    let todayHTML = '';
    if (s) { const t = s.ds(NOW.getFullYear(), NOW.getMonth() + 1, NOW.getDate()); todayHTML = `<a class="today-strip" href="#/today"><span class="big">${t.total}</span><div style="flex:1"><span class="eyebrow">TODAY · ${S.ko(t.gz)}일</span><p class="h3" style="margin-top:4px">${N(s)}의 오늘은 ‘${t.label}’</p></div><span class="mute">›</span></a>`; }
    $app.innerHTML = top() + `<div class="page">
      <div class="plate"><img src="opal-hero.webp" alt="빛을 머금은 오팔 보석"></div>
      <div class="hero-title"><p class="eyebrow">OPAL · 오행 × 팔자</p><h1 class="display" style="margin-top:8px">내 사주를<br><span class="holo">다섯 가지 빛</span>으로.</h1>
        <p class="lead" style="margin-top:14px">생년월일 하나로 나를 이루는 다섯 기운을 읽고, 나의 성향과 사람 사이 케미, 움직일 타이밍까지 한눈에 보여 드려요.</p>
        <p style="margin-top:12px"><span class="tag f" style="font-size:13.5px">모든 리포트 2,990원</span> <span class="tag">첫 리포트는 무료</span></p>
        <div style="display:grid;gap:8px;margin-top:22px">${s ? `<a class="btn seal-b" href="#/me">${N(s)}의 오팔 열기</a>` : `<a class="btn seal-b" href="#/begin">무료로 내 오팔 만들기</a>`}<a class="btn line" href="#/today">오늘의 운 보기</a></div></div>
      ${todayHTML}
      <div class="pillars4"><a href="#/me"><b>◆</b><span>MY 오팔</span><small>사주 리포트</small></a><a href="#/people"><b>∞</b><span>케미</span><small>궁합·모임</small></a><a href="#/timing"><b>◷</b><span>타이밍</span><small>길일·택일</small></a><a href="#/diary"><b>✎</b><span>오팔로그</span><small>기분 기록</small></a></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">오팔에서 볼 수 있는 것</h2></div>
        ${[['◆', '무료 리포트', '여덟 글자, 타고난 성향, 인생 그래프, 지나온 해', '무료', '#/me'], ['✦', '풀 리포트', '돈·일·사랑·건강·대운·행운 루틴·Q&A 9챕터', PRODUCT.report.ink, '#/me'], ['★', `${CY + 1} 신년 리포트`, '열두 달 흐름과 분야별 베스트 달', PRODUCT.newyear.ink, '#/newyear'], ['∞', '케미 맵', '내 사람들과의 궁합을 한 장에', '무료', '#/people'], ['♥', '정밀 궁합 · 모임 케미', '둘의 끌림과 충돌, 셋 이상의 역할', `${PRODUCT.pair.ink}·${PRODUCT.group.ink}`, '#/people'], ['◷', '길일 캘린더 · 택일', '나에게 맞는 날, 목적별 베스트 데이', '무료·' + PRODUCT.taekil.ink, '#/timing'], ['✎', '오팔로그', '기분을 기록하면 나에게 맞는 날의 패턴이 보여요', '무료', '#/diary'], ['?', 'Q&A', '하루 한 번 무료 질문', '무료·1', '#/ask']]
          .map(([z, a, b, c, h]) => `<a class="prod" href="${h}"><span class="hz">${z}</span><div><b>${a}</b><small>${b}</small></div>${typeof c === 'number' || /\d/.test(c) && c !== '무료' ? `<span class="mk">${c}</span>` : `<span class="tag">${c}</span>`}</a>`).join('')}
        <p class="small mute" style="margin-top:10px">모든 리포트 ${won(INK_WON)} · 결제하면 바로 열려요</p></section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">오팔의 약속</h2></div>
        <div class="card flat"><dl class="kv"><dt>정확한 계산</dt><dd>절기 기준 만세력, 서울 경도 보정(-30분), 음력·윤달 변환</dd><dt>같은 답</dt><dd>같은 사주는 언제 열어도 같은 풀이</dd><dt>정직한 화면</dt><dd>가짜 후기, 끝나지 않는 할인 타이머를 쓰지 않아요</dd><dt>개인정보</dt><dd>사주 정보는 이 기기에만 저장되고, 결제 정보는 토스페이먼츠가 처리해요</dd></dl></div></section>
      <footer class="foot"><b>OPAL 오팔</b><br>상호 (입력) · 대표 (입력) · 사업자등록번호 (입력) · 통신판매업 (입력)<br>문의 (이메일 입력) · 명리학에 기반한 엔터테인먼트·참고용 콘텐츠예요. 중요한 결정은 스스로 내려 주세요.
        <nav><a href="#/faq">자주 묻는 질문</a><a href="#/terms">이용약관</a><a href="#/privacy">개인정보처리방침</a><a href="#/refund">환불 규정</a></nav></footer>
    </div>` + nav('');
    bindTop('OPAL');
  }

  /* ── 시작 (프로필 만들기) ── */
  const REGIONS = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주', '해외·모름'];
  const CITIES = Object.keys(S.PLACES).filter(p => !REGIONS.includes(p));
  function begin(modeArg, inviter) {
    const rel = modeArg === 'rel', inv = modeArg === 'invite';
    const edit = modeArg === 'edit', editP = edit ? mainP() : null;
    const st = { cal: 'solar', unk: false, i: 0, rel: '친구' };
    if (editP) { const o = dec(editP.code); Object.assign(st, { name: o.name, cal: o.cal, y: o.y, m: o.m, d: o.d, date: `${o.y}.${String(o.m).padStart(2, '0')}.${String(o.d).padStart(2, '0')}`, unk: !!o.timeUnknown, place: o.place || '서울', gender: o.gender, interest: o.interest, concern: o.concern }); if (!o.timeUnknown) Object.assign(st, { hh: o.hh, mi: o.mi, time: `${String(o.hh).padStart(2, '0')}:${String(o.mi).padStart(2, '0')}` }); }
    const steps = [
      { q: rel ? '추가할 사람의<br>이름을 적어 주세요' : inv ? `${esc(inviter)}님이<br>궁합을 보고 싶대요.<br>이름을 알려 주세요` : '뭐라고<br>불러 드릴까요?', hint: '별명도 괜찮아요.', body: () => `<input class="uline" id="v" maxlength="10" placeholder="이름" value="${esc(st.name || '')}">`, ok: () => (st.name = document.getElementById('v').value.trim()) ? '' : '이름을 적어 주세요' },
      { q: '태어난 날은요?', hint: '숫자 8자리로 적으면 돼요.', body: () => `<div class="seg" style="margin-bottom:18px">${[['solar', '양력'], ['lunar', '음력'], ['leap', '음력 윤달']].map(([k, v]) => `<button data-cal="${k}" class="${st.cal === k ? 'on' : ''}">${v}</button>`).join('')}</div><input class="uline" id="v" inputmode="numeric" placeholder="예) 2000.01.01" value="${esc(st.date || '')}">`,
        bind: () => { const v = document.getElementById('v'); v.oninput = () => { const d = v.value.replace(/\D/g, '').slice(0, 8); v.value = [d.slice(0, 4), d.slice(4, 6), d.slice(6, 8)].filter(Boolean).join('.'); }; document.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => { st.cal = b.dataset.cal; document.querySelectorAll('[data-cal]').forEach(x => x.classList.toggle('on', x === b)); }); },
        ok: () => { const m = document.getElementById('v').value.match(/^(\d{4})\.(\d{2})\.(\d{2})$/); if (!m) return '8자리로 적어 주세요'; const [y, mo, d] = [+m[1], +m[2], +m[3]]; if (y < 1920 || y > CY || mo < 1 || mo > 12 || d < 1 || d > 31) return '날짜를 다시 확인해 주세요'; if (st.cal === 'solar' && d > new Date(y, mo, 0).getDate()) return '없는 날짜예요'; try { S.compute({ y, m: mo, d, cal: st.cal, hh: 12, mi: 0, timeUnknown: true, gender: 'F' }); } catch { return '음력·윤달에 없는 날짜예요'; } st.date = m[0]; Object.assign(st, { y, m: mo, d }); return ''; } },
      { q: '태어난 시간은요?', hint: '모르면 ‘시간 모름’을 눌러 주세요. 여섯 글자로 풀어요.', body: () => `<input class="uline" id="v" inputmode="numeric" placeholder="예) 14:30" value="${esc(st.time || '')}" ${st.unk ? 'disabled' : ''}><div class="opts" style="margin-top:18px"><button class="opt ${st.unk ? 'on' : ''}" id="unk">시간 모름</button></div>`,
        bind: () => { const v = document.getElementById('v'); v.oninput = () => { const d = v.value.replace(/\D/g, '').slice(0, 4); v.value = d.length > 2 ? d.slice(0, 2) + ':' + d.slice(2) : d; }; document.getElementById('unk').onclick = e => { st.unk = !st.unk; e.currentTarget.classList.toggle('on', st.unk); v.disabled = st.unk; }; },
        ok: () => { if (st.unk) return ''; const m = document.getElementById('v').value.match(/^(\d{2}):(\d{2})$/); if (!m || +m[1] > 23 || +m[2] > 59) return '예) 07:30 처럼 적어 주세요'; st.time = m[0]; st.hh = +m[1]; st.mi = +m[2]; return ''; } },
      { q: '태어난 곳은요?', hint: '지역을 누르면 바로 넘어가요. 태어난 곳의 경도로 실제 태양시를 계산해요.', body: () => `<div class="opts places">${REGIONS.map(k => `<button class="opt ${st.place === k ? 'on' : ''}" data-v="${k}">${k}</button>`).join('')}</div>
          <details style="margin-top:18px"><summary class="small mute" style="cursor:pointer">시·군까지 정확히 고르기</summary><select class="uline" id="pc" style="font-size:18px;margin-top:10px"><option value="">도시 선택</option>${CITIES.map(p => `<option ${st.place === p ? 'selected' : ''}>${p}</option>`).join('')}</select></details>`,
        bind: () => { const pc = document.getElementById('pc'); pc.onchange = () => { if (!pc.value) return; st.place = pc.value; document.querySelectorAll('[data-v]').forEach(x => x.classList.remove('on')); setTimeout(go, 220); }; }, pick: 'place' },
      { q: '성별은요?', hint: '대운이 흐르는 방향을 정하는 데 쓰여요.', body: () => `<div class="opts">${[['F', '여성'], ['M', '남성']].map(([k, v]) => `<button class="opt ${st.gender === k ? 'on' : ''}" data-v="${k}">${v}</button>`).join('')}</div>`, pick: 'gender' },
      rel ? { q: '어떤 사이인가요?', hint: '케미 맵에 표시돼요.', body: () => `<div class="opts">${['연인', '배우자', '가족', '친구', '동료', '썸'].map(k => `<button class="opt ${st.rel === k ? 'on' : ''}" data-v="${k}">${k}</button>`).join('')}</div>`, pick: 'rel' }
        : { q: '요즘 가장<br>마음 쓰이는 건요?', hint: '리포트에서 먼저 짚어 드려요.', body: () => `<div class="opts">${['돈', '일과 진로', '사랑', '사람 관계', '건강', '전체 흐름'].map(k => `<button class="opt ${st.interest === k ? 'on' : ''}" data-v="${k}">${k}</button>`).join('')}</div>`, pick: 'interest' },
      ...(rel || inv ? [] : [{ q: '가장 궁금한 걸<br>골라 주세요', hint: '선택이에요. 리포트 마지막 장에서 쉽게 풀어 답해 드려요.', body: () => `${qPicker()}<textarea class="field" id="v" maxlength="300" style="min-height:70px;margin-top:10px" placeholder="보기에 없으면 직접 적어도 돼요">${esc(st.concern || '')}</textarea>`, bind: () => bindPicker(document, document.getElementById('v')), ok: () => { st.concern = document.getElementById('v').value.trim(); return ''; } }])
    ];
    function draw() {
      const sp = steps[st.i];
      $app.innerHTML = `<div class="flow"><div style="display:flex;align-items:center;gap:10px"><button class="ibtn" id="bk" aria-label="뒤로">←</button><div class="bar" style="flex:1">${steps.map((_, i) => `<i class="${i <= st.i ? 'on' : ''}"></i>`).join('')}</div></div>
        <h1 class="q">${sp.q}</h1><p class="hint">${sp.hint}</p><div class="body">${sp.body()}<div class="err" id="er"></div></div>
        <button class="btn" id="nx">${st.i === steps.length - 1 ? (edit ? '고친 정보로 다시 보기' : '내 오팔 만들기') : '다음'}</button></div>`;
      document.getElementById('bk').onclick = () => { if (st.i === 0) history.back(); else { st.i--; draw(); } };
      sp.bind && sp.bind();
      if (sp.pick) document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { st[sp.pick] = b.dataset.v; document.querySelectorAll('[data-v]').forEach(x => x.classList.toggle('on', x === b)); setTimeout(go, 220); });
      const v = document.getElementById('v'); if (v && !v.disabled) { v.focus(); v.onkeydown = e => { if (e.key === 'Enter' && v.tagName === 'INPUT') go(); }; }
      document.getElementById('nx').onclick = go;
    }
    function go() {
      const sp = steps[st.i]; const e = sp.ok ? sp.ok() : (sp.pick && !st[sp.pick] ? '하나를 골라 주세요' : '');
      if (e) { document.getElementById('er').textContent = e; return; }
      if (st.i < steps.length - 1) { st.i++; draw(); return; }
      const inp = { name: st.name, y: st.y, m: st.m, d: st.d, cal: st.cal, hh: st.unk ? 12 : st.hh, mi: st.unk ? 0 : st.mi, timeUnknown: st.unk, place: st.place || '서울', gender: st.gender, interest: st.interest, concern: st.concern };
      const code = enc(inp), s = sj(code);
      if (inv) {
        const link = location.href.split('#')[0] + '#/add/' + code;
        $app.innerHTML = `<div class="flow"><h1 class="q">고마워요, ${N(s)}님.</h1><p class="hint">아래 링크를 ${esc(inviter)}님께 보내 주면 두 사람의 궁합이 케미 맵에 그려져요.</p>
          <div class="body"><div class="card" style="word-break:break-all;font-size:12px">${esc(link)}</div><div class="cover" style="padding-top:20px"><div><p class="eyebrow">${ilju(s)}일주</p><p class="h3">${S.DM[s.dm].img}</p></div></div></div>
          <button class="btn seal-b" id="sh">링크 보내기</button><a class="btn line" href="#/begin" style="margin-top:8px">나도 오팔 만들기</a></div>`;
        document.getElementById('sh').onclick = () => share('OPAL 케미 초대', link);
        return;
      }
      if (edit && editP) { LS.set('profiles', profiles().filter(p => p.code !== editP.code)); moveUnl(editP.code, code); addProfile(code, true, '나'); toast('정보를 고쳤어요'); location.hash = '#/me'; return; }
      addProfile(code, !rel, rel ? st.rel : '나');
      const ov = document.createElement('div'); ov.className = 'ink-reveal';
      ov.innerHTML = `<div class="blot"></div><div class="msg"><p class="eyebrow" style="color:#e8b9a8">${ilju(s)}일주 · ${S.EL_HAN[s.dmEl]}</p><p class="display" style="font-size:30px;margin-top:12px">${N(s)}${jo(s.name, '은', '는')}<br>${S.DM[s.dm].img}.</p></div>`;
      document.body.appendChild(ov);
      setTimeout(() => { ov.remove(); location.hash = rel ? '#/people' : '#/me'; }, 3000);
    }
    draw();
  }

  /* ── 리포트 (무료) ── */
  function ptable(s) {
    const order = [3, 2, 1, 0];
    const cell = (c, part, i) => c.hidden ? `<div class="c" style="--el:var(--line)"><div class="hz">·</div><div class="k">모름</div></div>` :
      `<div class="c ${i === 2 && part === 'gan' ? 'me' : ''}" style="--el:${EC[c[part].el]}"><div class="hz">${c[part].ch}</div><div class="k">${c[part].ko} · ${S.EL[c[part].el]}</div><div class="t">${c[part].ten === '일간' ? '나' : TEN_PLAIN[c[part].ten]}</div></div>`;
    const tot = s.elCount.reduce((a, b) => a + b, 0) || 1;
    return `<div class="ptable">${order.map(i => `<div class="cap">${['년주', '월주', '일주', '시주'][i]}</div>`).join('')}${order.map(i => cell(s.cols[i], 'gan', i)).join('')}${order.map(i => cell(s.cols[i], 'zhi', i)).join('')}</div>
      <div style="margin-top:18px">${s.elCount.map((v, i) => `<div class="elrow" style="--el:${EC[i]}"><b>${S.EL[i]}</b><span class="t"><i style="width:${v / tot * 100}%"></i></span><em>${v}</em></div>`).join('')}</div>
      <p class="small mute" style="margin-top:12px">${s.solarStr} ${s.input.timeUnknown ? '· 시간 모름' : `${String(s.input.hh).padStart(2, '0')}:${String(s.input.mi).padStart(2, '0')}`}${s.input.cal !== 'solar' ? ' · 음력 입력' : ''} · ${esc(s.place)} 출생${s.input.timeUnknown ? '' : s.tmode === 'std' ? ` · 일반 만세력 기준 시각 ${s.solarClock}` : ` · 태어난 곳 기준 실제 시각 ${s.solarClock}`} · 대운 ${s.dws}세 시작</p>${s.altHour ? `<div class="card" style="margin-top:10px;font-size:14px;line-height:1.7"><b>태어난 시가 경계에 걸려 있어요.</b><br>${s.tmode === 'std' ? '출생지 진태양시' : '일반 만세력(표준시 -30분)'} 기준으로는 ${S.ko(s.altHour.time)}시(${s.altHour.time})${s.altHour.day !== s.pillars[2] ? `, 일주 ${S.ko(s.altHour.day)}` : ''}가 돼요. 다른 곳에서 본 사주와 다르면 바꿔 보세요.<br><button class="btn line sm" data-tmode="${s.altHour.mode}" style="margin-top:8px">${s.altHour.mode === 'std' ? '일반 만세력 기준으로 보기' : '출생지 진태양시로 보기'}</button></div>` : ''}`;
  }
  function verdict(text, soft, label) {
    return `<div class="verdict ${soft ? 'open' : ''}"><span class="lb">${label || (soft ? '다정 모드' : '솔직 모드')}</span><p>${text}</p>${soft ? '' : `<div class="cover-ink" data-open><span>탭해서 확인하기</span><small>솔직 모드 한마디</small></div>`}</div>`;
  }
  const bindVerdict = () => $app.querySelectorAll('[data-open]').forEach(b => b.onclick = () => b.parentElement.classList.add('open'));
  function nature(s) {
    const D = S.DM[s.dm], G = S.GROUP_TXT, most = groupTop(s)[0][1], none = s.groupCount.map((v, i) => v ? -1 : i).filter(i => i >= 0), soft = brush() === 'soft';
    let t = `${N(s)}${jo(s.name, '은', '는')} ${D.body}\n\n`;
    t += `가장 많은 건 ‘${GRP[most]}’ 기운이에요. ${G[most].many}`;
    if (none.length) t += `\n\n‘${none.map(i => GRP[i]).join(', ')}’ 기운은 비어 있어요. ${G[none[0]].none}`;
    t += `\n\n전체적으로 ${STR_PLAIN[s.strengthLv]}이에요. 나에게 필요한 기운은 ${S.EL[s.yong]}(${S.EL_HAN[s.yong]})이고, 이 기운이 들어오는 해에 일이 잘 풀려요.`;
    const g = none.length ? none[0] : most;
    const rx = (soft ? G[g].heal : G[g].spicy) + ' ' + (s.strong ? `넘치는 힘은 밖으로 써야 결실이 돼요. 권하는 습관: ${S.ELI[s.yong].act}.` : `혼자 버티기보다 기댈 곳을 만드세요. 권하는 습관: ${S.ELI[s.yong].act}.`);
    return { t, rx };
  }
  const LINES = [['total', '전체', 'var(--text)'], ['money', '돈', 'var(--wood)'], ['love', '사랑', 'var(--fire)'], ['work', '일', 'var(--water)'], ['people', '사람', 'var(--earth)']];
  function graph(s, sel) {
    const W = 360, H = 170, P = 14, n = s.daeun.length, st = (W - 2 * P) / (n - 1), x = i => P + i * st, y = v => H - 22 - v / 100 * (H - 36);
    const lines = LINES.filter(([k]) => sel.on[k]).map(([k, , c]) => `<polyline fill="none" stroke="${c}" stroke-width="${k === 'total' ? 2.6 : 1.3}" ${k === 'total' ? '' : 'stroke-dasharray="4 3"'} points="${s.daeun.map((d, i) => `${x(i)},${y(d[k])}`).join(' ')}"/>`).join('');
    const hit = s.daeun.map((d, i) => `<rect data-seg="${i}" x="${x(i) - st / 2}" y="0" width="${st}" height="${H - 20}" fill="${i === sel.idx ? 'rgba(183,55,42,.07)' : 'transparent'}" style="cursor:pointer"/>`).join('');
    const grid = [25, 50, 75].map(v => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width=".6"/>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="인생의 계절 그래프">${grid}${hit}${lines}${s.curIdx >= 0 ? `<circle cx="${x(s.curIdx)}" cy="${y(s.daeun[s.curIdx].total)}" r="5" fill="var(--fire)"/><text x="${x(s.curIdx)}" y="${y(s.daeun[s.curIdx].total) - 10}" font-size="10" text-anchor="middle" fill="var(--fire)" font-weight="700">지금</text>` : ''}${s.daeun.map((d, i) => `<text x="${x(i)}" y="${H - 5}" font-size="10" text-anchor="middle" fill="${i === s.curIdx ? 'var(--fire)' : 'var(--mute)'}">${d.startAge}</text>`).join('')}</svg>`;
  }
  function seasons(s, locked) {
    return `<div class="card flat" id="sz" style="padding:0;border:0"><div class="toggles">${LINES.map(([k, n, c]) => `<label><input type="checkbox" data-k="${k}" checked hidden><i style="background:${c}"></i>${n}</label>`).join('')}</div><div class="chart" id="gr"></div>
      <div class="decades" id="dc">${s.daeun.map((d, i) => `<button data-i="${i}" class="${i === s.curIdx ? 'now' : ''}"><small>${d.startAge}~${d.endAge}세</small><b>${d.ko}</b><em>${SEASON[d.label][0]} · ${d.label}</em></button>`).join('')}</div><p class="prose" id="dt" style="font-size:15px;margin-top:14px"></p></div>`;
  }
  function bindSeasons(s, locked) {
    const root = document.getElementById('sz'); if (!root) return;
    const sel = { idx: Math.max(0, s.curIdx), on: Object.fromEntries(LINES.map(([k]) => [k, true])) };
    const draw = sc => {
      root.querySelector('#gr').innerHTML = graph(s, sel);
      root.querySelectorAll('[data-seg]').forEach(r => r.onclick = () => { sel.idx = +r.dataset.seg; draw(1); });
      root.querySelectorAll('#dc button').forEach(b => b.classList.toggle('sel', +b.dataset.i === sel.idx));
      if (sc) { const b = root.querySelector(`#dc [data-i="${sel.idx}"]`); b.parentNode.scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); }
      const d = s.daeun[sel.idx], r = LINES.slice(1).map(([k, n]) => [d[k], n]).sort((a, b) => b[0] - a[0]);
      const t = decadeText(s, d);
      root.querySelector('#dt').innerHTML = locked && sel.idx !== s.curIdx ? lockBox(`<p>${t}</p>`, '다른 시기 풀이 보기') : t;
      root.querySelectorAll('#dt [data-buy]').forEach(b => b.onclick = () => buy('report:' + s.key, 'report', () => me(s.code)));
    };
    root.querySelectorAll('[data-k]').forEach(c => c.parentElement.onclick = e => { e.preventDefault(); c.checked = !c.checked; c.parentElement.style.opacity = c.checked ? 1 : .35; sel.on[c.dataset.k] = c.checked; draw(); });
    root.querySelectorAll('#dc button').forEach(b => b.onclick = () => { sel.idx = +b.dataset.i; draw(1); });
    draw(1);
  }
  const AREA_KO = { money: '돈', love: '사랑', work: '일', people: '사람' };
  function decadeText(s, d) {
    const st = S.tenGod(s.dm, S.ganIdx(d.gz[0])), bt = S.tenGod(s.dm, S.JIJANG[S.zhiIdx(d.gz[1])][0][0]);
    const ar = ['money', 'love', 'work', 'people'].sort((a, b) => d[b] - d[a]), hi = ar[0], lo = ar[3];
    const YOUTH = ['친구들과 어울리고 겨루면서 자존심과 독립심이 자란 시기예요.', '재능과 끼가 드러나고 하고 싶은 게 많았던 시기예요.', '현실 감각이 일찍 생기고 활동적으로 지낸 시기예요.', '규칙과 책임을 일찍 배우거나 부담을 느끼기 쉬웠던 시기예요.', '공부와 배움, 가족의 보살핌이 중심이었던 시기예요.'];
    if (d.startAge + 5 < 20) return `${d.startAge}~${d.endAge}세(${d.startYear}~${d.endYear}년)는 ${S.AGE_STAGE(d.startAge + 5)}이자 인생의 ${SEASON[d.label][0]}, ‘${d.label}’ 시기예요. ${YOUTH[S.TEN.indexOf(st) >> 1]} ${d.total >= 58 ? '전체적으로 순탄하게 자란 편이에요.' : d.total < 43 ? '마음고생이 있었더라도 그 경험이 지금의 단단함이 됐어요.' : '크게 기복 없이 지나간 시기예요.'}`;
    return `${d.startAge}~${d.endAge}세(${d.startYear}~${d.endYear}년)는 ${S.AGE_STAGE(d.startAge + 5)}이자 인생의 ${SEASON[d.label][0]}, ‘${d.label}’ 시기예요. ${S.DAEUN_STEM[st]} ${S.DAEUN_BRANCH[bt]} 네 분야 중에서는 ${S.AREA_HI[hi]} ${S.AREA_LO[lo]}`;
  }
  function yearText(s, y) {
    const g = S.yearGZ(y), t = S.tenGod(s.dm, S.ganIdx(g[0])), clash = (S.zhiIdx(g[1]) + 6) % 12 === S.zhiIdx(s.pillars[2][1]);
    const ag = S.AGEGRP(y - s.birthYear + 1), ev = ag === 'teen' ? S.YEAR_EVENT_TEEN : ag === 'senior' ? S.YEAR_EVENT_SENIOR : S.YEAR_EVENT;
    return `${ev[t]}${clash ? (ag === 'teen' ? ' 또 이 해는 태어난 날과 부딪히는 해라 이사, 전학, 친구 관계 변화 같은 큰 변동이 있었을 가능성이 커요.' : ag === 'senior' ? ' 또 이 해는 태어난 날과 부딪히는 해라 이사, 건강, 가족 일로 큰 변동이 있었을 가능성이 커요.' : ' 또 이 해는 태어난 날과 부딪히는 해라 이사, 이별, 직장 변화 같은 큰 변동이 있었을 가능성이 커요.') : ''}`;
  }
  function pastYears(s, locked) {
    if (s.curIdx < 0) return '<p class="lead">아직 첫 대운이 시작되기 전이에요.</p>';
    const ys = []; for (let y = Math.max(s.birthYear + 1, CY - 10); y < CY; y++) ys.push([y, s.ys(y).total]);
    const so = ys.slice().sort((a, b) => b[1] - a[1]), cur = s.daeun[s.curIdx], prev = s.daeun[s.curIdx - 1];
    const best = so[0], worst = so[so.length - 1];
    let t = prev ? `${prev.startAge}~${prev.endAge}세에는 ‘${meaning(s, prev)}’에 힘이 실렸고, ` : '';
    t += `${cur.startYear}년부터는 ‘${meaning(s, cur)}’로 삶의 중심이 옮겨 왔어요. 지금은 이 10년의 ${s.age - cur.startAge + 1}년째예요.`;
    const item = ([y, v]) => `<div class="yrow ${v >= 62 ? 'g' : v <= 38 ? 'b' : ''}"><p class="yrow-h">${y}년 · ${y - s.birthYear + 1}세 <span>${v >= 62 ? '순풍' : v <= 38 ? '맞바람' : '보통'} ${v}점</span></p><p>${yearText(s, y)}</p></div>`;
    const rest = ys.slice().reverse().filter(x => x[0] !== best[0]);
    return `<div class="yrs">${ys.slice(-10).map(([y, v]) => `<div class="yr ${v >= 62 ? 'g' : v <= 38 ? 'b' : ''}"><b>${y}</b>${y - s.birthYear + 1}세</div>`).join('')}</div>
      <div class="tags" style="margin-top:10px"><span class="tag f">순풍</span><span class="tag s">맞바람</span><span class="tag">보통</span></div>
      <p class="prose" style="margin-top:16px">${t}\n지난 10년 중 가장 순탄했던 해는 <b>${best[0]}년</b>, 가장 힘들었던 해는 <b>${worst[0]}년</b>이에요.</p>
      <h3 class="sub">해마다 있었을 일</h3>${item(best)}${locked ? lockBox(rest.map(item).join(''), `나머지 ${rest.length}년 풀이 보기`) : rest.map(item).join('')}`;
  }


  /* ── 세분화 분석 + 통계 ── */
  const ST = window.OPAL_STATS || null;
  const pct = (v, n) => Math.max(0.1, Math.round(v / n * 1000) / 10);
  function ratioRank(r) { // 표본 분포 분위점으로 '상위 몇 %' 추정
    const q = [[0, 0], [0.191, 10], [0.316, 30], [0.405, 50], [0.495, 70], [0.627, 90], [1, 100]];
    for (let i = 1; i < q.length; i++) if (r <= q[i][0]) { const [a, pa] = q[i - 1], [b, pb] = q[i]; return Math.round(pa + (r - a) / (b - a) * (pb - pa)); }
    return 99;
  }
  function radar(vals, labels) {
    const W = 260, C = 130, R = 82, mx = Math.max(...vals, 1), pt = (k, r) => [C + r * Math.cos((-90 + 72 * k) * Math.PI / 180), C + r * Math.sin((-90 + 72 * k) * Math.PI / 180)];
    const poly = f => [0, 1, 2, 3, 4].map(k => pt(k, f(k)).map(v => v.toFixed(1)).join(',')).join(' ');
    return `<svg class="radar" viewBox="0 0 ${W} ${W}" role="img" aria-label="다섯 갈래 기운 그래프">${[1, .66, .33].map(g => `<polygon points="${poly(() => R * g)}" fill="none" stroke="var(--line)" stroke-width="1"/>`).join('')}${[0, 1, 2, 3, 4].map(k => { const [x, y] = pt(k, R); return `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" stroke="var(--line)"/>`; }).join('')}
      <polygon points="${poly(k => R * Math.max(.08, vals[k] / mx))}" fill="color-mix(in srgb,var(--fire) 35%,transparent)" stroke="var(--fire)" stroke-width="2"/>
      ${labels.map((l, k) => { const [x, y] = pt(k, R + 24); return `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--text)">${l}</text><text x="${x}" y="${y + 19}" text-anchor="middle" font-size="11" fill="var(--sub)">${vals[k]}%</text>`; }).join('')}</svg>`;
  }
  const split = (p, a, b, color) => `<div class="split"><i style="width:${Math.max(p, 6)}%;background:${color || 'var(--fire)'}"></i></div><div class="split-l"><span><b style="color:${color || 'var(--fire)'}">■</b> ${a} ${p}%</span><span>${b} ${100 - p}%</span></div>`;
  function statItems(s) {
    if (!ST) return [];
    const it = [], n = ST.n, P = v => pct(v, n), nm = N(s);
    const pos = ratioRank(s.ratio), rk = Math.min(99, Math.max(1, 100 - pos)), help = Math.round(s.ratio * 100);
    it.push({ big: `상위 ${rk}%`, kicker: '나를 돕는 기운', title: `나를 돕는 기운이 ${help}%로, 100명 중 ${rk}번째로 많아요`,
      viz: split(help, '나를 돕는 기운', '나머지 기운'),
      text: `‘나를 돕는 기운’은 나와 같은 기운과 나를 키워 주는 기운을 합친 거예요. 이 비율이 높을수록 주관이 뚜렷하고 혼자서도 밀고 나가는 힘이 세요. 같은 방식으로 계산한 사람 100명을 이 비율이 높은 순서로 세우면 ${nm}님은 ${rk}번째예요. ${rk <= 30 ? '남의 말에 쉽게 흔들리지 않는 대신, 고집이 세다는 말을 들을 수 있어요. 힘을 쏟을 큰 목표를 정해 두면 이 기운이 그대로 성과로 바뀌어요.' : rk >= 70 ? '주변의 도움을 잘 받아들이는 유연함이 장점이에요. 혼자 버티기보다 좋은 사람, 좋은 환경을 고르는 게 운을 키우는 방법이에요.' : '어느 한쪽으로 치우치지 않아 상황에 맞게 힘을 조절할 수 있어요. 좋은 때를 골라 움직이는 게 중요해요.'}` });
    if (!s.input.timeUnknown) { const c = ST.pat[s.elCount.join('')] || 1, p = P(c), mxv = Math.max(...s.elCount, 1), hi = s.elCount.indexOf(mxv), lo = s.elCount.indexOf(Math.min(...s.elCount));
      it.push({ big: p < 1 ? `1,000명 중 ${Math.max(1, Math.round(c / n * 1000))}명` : `100명 중 ${Math.round(c / n * 100)}명`, kicker: '다섯 기운의 구성', title: p < 1 ? '아주 드문 기운 조합이에요' : p < 3 ? '흔하지 않은 기운 조합이에요' : '비교적 흔한 기운 조합이에요',
        viz: `<div class="minibars">${s.elCount.map((v, i) => `<div><i style="height:${v / mxv * 100}%;background:${EC[i]}"></i><b>${v}</b><span>${S.EL[i]}</span></div>`).join('')}</div>`,
        text: `여덟 글자를 다섯 기운으로 나누면 목 ${s.elCount[0]}, 화 ${s.elCount[1]}, 토 ${s.elCount[2]}, 금 ${s.elCount[3]}, 수 ${s.elCount[4]}개예요. 가장 많은 ${S.EL[hi]} 기운은 ${S.EL_ROLE[hi]}이라, 이 힘을 자주 쓰며 살아요. 가장 적은 ${S.EL[lo]} 기운은 ${S.EL_ROLE[lo]}이라, 의식해서 채워 주면 좋아요. 이 조합 그대로인 사람은 ${p < 1 ? '1,000명 중 ' + Math.max(1, Math.round(c / n * 1000)) + '명' : '100명 중 ' + Math.round(c / n * 100) + '명'} 정도예요.` }); }
    s.elCount.forEach((v, i) => { if (!v) { const k = Math.round(ST.miss[i] / n * 100); it.push({ big: `${k}%`, kicker: '비어 있는 기운', title: `여덟 글자에 ${S.EL[i]}(${S.EL_HAN[i]}) 기운이 하나도 없어요`, viz: split(k, `${S.EL[i]}${jo(S.EL[i], '이', '가')} 없는 사람`, '있는 사람', EC[i]), text: `이렇게 ${S.EL[i]} 기운이 없는 사람은 100명 중 ${k}명 정도예요. ${S.EL_NONE_LONG[i]}` }); } });
    const tops = s.tenTop.slice(0, 1), tp = tops[0], tot = S.TEN.reduce((a, t) => a + s.tenPow[t], 0), top3 = S.TEN.map(t => [t, Math.round(s.tenPow[t] / tot * 100)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    it.push({ big: `100명 중 ${Math.round((ST.top[tp] || 1) / n * 100)}명`, kicker: '가장 강한 성향', title: `‘${TEN_PLAIN[tp]}’ 성향이 가장 센 사람이에요`,
      viz: `<div class="hb">${top3.map(([t, v], i) => `<div class="${i ? '' : 'me'}"><span>${TEN_PLAIN[t]}</span><i><em style="width:${v / top3[0][1] * 100}%"></em></i><b>${v}%</b></div>`).join('')}</div><p class="dots-l">내 사주 안에서 가장 센 성향 세 가지</p>`,
      text: `${S.TEN_MEAN[tp]} ${S.TEN_LIFE[tp]}` });
    const gp = [0, 0, 0, 0, 0]; S.TEN.forEach((t, i) => gp[i >> 1] += s.tenPow[t]); const gpp = gp.map(v => Math.round(v / tot * 100));
    it.push({ big: `100명 중 ${Math.round((ST.gyeok[s.gyeok] || 1) / n * 100)}명`, kicker: '사주 타입', title: TYPE[s.gyeok], viz: radar(gpp, GRP), text: S.GYEOK_LONG[s.gyeok] });
    s.sinsal.forEach(x => { const c = ST.sinsal[x.name]; if (c && c / n < 0.4) it.push({ big: `100명 중 ${Math.round(c / n * 100)}명`, kicker: '타고난 별', title: x.name, viz: '', text: S.SINSAL_DESC[x.name] || x.desc }); });
    return it;
  }
  const TEN_ORDER = () => S.TEN;
  const dots = (k, color) => `<div class="dots" aria-label="100명 중 ${k}명">${Array.from({ length: 100 }, (_, i) => `<i${i < k ? ` style="background:${color}"` : ''}></i>`).join('')}</div><p class="dots-l">100명 중 ${Math.max(k, 0)}명</p>`;
  const hbars = (rows, mine) => { const mx = Math.max(...rows.map(r => r[1]), 1); return `<div class="hbars">${rows.map(([t, v]) => `<div class="${t === mine ? 'me' : ''}"><span>${t}</span><i><em style="width:${v / mx * 100}%"></em></i><b>${v}%</b></div>`).join('')}</div>`; };
  function statCard(s, locked, onlyFirst) {
    const it = statItems(s); if (!it.length) return '';
    const row = x => `<div class="stat"><div class="stat-hd"><span class="stat-k">${x.kicker}</span><span class="stat-big">${x.big}</span></div><h3 class="stat-t">${x.title}</h3>${x.viz || ''}${x.text ? `<p class="stat-p">${x.text}</p>` : ''}</div>`;
    return `<div class="stats">${row(it[0])}${onlyFirst ? '' : locked ? lockBox(it.slice(1).map(row).join(''), `비교 항목 ${it.length - 1}개 더 보기`) : it.slice(1).map(row).join('')}</div>`;
  }
  // 잠긴 영역은 실제 문장 대신 같은 길이의 뒤섞인 글자를 넣어 개발자도구로도 읽을 수 없게 함
  const HG = '가나다라마바사아자차카타파하고노도로모보소오조초코토포호그느드르므브스으즈츠크트프흐기니디리미비시이지치키티피히';
  const scramble = html => html.replace(/>([^<]+)</g, (m, t) => '>' + t.replace(/[가-힣]/g, () => HG[Math.floor(Math.random() * HG.length)]).replace(/\d/g, () => Math.floor(Math.random() * 10)) + '<');
  function lockBox(html, label) {
    return `<div class="lockbox"><div class="blur" aria-hidden="true">${scramble('>' + html + '<').slice(1, -1)}</div><button class="lockcta" data-buy><b>${label || '풀 리포트에서 이어 보기'}</b><small>모든 리포트 ${won(INK_WON)}</small></button></div>`;
  }
  const TEN_PLAIN = { 비견: '동료', 겁재: '경쟁', 식신: '재능', 상관: '표현', 편재: '사업', 정재: '월급', 편관: '도전', 정관: '직장', 편인: '아이디어', 정인: '도움' };
  const GRP = ['나·동료', '재능·표현', '돈', '일·책임', '배움·도움'];
  const STR_PLAIN = ['힘이 많이 약한 편', '힘이 약한 편', '균형 잡힌 편', '힘이 센 편', '힘이 아주 센 편'];
  const TYPE = { 건록격: '자수성가형', 양인격: '승부사형', 식신격: '장인형', 상관격: '아이디어형', 편재격: '사업가형', 정재격: '살림꾼형', 편관격: '해결사형', 정관격: '조직형', 편인격: '기획자형', 정인격: '학자형' };
  const core = t => `<p class="core">${t}</p>`;
  function deep(s) {
    const order = [3, 2, 1, 0], Y = S.ELI[s.yong];
    const need = s.yongWhy === '조후' ? (s.season === 1 ? '더운 여름에 태어나 열을 식혀 줄 기운이 필요해요.' : '추운 겨울에 태어나 몸과 마음을 데워 줄 기운이 필요해요.') : (s.strong ? '넘치는 힘을 밖으로 풀어 줄 기운이 필요해요.' : '나를 받쳐 줄 기운이 필요해요.');
    const big = s.elPct.findIndex(v => v >= 35), none = s.elCount.findIndex(v => v === 0);
    const warn = big >= 0 ? S.EL_MANY[big] : none >= 0 ? S.EL_NONE[none] : '크게 치우친 기운이 없어요. 균형이 좋은 사주예요.';
    const pctRow = s.elPct.map((v, i) => `<div class="elrow" style="--el:${EC[i]}"><b>${S.EL[i]}</b><span class="t"><i style="width:${v}%"></i></span><em>${v}%</em></div>`).join('');
    const jjTable = `<div class="ptable" style="margin-top:6px">${order.map(i => `<div class="cap">${['년', '월', '일', '시'][i]}</div>`).join('')}${order.map(i => { const c = s.cols[i]; return c.hidden ? '<div class="c" style="--el:var(--line)"><div class="k">모름</div></div>' : `<div class="c" style="--el:${EC[c.zhi.el]}"><div class="k" style="font-size:12px;line-height:1.5">${c.zhi.jj.map(h => `${h.ch} ${h.ten}`).join('<br>')}</div><div class="t">${c.zhi.stage}</div></div>`; }).join('')}</div>`;
    return `<ul class="pts">
        <li><b>힘의 균형 · ${STR_PLAIN[s.strengthLv]}</b>${S.STRENGTH_TXT[s.strengthLv]}</li>
        <li><b>필요한 기운 · ${S.EL[s.yong]}(${S.EL_HAN[s.yong]})</b>${need} ${Y.color} 색, ${Y.act} 같은 습관이 도움이 돼요.</li>
        <li><b>조심할 점</b>${warn}</li>
      </ul>
      <div class="card"><p class="cap2">다섯 기운의 실제 비율</p>${pctRow}</div>
      <details class="pro"><summary>명리 용어로 자세히 보기</summary>
        <p>격국 ${s.gyeok} · ${s.strength}(도움 기운 ${Math.round(s.ratio * 100)}%) · 용신 ${S.EL[s.yong]}(${s.yongWhy}) · 일지 12운성 ${s.cols[2].zhi.stage} · 대표 십신 ${s.tenTop.join(', ')}</p>${jjTable}<p class="small mute" style="margin-top:6px">칸 위: 지장간과 십신, 칸 아래: 12운성</p></details>`;
  }

  const CH = [['타고난 결', '나의 무기, 타입, 필요한 기운, 통계'], ['올해와 내년', '점수와 좋은 달, 조심할 달'], ['돈의 길', '재물 그릇, 돈이 트이는 해, 새는 곳'], ['일의 길', '맞는 일, 움직일 해와 지킬 해'], ['사랑의 결', '연애의 모양과 인연의 달'], ['몸과 건강', '약한 곳과 생활 습관'], ['인생의 계절', '10년 단위로 보는 인생 흐름'], ['운을 여는 습관', '색·방향·숫자·습관'], ['Q&A', '남긴 질문의 답장 + 추가 질문 2회']];

  function me(code) {
    if (!code) { const m = mainP(); if (!m) { location.hash = '#/begin'; return; } code = m.code; }
    let s; try { s = sj(code); } catch { $app.innerHTML = top() + `<div class="page"><p class="lead" style="margin-top:40px">오팔을 읽을 수 없어요.</p><a class="btn" href="#/begin" style="margin-top:16px">다시 쓰기</a></div>`; bindTop(''); return; }
    const D = S.DM[s.dm], soft = brush() === 'soft', open = unl('report:' + s.key), nt = nature(s), c = chapters(s);
    const paras = nt.t.split('\n\n');
    $app.innerHTML = top('리포트') + `<div class="page">
      <div class="cover"><div><p class="eyebrow">${ilju(s)}일주 · ${S.EL_HAN[s.dmEl]} · ${s.input.gender === 'M' ? '남' : '여'}</p><h1 class="who" style="margin-top:6px">${N(s)}의 오팔</h1><p class="lead small" style="margin-top:4px">${D.img}</p>${mainP() && mainP().code === code ? '<a class="small mute" href="#/begin/edit" style="display:inline-block;margin-top:8px;text-decoration:underline">이름·생일 정보 수정</a>' : ''}</div><span class="seal stamp">${s.pillars[2]}</span></div>
      <div class="brush" style="margin-top:18px">${[['straight', '😎 솔직 모드'], ['soft', '🫶 다정 모드']].map(([k, v]) => `<button data-brush="${k}" class="${brush() === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">여덟 글자</h2></div>${ptable(s)}</section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">타고난 결</h2></div>
        <div class="tags">${D.strong.map(x => `<span class="tag f">${x}</span>`).join('')}${D.weak.map(x => `<span class="tag s">${x}</span>`).join('')}</div>
        ${verdict(soft ? D.heal : D.spicy, soft)}<p class="prose" style="margin-top:22px">${paras[0]}\n\n${paras[1] || ''}</p>${open ? `<p class="prose">${paras.slice(2).join('\n\n')}</p><div class="note-rx"><b>처방</b>${nt.rx}</div>` : lockBox(`<p class="prose">${paras.slice(2).join('\n\n')}</p><div class="note-rx"><b>처방</b>${nt.rx}</div>`, '나머지 풀이와 처방 보기')}
        <h3 class="sub">통계로 본 나</h3>${statCard(s, false, true)}</section>
      <section class="sec"><div class="sec-head"><span class="no">03</span><h2 class="h2">인생의 계절</h2></div><p class="lead small" style="margin-bottom:12px">사주는 10년마다 인생의 계절이 바뀌어요. ${N(s)}님의 계절은 ${s.dws % 10}${[0, 3, 6].includes(s.dws % 10) ? '으로' : '로'} 끝나는 나이마다 바뀌어요. 아래 칸을 누르면 그 시기의 풀이가 나와요.</p>${seasons(s, !open)}</section>
      <section class="sec"><div class="sec-head"><span class="no">04</span><h2 class="h2">지나온 해</h2></div>${pastYears(s, !open)}</section>
      <div class="full-head"><p class="eyebrow">FULL REPORT</p><h2 class="h2" style="margin-top:6px">풀 리포트 9장</h2><p class="lead small" style="margin-top:4px">${open ? '모든 장이 열려 있어요.' : `아래 내용은 결제 후 모두 읽을 수 있어요. 모든 리포트 ${won(INK_WON)}`}</p></div>
      ${c.map((b, i) => `<section class="sec" id="c${i + 1}"><div class="sec-head"><span class="no">${NUMHZ[i]}</span><h2 class="h2">${CH[i][0]}</h2></div>${open ? b : lockBox(b, `‘${CH[i][0]}’ 전체 읽기`)}</section>`).join('')}
      ${open ? `<a class="btn line" href="#/full/${code}?ch=9" style="margin-top:12px">추가 질문하러 가기 (2회)</a>` : ''}
      <div class="grid2" style="margin-top:18px"><a class="btn line sm" href="#/newyear/${code}">${CY + 1} 신년 리포트</a><a class="btn line sm" href="#/people">케미 맵 보기</a></div>
    </div>
    ${open ? '' : `<div class="sticky-buy"><div><small>풀 리포트 9장 · 추가 질문 2회</small><b>${won(PRODUCT.report.ink * INK_WON)}</b></div><button class="btn" data-buy>전체 열기</button></div>`}` + nav('#/me');
    bindTop(`${s.name}의 오팔`); bindVerdict(); bindSeasons(s, !open);
    $app.querySelectorAll('[data-brush]').forEach(b => b.onclick = () => { LS.set('brush', b.dataset.brush); const y = scrollY; me(code); scrollTo(0, y); });
    $app.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => buy('report:' + s.key, 'report', () => { const y = scrollY; me(code); scrollTo(0, y); }));
  }


  /* ── 풀 리포트 ── */
  /* ── 질문과 답장 (보기 선택 + 직접 쓰기) ── */
  const QS = [
    ['money', 'm1', '올해 남은 기간과 내년, 돈을 벌려면 뭘 해야 할까요?'], ['money', 'm2', '투자(주식·코인·부동산)를 해도 될 시기인가요?'], ['money', 'm3', '돈이 자꾸 새는 이유가 뭘까요?'],
    ['work', 'w1', '이직이나 퇴사, 언제가 좋을까요?'], ['work', 'w2', '나에게 맞는 일은 뭘까요?'], ['work', 'w3', '창업이나 부업을 해도 될까요?'], ['work', 'w4', '시험·자격증 운은 어떤가요?'],
    ['love', 'l1', '언제쯤 좋은 인연을 만날까요?'], ['love', 'l2', '지금 만나는 사람과 잘 될까요?'], ['love', 'l3', '고백이나 연락, 언제 하면 좋을까요?'],
    ['people', 'p1', '요즘 사람 관계가 힘든 이유는 뭘까요?'], ['health', 'h1', '건강에서 조심할 부분은 뭘까요?'],
    ['total', 't1', '올해와 내년 전체 흐름은 어때요?'], ['total', 't2', '이사나 큰 결정, 언제가 좋을까요?']
  ];
  const QTOPIC = { money: '돈', work: '일', love: '사랑', people: '사람', health: '건강', total: '전체' };
  function qPicker(selId) {
    const groups = ['money', 'work', 'love', 'people', 'health', 'total'];
    return `<div class="qpick">${groups.map(g => `<p class="qpick-h">${QTOPIC[g]}</p><div class="qpick-r">${QS.filter(x => x[0] === g).map(x => `<button type="button" class="qchip" data-q="${esc(x[2])}">${x[2]}</button>`).join('')}</div>`).join('')}</div>`;
  }
  function bindPicker(root, field) { root.querySelectorAll('.qchip').forEach(b => b.onclick = () => { root.querySelectorAll('.qchip').forEach(x => x.classList.toggle('on', x === b)); field.value = b.dataset.q; }); }
  function classifyQ(q) {
    const hit = QS.find(x => x[2] === q); if (hit) return hit[1];
    if (/투자|주식|코인|부동산|청약/.test(q)) return 'm2'; if (/새|빚|지출|낭비|모으/.test(q)) return 'm3'; if (/돈|재물|수입|월급|부자|벌/.test(q)) return 'm1';
    if (/창업|부업|사업|장사/.test(q)) return 'w3'; if (/시험|합격|자격|공부|수능|면접/.test(q)) return 'w4'; if (/이직|퇴사|취업|회사|직장/.test(q)) return 'w1'; if (/적성|진로|직업|일/.test(q)) return 'w2';
    if (/고백|연락|썸/.test(q)) return 'l3'; if (/남친|여친|애인|재회|만나는|결혼/.test(q)) return 'l2'; if (/연애|인연|사랑|소개/.test(q)) return 'l1';
    if (/사람|친구|가족|관계|동료|상사/.test(q)) return 'p1'; if (/건강|아프|병|몸|다이어트/.test(q)) return 'h1'; if (/이사|결정|계약|날짜|이동/.test(q)) return 't2';
    return 't1';
  }
  const YEAR_TEN = { 비견: '나와 비슷한 사람들이 모여드는 해예요. 협업 기회도, 경쟁도 함께 늘어요.', 겁재: '경쟁이 치열해지고 돈이 나가기 쉬운 해예요. 내 몫을 지키는 게 중요해요.', 식신: '꾸준히 만들어 온 것이 결과로 나오는 해예요. 손으로 하는 일, 만드는 일에 힘이 붙어요.', 상관: '아이디어와 말솜씨가 빛나는 해예요. 새로운 시도는 좋지만 윗사람과 부딪히기 쉬워요.', 편재: '큰돈이 오가고 사업 기회가 생기는 해예요. 버는 만큼 쓰기도 쉬워요.', 정재: '월급·고정 수입처럼 안정적인 돈이 탄탄해지는 해예요.', 편관: '책임과 부담이 커지지만 그만큼 성장하는 해예요. 무리하면 지치기 쉬워요.', 정관: '직장·승진·명예처럼 인정받는 일이 생기는 해예요.', 편인: '혼자 공부하고 기획하기 좋은 해예요. 전문성을 쌓으면 나중에 돈이 돼요.', 정인: '도움을 받고 문서·계약·자격증 운이 따르는 해예요.' };
  const YEAR_TEN_TEEN = { 비견: '스스로 목표를 세우고 독립심이 커지는 해예요. 친구가 많아지고 자기주장도 강해져요.', 겁재: '친구들과 경쟁이 붙는 해예요. 비교에 휘둘리지 말고 내 속도를 지키는 게 중요해요.', 식신: '재능이 드러나고 마음이 편한 해예요. 좋아하는 걸 꾸준히 하면 결과가 나와요.', 상관: '하고 싶은 말과 아이디어가 많아지는 해예요. 선생님이나 부모님과 부딪히지 않게 말을 한 번 다듬으세요.', 편재: '활동 범위가 넓어지고 새로운 경험이 많아지는 해예요.', 정재: '생활 리듬이 안정되고 꾸준히 실력을 쌓기 좋은 해예요.', 편관: '공부와 과제 부담이 커지는 해예요. 잠과 체력을 꼭 챙기세요.', 정관: '시험, 상, 역할처럼 인정받는 일이 생기기 쉬운 해예요.', 편인: '관심사가 바뀌고 진로를 고민하는 해예요. 다양하게 경험해 보세요.', 정인: '공부 운이 좋고 주변의 도움을 많이 받는 해예요.' };
  const yearTenFor = (s, y, t) => (S.AGEGRP(y - s.birthYear + 1) === 'teen' ? YEAR_TEN_TEEN : YEAR_TEN)[t];
  const MONTH_TEN = { 비견: '내 힘이 세지는 달', 겁재: '경쟁이 붙는 달', 식신: '결과물이 나오는 달', 상관: '아이디어가 터지는 달', 편재: '큰돈이 오가는 달', 정재: '꾸준한 수입이 드는 달', 편관: '압박이 커지는 달', 정관: '인정받는 달', 편인: '혼자 궁리하기 좋은 달', 정인: '도움을 받는 달' };
  const yearWord = v => v >= 70 ? '아주 좋은 해' : v >= 58 ? '좋은 해' : v >= 43 ? '무난한 해' : v >= 32 ? '조심할 해' : '많이 조심할 해';
  const grade = v => v >= 70 ? '아주 좋음' : v >= 58 ? '좋음' : v >= 43 ? '보통' : v >= 32 ? '조심' : '많이 조심';
  const scoreBar = (label, v) => `<div class="sbar"><span>${label}</span><i><em style="width:${v}%;background:${v >= 58 ? 'var(--wood)' : v >= 43 ? 'var(--earth)' : 'var(--fire)'}"></em></i><b>${v}점</b><small>${grade(v)}</small></div>`;
  function answer(s, q) {
    const id = classifyQ(q), tp = (QS.find(x => x[1] === id) || [])[0] || 'total', k = tp === 'health' ? 'total' : tp;
    const y0 = s.ys(CY)[k], y1 = s.ys(CY + 1)[k];
    const ms = []; for (let i = 0; i < 12; i++) { const d = new Date(CY, NOW.getMonth() + i, 1), yy = d.getFullYear(), mm = d.getMonth() + 1, gz = S.monthGZ(yy, mm); ms.push({ y: yy, m: mm, v: s.ms(yy, mm)[k], ten: S.tenGod(s.dm, S.ganIdx(gz[0])) }); }
    const so = ms.slice().sort((a, b) => b.v - a.v), best = so[0], best2 = so[1], worst = so[11];
    const mlabel = x => `${x.y}년 ${x.m}월`;
    const tenY1 = S.tenGod(s.dm, S.ganIdx(S.yearGZ(CY + 1)[0])), tenY0 = S.tenGod(s.dm, S.ganIdx(S.yearGZ(CY)[0]));
    const top = groupTop(s)[0][1], g = s.groupCount, left = 12 - NOW.getMonth();
    const better = y1 > y0 + 3 ? 'next' : y0 > y1 + 3 ? 'now' : 'same';
    const when = left <= 2 ? `올해는 ${left}달밖에 남지 않았으니` : '올해 남은 기간에는';
    let one = '', why = '', acts = [];
    const timing = better === 'next' ? (y0 >= 58 ? `올해도 좋고 내년은 더 좋아요. ${when} 준비와 작은 시도를 하고, 본격적인 움직임은 내년에 하세요.` : `${when} 준비를 하고, 본격적인 움직임은 내년에 하는 게 유리해요.`) : better === 'now' ? `올해 기운이 내년보다 좋아요. 미루지 말고 ${left <= 2 ? '연말 안에' : '올해 안에'} 시작하세요.` : '올해와 내년의 기운이 비슷해요. 서두르기보다 좋은 달을 골라 움직이면 돼요.';
    why = `내년(${CY + 1}년)은 ${yearTenFor(s, CY + 1, tenY1)}`;
    if (id === 'm1') {
      one = `${['사람과 함께 버는 일', '내가 만든 것을 파는 일', '사고파는 일(판매·영업)', '회사 안에서 인정받아 올리는 수입', '아는 것을 파는 일(강의·상담·자격증)'][top]}에서 돈이 가장 잘 들어오는 사주예요. ${timing}`;
      acts.push(['혼자보다 팀이나 동업으로 버는 구조가 맞아요. 다만 돈 나누는 기준은 처음부터 글로 남기세요.', '부업, 외주, 글·영상·디자인처럼 내 손으로 만든 결과물을 파는 일을 작게라도 시작해 보세요.', '판매, 영업, 중개처럼 돈이 직접 오가는 일에서 수입이 커져요. 팔 수 있는 것부터 찾아보세요.', '성과급, 승진, 연봉 협상을 노리세요. 맡은 일의 성과를 숫자로 정리해 두면 유리해요.', '자격증, 강의, 상담처럼 지식이 돈이 되는 길을 준비해 보세요.'][top]);
      acts.push(s.strong ? '기운이 강한 편이라 직접 부딪혀 벌 때 결과가 좋아요. 미뤄 둔 제안이나 연락을 먼저 꺼내세요.' : '기운이 약한 편이라 무리한 확장보다 확실한 수입부터 지키는 게 먼저예요. 혼자 다 하려 하지 말고 도움을 받으세요.');
    } else if (id === 'm2') {
      const ok = y1 >= 58 && (s.strong || g[2] <= 2);
      one = ok ? '투자해도 괜찮은 흐름이에요. 다만 좋은 달에 나눠서 들어가세요.' : y1 >= 45 ? '소액으로, 나눠서만 하세요. 큰돈을 한 번에 넣기엔 아직 이른 흐름이에요.' : '지금은 투자보다 지키는 시기예요. 큰돈은 쉬어 가세요.';
      acts.push(g[0] >= 3 ? '남이 버는 걸 보고 따라 사는 투자는 특히 조심하세요. 비교심이 손해를 부르는 사주예요.' : g[2] >= 3 ? '돈 감각은 좋지만 욕심이 커지기 쉬워요. 들어가기 전에 손절 기준부터 정하세요.' : '한 번에 몰아넣지 말고 매달 일정 금액을 나눠 넣는 방식이 맞아요.');
      acts.push(`나를 돕는 기운은 ${S.EL[s.yong]}(${S.EL_HAN[s.yong]})${jo(S.EL[s.yong], '이에요', '예요')}. 투자를 고를 때도 이 기운을 살리는 습관(${S.ELI[s.yong].act})처럼 차분히 따져 보고 움직이세요.`);
    } else if (id === 'm3') {
      const lk = []; if (g[0] >= 3) lk.push('사람 때문에 나가는 돈(빌려주기, 한턱내기)'); if (g[1] >= 3) lk.push('기분 따라 나가는 돈(충동구매, 구독)'); if (!g[2]) lk.push('관리하지 않아 새는 돈(자동이체, 잊은 결제)'); if (g[3] >= 3) lk.push('체면 때문에 나가는 돈(경조사, 선물)'); if (g[4] >= 3) lk.push('배움에만 쓰고 회수하지 못하는 돈(강의, 책)'); if (!lk.length) lk.push('큰 구멍은 없어요. 모으는 구조가 없어서 흩어지는 쪽이에요');
      one = `돈이 새는 곳은 ${lk[0]}이에요.`;
      acts.push('월급날 바로 저축 통장으로 먼저 빼 두는 자동이체를 만드세요. 남은 돈으로 사는 구조가 가장 효과가 커요.'); if (lk[1]) acts.push(`두 번째로 조심할 곳은 ${lk[1]}이에요.`);
    } else if (id === 'w1') {
      one = better === 'next' ? `옮긴다면 내년이 유리해요. 특히 ${mlabel(best)} 전후가 가장 좋아요.` : better === 'now' ? `옮길 생각이 있다면 지금 흐름이 더 좋아요. ${mlabel(best)}을 노리세요.` : `올해와 내년 흐름이 비슷해요. 시기보다 '어디로 가는지'가 더 중요해요.`;
      acts.push('좋은 달 전에 이력서와 포트폴리오를 미리 정리해 두고, 면접과 협상은 좋은 달에 잡으세요.'); acts.push(g[3] >= 2 ? '조직 안에서 자리를 키우는 게 맞는 사주라, 퇴사보다 옮길 곳을 먼저 정하고 움직이세요.' : '틀에 매이지 않을 때 더 잘 되는 사주예요. 다음 자리는 재량이 큰 곳으로 고르세요.');
    } else if (id === 'w2') {
      const jobs = [...new Set(groupTop(s).slice(0, 2).flatMap(([, gi]) => S.CAREER[gi]))].slice(0, 5);
      one = `${jobs.slice(0, 3).join(', ')} 같은 일이 잘 맞아요.`; why = `가장 많은 기운이 ‘${GRP[top]}’이에요. ${S.GROUP_TXT[top].many}`;
      acts.push(`더 넓게 보면 ${jobs.join(', ')} 쪽이에요.`); acts.push(g[3] >= 2 ? '규칙과 체계가 있는 조직에서 인정받으며 크는 타입이에요.' : '내 방식대로 할 수 있는 독립형, 전문가형 일이 맞아요.');
    } else if (id === 'w3') {
      const ok = (g[1] + g[2] >= 3) && s.ratio >= 0.3;
      one = ok ? '해볼 만한 사주예요. 다만 처음엔 작게 시작해서 반응을 보고 키우세요.' : '바로 창업보다는 부업으로 먼저 시험해 보는 게 안전해요.';
      acts.push(g[1] >= 2 ? '만들고 표현하는 힘이 있어요. 콘텐츠, 제작, 서비스처럼 내 실력이 상품이 되는 아이템이 맞아요.' : g[2] >= 2 ? '돈의 흐름을 읽는 감각이 있어요. 유통, 판매처럼 사고파는 아이템이 맞아요.' : '혼자보다는 실력 있는 사람과 역할을 나눠서 하는 게 안전해요.');
      acts.push(`시작이나 오픈은 ${mlabel(best)}, 큰 계약이나 투자는 ${mlabel(worst)}을 피하세요.`);
    } else if (id === 'w4') {
      const ink = g[4], good = ['정인', '편인', '정관'].includes(tenY1);
      one = good ? '내년은 시험·자격증 운이 따르는 해예요. 도전해 볼 만해요.' : ink >= 2 ? '공부하는 힘은 타고났어요. 시험은 컨디션 좋은 달에 맞춰 준비하세요.' : '벼락치기보다 매일 조금씩 쌓는 방식이 맞아요. 꾸준함이 합격을 만들어요.';
      acts.push(`시험 날짜를 고를 수 있다면 ${mlabel(best)}이 좋아요.`); acts.push(`나를 돕는 기운은 ${S.EL[s.yong]}이에요. 공부할 때 ${S.ELI[s.yong].act} 같은 습관이 도움이 돼요.`);
    } else if (id === 'l1' || id === 'l2' || id === 'l3') {
      const dz = s.cols[2].zhi.ten;
      one = id === 'l1' ? `인연이 가까운 달은 ${mlabel(best)}과 ${mlabel(best2)}이에요.` : id === 'l3' ? `마음을 전하기 좋은 달은 ${mlabel(best)}이에요. ${mlabel(worst)}에는 말을 아끼세요.` : (y1 >= 55 ? '흐름은 나쁘지 않아요. 서로의 방식만 맞추면 이어 가기 좋은 시기예요.' : '지금은 관계에 기복이 생기기 쉬운 시기예요. 결론을 서두르지 마세요.');
      why = S.PALACE[dz] || '';
      acts.push(id === 'l2' ? '상대와 나의 정확한 궁합은 \'정밀 궁합\'에서 두 사람 생일로 따로 볼 수 있어요.' : '좋은 달에는 모임, 소개, 새로운 장소에 적극적으로 나가 보세요.');
      acts.push(s.strong ? '내 주장이 강해지기 쉬우니, 상대 이야기를 먼저 들어 주는 것만으로도 관계가 훨씬 편해져요.' : '내 마음을 표현하는 게 서툴 수 있어요. 작은 것부터 먼저 말로 표현해 보세요.');
    } else if (id === 'p1') {
      one = g[0] >= 3 ? '비교와 경쟁이 쌓여서 지치는 사주예요. 거리를 조금 두는 게 오히려 관계를 지켜요.' : g[3] >= 3 ? '윗사람과 책임에서 오는 부담이 큰 때예요. 혼자 다 떠안지 마세요.' : g[1] >= 3 ? '말이 빠르고 솔직해서 오해가 생기기 쉬워요. 한 번 더 부드럽게 말하는 연습이 필요해요.' : '사람 운 자체는 나쁘지 않아요. 지금 시기의 흐름 때문에 마음이 예민해진 거예요.';
      acts.push(`사람 관계가 편해지는 달은 ${mlabel(best)}이에요. 중요한 대화는 이때로 미루세요.`); acts.push(`${mlabel(worst)}에는 감정적인 연락이나 결정을 피하세요.`);
    } else if (id === 'h1') {
      const mn = s.elCount.indexOf(Math.min(...s.elCount));
      one = `가장 약한 기운은 ${S.EL[mn]}(${S.EL_HAN[mn]})이라 ${S.ELI[mn].organ} 쪽을 챙기는 게 좋아요.`; why = '사주에서 부족한 기운과 연결된 몸의 부분은 상대적으로 약해지기 쉽다고 봐요. 의학적 진단은 아니니 참고만 하세요.';
      acts.push(`챙기면 좋은 음식: ${S.ELI[mn].food}`); acts.push(`생활 습관: ${S.ELI[mn].act}`);
    } else {
      const cur = s.daeun[s.curIdx];
      one = id === 't2' ? `큰 결정이나 이사는 ${mlabel(best)}이 가장 좋아요. ${mlabel(worst)}은 피하세요.` : `올해는 ${grade(y0)}, 내년은 ${grade(y1)}이에요. ${timing}`;
      if (cur) why += ` 지금은 ${cur.startAge}~${cur.endAge}세의 큰 흐름(대운) 안에 있고, 이 10년의 주제는 ‘${meaning(s, cur)}’이에요.`;
      acts.push(id === 't2' ? '정확한 날짜까지 필요하면 \'택일\'에서 목적별로 좋은 날 다섯 개를 골라 드려요.' : `좋은 기운을 살리려면 ${S.ELI[s.yong].act} 같은 습관을 들여 보세요.`);
    }
    const AGq = S.AGEGRP(s.age);
    const TEEN_Q = { m1: ['지금은 큰돈을 버는 것보다 돈을 다루는 습관과 나만의 실력을 쌓을 때예요.', '용돈의 일부를 매달 먼저 떼어 저축하는 습관부터 들이세요.', '좋아하는 일(그림, 글, 영상 등)을 꾸준히 기록해 두면 나중에 그대로 수입원이 돼요.'], m2: ['지금은 투자보다 공부할 때예요. 경제 기사나 책으로 돈의 흐름을 익혀 두면 나중에 큰 힘이 돼요.', '해 보고 싶다면 아주 적은 금액으로 경험만 해 보세요.'], w1: ['진로를 바꾸고 싶다면 서두르기보다 충분히 알아보고 좋은 달에 결정하세요.', '관심 있는 분야를 직접 체험해 보는 활동(동아리, 캠프, 대외활동)이 가장 좋은 판단 기준이 돼요.'], w3: ['지금은 창업보다 작은 프로젝트나 동아리 활동으로 경험을 쌓는 게 좋아요.', '친구들과 작은 결과물을 만들어 보는 경험이 나중에 큰 자산이 돼요.'] };
    const SENIOR_Q = { m1: ['지금은 크게 벌기보다 가진 것을 지키고, 경험과 솜씨를 나누는 데서 수입과 보람을 찾을 때예요.', '큰돈이 드는 권유나 투자는 가족과 꼭 상의하세요.'], m2: ['큰 투자는 쉬어 가는 게 좋아요. 원금을 지키는 쪽이 마음도 편하고 실속도 커요.', '좋다는 투자 권유일수록 한 번 더 확인하세요.'], w1: ['일을 계속할지 쉴지는 몸과 마음이 편한 쪽이 정답이에요. 좋은 달에 정리하거나 새로 시작하세요.', '오래 해 온 경험을 살릴 수 있는 일을 고르면 보람이 커요.'], w3: ['하고 싶던 일을 작게 시작해 보기 좋아요. 다만 큰돈을 들이는 창업은 피하세요.', '취미를 살린 작은 일부터 해 보세요.'] };
    const OV = AGq === 'teen' ? TEEN_Q[id] : AGq === 'senior' ? SENIOR_Q[id] : null;
    if (OV) { one = OV[0]; acts = OV.slice(1); }
    acts.push(`좋은 달 ${mlabel(best)}${tp === 'money' || tp === 'work' ? `(${MONTH_TEN[best.ten]})` : ''}에 시작하거나 움직이고, ${mlabel(worst)}에는 큰 결정을 미루세요.`);
    return `<div class="ans"><p class="ans-1">${one}</p>
      <div class="ans-b"><p class="ans-h">점수로 보면 (${QTOPIC[tp]})</p>${scoreBar(`${CY}년`, y0)}${scoreBar(`${CY + 1}년`, y1)}<p class="ans-n">100점 만점이고 50점이 보통이에요. 60점 이상이면 좋은 편, 40점 아래면 조심하는 편이에요.</p></div>
      <div class="ans-b"><p class="ans-h">왜 그런가요</p><p>${why}</p></div>
      <div class="ans-b"><p class="ans-h">이렇게 해 보세요</p><ol>${acts.map(a => `<li>${a}</li>`).join('')}</ol></div></div>`;
  }

  const WORK_TIP = { 비견: '혼자 준비해 온 일을 밖으로 꺼내 보세요.', 겁재: '경쟁 PT나 승진 심사에 적극적으로 나서 보세요.', 식신: '포트폴리오나 결과물을 정리해서 알리기 좋아요.', 상관: '옮기더라도 말로 부딪히기보다 준비를 끝내고 움직이세요.', 편재: '새 거래처, 부업, 외부 제안을 열어 두세요.', 정재: '연봉 협상이나 고정 수입을 늘리는 데 집중하세요.', 편관: '맡는 책임이 커지니 체력 관리가 곧 실력이에요.', 정관: '시험, 승진, 공식 평가에 도전하기 좋아요.', 편인: '자격증이나 새 분야 공부를 시작하기 좋아요.', 정인: '도와줄 사람을 찾고 계약서를 꼼꼼히 챙기세요.' };
  function chapters(s) {
    const D = S.DM[s.dm], G = S.GROUP_TXT, soft = brush() === 'soft';
    const months = []; for (let k = 0; k < 12; k++) { const d = new Date(CY, NOW.getMonth() + k, 1); const y = d.getFullYear(), m = d.getMonth() + 1; months.push({ y, m, sc: s.ms(y, m), gz: S.monthGZ(y, m) }); }
    const by = k => months.slice().sort((a, b) => b.sc[k] - a.sc[k]);
    const ys = s.ys(CY), yn = s.ys(CY + 1), cur = s.daeun[s.curIdx];
    const bars = (k, color) => `<div class="bars">${months.map(x => `<div><i class="${x.sc[k] < 40 ? 'lo' : ''}" style="height:${x.sc[k]}px;${color ? 'background:' + color : ''}"></i>${x.m}월</div>`).join('')}</div>`;
    const c = [];
    const tenY0 = S.tenGod(s.dm, S.ganIdx(S.yearGZ(CY)[0])), tenY1 = S.tenGod(s.dm, S.ganIdx(S.yearGZ(CY + 1)[0]));
    // 1장 타고난 결
    c.push(`${core(`${N(s)}님은 한마디로 ‘${TYPE[s.gyeok]}’이에요.`)}<p class="prose">${D.body}</p>${deep(s)}
      <h3 class="sub">통계로 본 나</h3>${statCard(s, false)}
      <h3 class="sub">다섯 갈래 기운</h3><div class="card"><dl class="kv">${G.map((g, i) => `<dt>${GRP[i]} ${s.groupCount[i]}</dt><dd>${s.groupCount[i] >= 3 ? g.many : s.groupCount[i] === 0 ? g.none : '알맞게 있어요.'}</dd>`).join('')}</dl></div>
      ${s.sinsal.length ? `<h3 class="sub">타고난 별</h3><div class="card">${s.sinsal.map(x => `<p style="margin-bottom:10px;line-height:1.75"><b>${x.name}</b> ${S.SINSAL_DESC[x.name] || x.desc}</p>`).join('')}</div>` : ''}`);
    // 2장 올해와 내년
    c.push(`${core(`${CY}년은 ${yearWord(ys.total)}, ${CY + 1}년은 ${yearWord(yn.total)}예요.`)}
      <p class="prose">${CY}년은 ${yearTenFor(s, CY, tenY0)}\n${CY + 1}년은 ${yearTenFor(s, CY + 1, tenY1)}</p>
      <div class="card"><p class="cap2">${CY + 1}년 분야별 점수</p>${[['전체', 'total'], ['돈', 'money'], ['사랑', 'love'], ['일', 'work'], ['사람', 'people']].map(([l, k]) => scoreBar(l, yn[k])).join('')}<p class="ans-n">100점 만점, 50점이 보통이에요.</p></div>
      <div class="card"><p class="cap2">다가올 열두 달</p>${bars('total')}<p class="lead small" style="margin-top:10px">가장 좋은 달 <b>${by('total')[0].y}년 ${by('total')[0].m}월</b> · 조심할 달 <b>${by('total')[11].y}년 ${by('total')[11].m}월</b></p></div>`);
    // 3장 돈
    const AG = S.AGEGRP(s.age);
    const peakD = s.daeun.slice().sort((a, b) => b.money - a.money)[0], jae = s.groupCount[2], g = s.groupCount, top = groupTop(s)[0][1];
    const lk = []; if (g[0] >= 3) lk.push('people'); if (g[1] >= 3) lk.push('mood'); if (!jae) lk.push('loose'); if (g[4] >= 3) lk.push('study'); if (g[3] >= 3) lk.push('face'); if (!lk.length) lk.push('none');
    const my3 = [CY, CY + 1, CY + 2].map(y => [y, s.ys(y).money]), mm = by('money').slice(0, 3);
    c.push(`${core(`돈이 가장 크게 들어오는 때는 ${s.moneyPeak.year}년, ${s.moneyPeak.age}세 무렵이에요.`)}
      <h3 class="sub">${AG === 'teen' ? '나의 돈 감각' : '나는 이렇게 돈을 벌어요'}</h3><p class="prose">${(AG === 'teen' ? S.MONEY_TEEN : AG === 'senior' ? S.MONEY_SENIOR : S.MONEY_STYLE)[top]} ${jae >= 3 ? '돈 기운이 많은 사주라 돈 냄새를 잘 맡지만, 욕심이 커질 때 한 번 멈추는 게 중요해요.' : !jae ? '돈 기운이 직접 드러나지 않은 사주라, 돈을 쫓기보다 실력과 이름을 쌓을 때 돈이 따라와요.' : '돈 기운이 알맞게 있어서 꾸준히 모으면 큰돈은 좋은 시기에 들어와요.'}</p>
      <h3 class="sub">돈이 들어오는 시기</h3><p class="prose">인생 전체로 보면 ${peakD.startAge}~${peakD.endAge}세(${peakD.startYear}~${peakD.endYear}년)의 10년이 돈이 가장 넉넉한 시기예요. 가까운 3년은 ${my3.map(([y, v]) => `${y}년 ${yearWord(v)}`).join(', ')}예요. 앞으로 열두 달 중 돈 기운이 강한 달은 ${mm.map(x => `${x.y}년 ${x.m}월`).join(', ')}이라, ${AG === 'teen' ? '용돈을 모으기 시작하거나 아르바이트를 시작하는 일' : AG === 'senior' ? '재산 정리나 큰 지출 계획' : '계약이나 연봉 협상, 새로운 수입을 만드는 일'}은 이때 잡으세요.</p>
      <div class="card">${my3.map(([y, v]) => scoreBar(`${y}년`, v)).join('')}</div>
      <h3 class="sub">돈이 새는 곳</h3>${lk.map(k => `<div class="yrow"><p class="yrow-h">${S.LEAK_TXT[k][0]}</p><p>${S.LEAK_TXT[k][1]}</p></div>`).join('')}
      <h3 class="sub">돈을 모으는 법</h3><ol class="tips"><li>${AG === 'teen' ? '용돈을 받으면 쓰기 전에 일부를 먼저 떼어 두는 습관부터 들이세요. 금액보다 습관이 중요해요.' : AG === 'senior' ? '새로 벌이기보다 지금 가진 재산을 지키는 쪽이 유리해요. 큰돈이 드는 투자 권유는 가족과 꼭 상의하세요.' : s.strong ? '힘이 센 사주라 직접 벌어서 불리는 쪽이 맞아요. 부업이나 투자도 내가 잘 아는 분야에서만 하세요.' : '힘이 약한 편이라 크게 벌이기보다 지키는 쪽이 유리해요. 원금이 보장되는 저축부터 탄탄히 하세요.'}</li><li>돈 기운이 강한 ${mm[0].y}년 ${mm[0].m}월에 ${AG === 'teen' ? '저금통이나 내 통장을 새로 만들면' : '새 통장이나 적금을 시작하면'} 좋아요.</li><li>${lk[0] === 'none' ? '새는 돈이 적은 사주라, 월급날 바로 저축으로 빼 두는 구조만 만들면 돈이 빠르게 모여요.' : `${S.LEAK_TXT[lk[0]][0]}만 막아도 1년에 모이는 돈이 눈에 띄게 달라져요.`}</li></ol>`);
    // 4장 일
    const jobs = [...new Set(groupTop(s).slice(0, 2).flatMap(([, gi]) => S.CAREER[gi]))].slice(0, 6), wy = []; for (let y = CY; y < CY + 5; y++) wy.push([y, s.ys(y).work, S.tenGod(s.dm, S.ganIdx(S.yearGZ(y)[0]))]);
    const bestW = wy.slice().sort((a, b) => b[1] - a[1])[0];
    const yearTip = (y, t) => { const a = S.AGEGRP(y - s.birthYear + 1); return a === 'teen' ? `${S.STUDY_YEAR[t]}예요. ${S.STUDY_TIP[t]}` : a === 'senior' ? `${S.SENIOR_YEAR[t]}예요. ${S.SENIOR_TIP[t]}` : `${S.WORK_YEAR[t]}예요. ${WORK_TIP[t]}`; };
    c.push(`${core(`잘 맞는 ${AG === 'teen' ? '진로' : '일'}는 ${jobs.slice(0, 3).join(', ')} 쪽이에요.`)}
      <h3 class="sub">${AG === 'teen' ? '나는 이렇게 공부하고 일해요' : '나는 이렇게 일해요'}</h3><p class="prose">${S.WORK_STYLE[top]} ${AG === 'teen' ? (g[3] >= 2 ? '학교나 단체처럼 규칙과 체계가 있는 곳에서 인정받으며 크는 편이에요. 맡은 역할을 끝까지 해내는 경험이 큰 힘이 돼요.' : '정해진 틀보다 내 방식대로 해 볼 수 있는 활동에서 빛나요. 동아리, 프로젝트처럼 직접 만들어 가는 경험을 많이 해 보세요.') : g[3] >= 2 ? '사주에 일과 책임의 기운이 충분해서 조직 안에서 직함과 권한이 생길 때 크게 자라요. 회사를 옮기더라도 체계가 잡힌 곳이 맞아요.' : '사주에 틀과 규칙의 기운이 적어서 정해진 틀보다 내 방식이 통하는 곳에서 빛나요. 독립형, 전문가형 일이 잘 맞아요.'}</p>
      <div class="tags" style="margin-top:12px">${jobs.map(j => `<span class="tag">${j}</span>`).join('')}</div>
      <h3 class="sub">앞으로 5년</h3>${wy.map(([y, v, t]) => `<div class="yrow ${v >= 60 ? 'g' : v <= 40 ? 'b' : ''}"><p class="yrow-h">${y}년 <span>${v >= 60 ? '움직일 해' : v <= 40 ? '지킬 해' : '유지할 해'} ${v}점</span></p><p>${yearTip(y, t)}${v <= 40 ? ' 다만 큰 변화는 다음 해로 미루는 게 안전해요.' : ''}</p></div>`).join('')}
      <p class="prose" style="margin-top:12px">5년 중 ${AG === 'teen' ? '공부와 진로' : '일'} 운이 가장 좋은 해는 <b>${bestW[0]}년</b>이에요. ${AG === 'teen' ? '중요한 시험이나 진로 결정은 이 해에 맞춰 준비해 두세요.' : '큰 결정은 이 해에 맞춰 준비해 두세요.'}</p>`);
    // 5장 사랑
    const sp = s.cols[2].zhi.ten, lm = by('love'), ly3 = [CY, CY + 1, CY + 2].map(y => [y, s.ys(y).love]);
    c.push(`${core(`인연이 가까운 달은 ${lm[0].y}년 ${lm[0].m}월과 ${lm[1].y}년 ${lm[1].m}월이에요.`)}
      <h3 class="sub">나는 이렇게 사랑해요</h3><p class="prose">${S.LOVE_STYLE[s.dmEl]} ${S.PALACE[sp] || ''}${s.sinsal.some(x => x.name === '도화살') ? ' 매력이 쉽게 눈에 띄는 사주라 인기도 많은 편이에요.' : ''}</p>
      <h3 class="sub">나와 잘 맞는 사람</h3><p class="prose">나에게 필요한 기운이 ${S.EL[s.yong]}${jo(S.EL[s.yong], '이라', '라')}, ${S.EL_PERSON[s.yong]}과 함께 있을 때 마음이 편하고 운도 같이 좋아져요. 반대로 나와 똑같이 ${S.EL[s.elPct.indexOf(Math.max(...s.elPct))]} 기운이 강한 사람과는 부딪히기 쉬워요.</p>
      <h3 class="sub">사랑 운의 흐름</h3><div class="card">${ly3.map(([y, v]) => scoreBar(`${y}년`, v)).join('')}</div>
      <div class="card"><p class="cap2">열두 달 사랑 점수</p>${bars('love', 'var(--fire)')}<p class="lead small" style="margin-top:10px">말을 아낄 달 <b>${lm[11].y}년 ${lm[11].m}월</b>. 이 달에는 감정적인 연락이나 큰 결정을 미루는 게 좋아요.</p></div>`);
    // 6장 몸
    const mn = s.elPct.indexOf(Math.min(...s.elPct)), mx = s.elPct.indexOf(Math.max(...s.elPct));
    c.push(`${core(`${S.ELI[mn].organ} 쪽을 가장 챙기세요.`)}
      <h3 class="sub">약한 곳</h3><p class="prose">다섯 기운 중 ${S.EL[mn]} 기운이 ${s.elPct[mn]}%로 가장 약해요. ${S.HEALTH_LONG[mn]}</p>
      <h3 class="sub">너무 많이 쓰는 곳</h3><p class="prose">${S.EL[mx]} 기운은 ${s.elPct[mx]}%로 가장 강해요. 강한 기운도 넘치면 탈이 나요. ${S.ELI[mx].organ} 쪽이 과로하지 않게, 일하는 만큼 쉬는 시간을 꼭 챙기세요.</p>
      <div class="card"><dl class="kv"><dt>챙길 음식</dt><dd>${S.ELI[mn].food}</dd><dt>살필 곳</dt><dd>${S.ELI[mn].organ}</dd><dt>도움 되는 습관</dt><dd>${S.ELI[mn].act}</dd></dl><p class="small mute" style="margin-top:10px">의학적 진단이 아닌 명리학 참고 정보예요. 몸이 불편하면 꼭 병원 진료를 받으세요.</p></div>`);
    // 7장 대운
    c.push((cur ? core(`지금은 인생의 ${SEASON[cur.label][0]}, ‘${cur.label}’ 시기예요.`) : '') + `<p class="prose">10년마다 인생의 계절이 바뀌어요. 봄은 오르는 때, 여름은 가장 잘 풀리는 때, 가을은 다지는 때, 겨울은 쉬며 준비하는 때예요.</p>` + s.daeun.map((d, i) => `<div class="card" style="${i === s.curIdx ? 'border-color:var(--text)' : ''}"><p class="small" style="color:${i === s.curIdx ? 'var(--fire)' : 'var(--sub)'};font-weight:700">${d.startAge}~${d.endAge}세 (${d.startYear}~${d.endYear})${i === s.curIdx ? ' · 지금' : ''}</p><p class="h3" style="margin-top:4px">${SEASON[d.label][0]} · ${d.label} <span class="small mute" style="font-weight:400">${d.ko}</span></p><p class="prose" style="margin-top:6px;font-size:15.5px">${decadeText(s, d)}</p>${scoreBar('전체', d.total)}</div>`).join(''));
    // 8장 습관
    const Y = S.ELI[s.yong];
    c.push(`${core(`행운의 색은 ${Y.color}, 숫자는 ${Y.num}이에요.`)}<p class="prose">나에게 가장 필요한 기운은 ${S.EL[s.yong]}(${S.EL_HAN[s.yong]})${jo(S.EL[s.yong], '이에요', '예요')}. 이 기운을 가까이하면 운의 균형이 맞춰져요.</p><div class="card"><dl class="kv"><dt>색</dt><dd>${Y.color}</dd><dt>방향</dt><dd>${Y.dir}</dd><dt>숫자</dt><dd>${Y.num}</dd><dt>음식</dt><dd>${Y.food}</dd><dt>곁에 둘 것</dt><dd>${Y.item}</dd><dt>습관</dt><dd>${Y.act}</dd><dt>기회의 해</dt><dd>${yongYears(s).join(', ')}</dd></dl></div>${verdict(soft ? '작은 습관 하나가 운의 방향을 바꿔요. 천천히 해도 괜찮아요.' : '부적보다 습관이다. 오늘 하나만 바꿔라.', soft)}`);
    const q = s.input.concern || '';
    c.push(`<div class="card"><p class="small mute">남긴 물음</p><p class="h3" style="margin-top:6px">${q ? esc(q) : '남긴 물음이 없어서 올해와 내년 흐름으로 답해 드려요'}</p><div style="margin-top:12px">${answer(s, q || QS.find(x => x[1] === 't1')[2])}</div></div>`);
    return c;
  }
  function full(code, ch) {
    const s = sj(code);
    if (!unl('report:' + s.key)) { location.hash = '#/me/' + code; return; }
    const c = chapters(s);
    c[8] += `<div class="card qa"><p class="small mute">추가 질문 <span id="ql"></span></p><div id="qm"></div><p class="small" style="margin-top:12px;font-weight:700">궁금한 걸 골라 주세요</p>${qPicker()}<textarea class="field" id="qi" maxlength="100" style="min-height:64px;margin-top:10px" placeholder="보기에 없으면 직접 적어도 돼요"></textarea><button class="btn sm" id="qb" style="margin-top:8px">묻기</button></div>`;
    $app.innerHTML = top('풀 리포트') + `<div class="page"><div class="cover"><div><p class="eyebrow">FULL · ${ilju(s)}일주</p><h1 class="who" style="margin-top:6px">${N(s)}의 풀 리포트</h1></div><span class="seal stamp">${s.pillars[2]}</span></div>
      <div class="brush" style="margin-top:16px">${[['straight', '😎 솔직 모드'], ['soft', '🫶 다정 모드']].map(([k, v]) => `<button data-brush="${k}" class="${brush() === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      <div class="chips">${CH.map(([a], i) => `<a href="#" data-j="${i + 1}">${NUMHZ[i]} ${a}</a>`).join('')}</div>
      ${c.map((b, i) => `<section class="sec" id="c${i + 1}"><div class="sec-head"><span class="no">${NUMHZ[i]}</span><h2 class="h2">${CH[i][0]}</h2></div>${b}</section>`).join('')}
      <a class="btn line" href="#/me/${code}" style="margin-top:30px">무료 리포트로</a></div>` + nav('#/me');
    bindTop(`${s.name}의 오팔`); bindVerdict();
    $app.querySelectorAll('[data-j]').forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById('c' + a.dataset.j).scrollIntoView({ behavior: 'smooth' }); });
    $app.querySelectorAll('[data-brush]').forEach(b => b.onclick = () => { LS.set('brush', b.dataset.brush); const y = scrollY; full(code); scrollTo(0, y); });
    const qk = 'q_' + s.key, ql = $app.querySelector('#ql'), qm = $app.querySelector('#qm');
    const rq = () => { const a = LS.get(qk, []); ql.textContent = `· 남은 ${Math.max(0, 2 - a.length)}회`; qm.innerHTML = a.map(([x, y]) => `<div class="m me">${esc(x)}</div><div class="m ai">${y}</div>`).join(''); };
    bindPicker($app.querySelector('.qa'), $app.querySelector('#qi'));
    $app.querySelector('#qb').onclick = () => { const i = $app.querySelector('#qi'), v = i.value.trim(); if (!v) return toast('질문을 골라 주세요'); const a = LS.get(qk, []); if (a.length >= 2) return toast('추가 질문 2회를 모두 썼어요. Q&A 메뉴를 이용해 주세요'); a.push([v, answer(s, v)]); LS.set(qk, a); i.value = ''; rq(); };
    rq(); if (ch) setTimeout(() => document.getElementById('c' + ch)?.scrollIntoView(), 60);
  }

  /* ── 신년 리포트 ── */
  function newyear(code) {
    if (!code) { const m = mainP(); if (!m) { location.hash = '#/begin'; return; } code = m.code; }
    const s = sj(code), Y = CY + 1, key = `ny${Y}:` + s.key, open = unl(key);
    const ms = Array.from({ length: 12 }, (_, i) => ({ m: i + 1, sc: s.ms(Y, i + 1), gz: S.monthGZ(Y, i + 1) }));
    const ys = s.ys(Y), best = k => ms.slice().sort((a, b) => b.sc[k] - a.sc[k]);
    const body = open ? `<p class="prose">${Y}년 ${S.ko(S.yearGZ(Y))}년, ${N(s)}에게는 ‘${ys.label}’의 해예요. 전체 ${ys.total} · 돈 ${ys.money} · 사랑 ${ys.love} · 일 ${ys.work} · 사람 ${ys.people}.</p>
      <div class="card"><p class="small mute">열두 달 흐름</p><div class="bars">${ms.map(x => `<div><i class="${x.sc.total < 40 ? 'lo' : ''}" style="height:${x.sc.total}px"></i>${x.m}월</div>`).join('')}</div></div>
      <div class="card"><dl class="kv">${[['total', '전체'], ['money', '돈'], ['love', '사랑'], ['work', '일'], ['people', '사람']].map(([k, n]) => `<dt>${n}</dt><dd>좋은 달 <b>${best(k)[0].m}월·${best(k)[1].m}월</b> · 조심할 달 ${best(k)[11].m}월</dd>`).join('')}</dl></div>
      <div class="toc">${ms.map(x => `<div class="it"><span class="n">${x.m}</span><div><b>${S.ko(x.gz)}월 · ${x.sc.label}</b><small>${x.sc.total >= 62 ? '밀어붙여도 좋은 달' : x.sc.total <= 38 ? '무리하지 말고 정리할 달' : '평소의 걸음을 지킬 달'} · 돈 ${x.sc.money} / 사랑 ${x.sc.love} / 일 ${x.sc.work}</small></div></div>`).join('')}</div>`
      : `<p class="lead">${Y}년 열두 달의 흐름을 분야별로 정리해 드려요.</p><div class="card"><div class="bars blur">${ms.map(x => `<div><i style="height:${x.sc.total}px"></i>${x.m}월</div>`).join('')}</div></div><button class="btn seal-b" data-buy style="margin-top:18px">${won(priceOf('newyear'))}으로 신년 리포트 열기</button>`;
    $app.innerHTML = top('신년 리포트') + `<div class="page"><div class="cover"><div><p class="eyebrow">${Y} · ${S.yearGZ(Y)}</p><h1 class="who" style="margin-top:6px">${N(s)}의 ${Y} 신년 리포트</h1></div><span class="seal stamp">${S.yearGZ(Y)}</span></div><section class="sec">${body}</section></div>` + nav('#/me');
    bindTop(`${Y} 신년 리포트`);
    $app.querySelector('[data-buy]')?.addEventListener('click', () => buy(key, 'newyear', () => newyear(code)));
  }

  /* ── 케미 맵 ── */
  function people() {
    const list = profiles(), m = mainP();
    if (!m) { $app.innerHTML = top('케미 맵') + `<div class="page"><div class="plate short"><img src="opal-chem.webp" alt="매화 가지 수묵화"></div><h1 class="display" style="margin-top:24px">우리 사이,<br>케미 몇 점?</h1><p class="lead" style="margin-top:12px">먼저 내 오팔을 만들면 사람들을 한 장의 지도에 그려 드려요.</p><a class="btn" href="#/begin" style="margin-top:20px">내 오팔 만들기</a></div>` + nav('#/people'); bindTop('케미 맵'); return; }
    const ms = sj(m.code), others = list.filter(p => !p.me).map(p => ({ p, s: sj(p.code) }));
    const nodes = [{ p: m, s: ms }, ...others];
    const W = 360, H = 320, cx = 180, cy = 160, R = 118;
    const k = others.length, step = k <= 3 ? 75 : 360 / k, pos = nodes.map((n, i) => { if (!i) return [cx, cy + (k <= 3 ? 30 : 0)]; const ang = (-90 + (i - 1 - (k - 1) / 2) * step) * Math.PI / 180; return [cx + R * Math.cos(ang), cy + (k <= 3 ? 30 : 0) + R * Math.sin(ang)]; });
    const edges = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j <= i) return; if (nodes.length > 6 && i !== 0) return; edges.push([i, j, compat(a.s, b.s).sc]); }));
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="케미 맵">${edges.map(([i, j, sc]) => `<line x1="${pos[i][0]}" y1="${pos[i][1]}" x2="${pos[j][0]}" y2="${pos[j][1]}" stroke="${sc >= 68 ? 'var(--text)' : sc >= 52 ? 'var(--mute)' : 'var(--fire)'}" stroke-width="${sc >= 82 ? 2.6 : sc >= 68 ? 1.6 : 1}" ${sc < 52 ? 'stroke-dasharray="4 4"' : ''}/>${(i === 0 || nodes.length <= 4) ? `<text x="${pos[i][0] * .45 + pos[j][0] * .55}" y="${pos[i][1] * .45 + pos[j][1] * .55 + 4}" font-size="11" text-anchor="middle" fill="var(--sub)" font-weight="700" style="paint-order:stroke;stroke:var(--bg);stroke-width:4px">${sc}</text>` : ''}`).join('')}
      ${nodes.map((n, i) => `<g data-node="${i}" style="cursor:pointer"><circle cx="${pos[i][0]}" cy="${pos[i][1]}" r="${i ? 24 : 32}" fill="var(--bg)" stroke="${ECHEX[n.s.dmEl]}" stroke-width="${i ? 1.5 : 3}"/><text x="${pos[i][0]}" y="${pos[i][1] + 6}" font-size="${i ? 17 : 22}" text-anchor="middle" font-family="Noto Serif KR,serif" font-weight="900" fill="${ECHEX[n.s.dmEl]}">${n.s.pillars[2][0]}</text><text x="${pos[i][0]}" y="${pos[i][1] + (i ? 40 : 50)}" font-size="11.5" text-anchor="middle" fill="var(--text)" font-weight="600">${esc(n.s.name)}</text></g>`).join('')}</svg>`;
    $app.innerHTML = top('케미 맵') + `<div class="page"><div class="plate short"><img src="opal-chem.webp" alt="두 매화 가지 수묵화"></div>
      <h1 class="display" style="margin-top:24px;font-size:30px">${N(ms)}의 케미 맵</h1><p class="lead small" style="margin-top:8px">가운데가 ${N(ms)}, 선이 굵을수록 서로를 키우는 사이예요. 붉은 점선은 맞춰 가야 하는 사이예요.</p>
      <div class="net card flat" style="padding:0;border:0">${others.length ? svg : '<p class="lead" style="padding:30px 0;text-align:center">아직 그릴 사람이 없어요. 아래에서 사람을 더해 주세요.</p>'}</div>
      <div class="grid2"><a class="btn" href="#/begin/rel">사람 더하기</a><button class="btn line" id="inv">생일 물어보는 링크</button></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">나와 사람들</h2></div>
        ${others.length ? others.map(({ p, s }) => { const c = compat(ms, s); return `<a class="person" href="#/pair/${m.code}/${p.code}" style="--el:${EC[s.dmEl]}"><span class="av">${s.pillars[2][0]}</span><div><b>${N(s)}</b> <span class="tag" style="padding:1px 7px">${esc(p.rel)}</span><small>${ilju(s)}일주 · ${c.label}</small><div class="meter"><i style="width:${c.sc}%"></i></div></div><span class="score">${c.sc}</span></a>`; }).join('') : '<p class="lead small">연인, 가족, 친구, 동료를 더해 보세요.</p>'}</section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">모임 케미</h2><span class="mk">${PRODUCT.group.ink}</span></div><p class="lead small">세 명 이상을 골라 함께 보면 각자의 역할과 가장 잘 맞는 짝, 부딪히는 짝을 정리해 드려요.</p>
        ${others.length >= 2 ? `<div class="pick" id="gp" style="margin-top:12px">${nodes.map((n, i) => `<button data-g="${i}" class="${i === 0 ? 'on' : ''}">${esc(n.s.name)}</button>`).join('')}</div><button class="btn line" id="gb" style="margin-top:12px">모임 케미 보기</button>` : '<p class="small mute" style="margin-top:8px">사람을 두 명 이상 더하면 열 수 있어요.</p>'}</section>
    </div>` + nav('#/people');
    bindTop('케미 맵');
    $app.querySelectorAll('[data-node]').forEach(g => g.onclick = () => { const i = +g.dataset.node; if (i) location.hash = `#/pair/${m.code}/${nodes[i].p.code}`; else location.hash = '#/me'; });
    $app.querySelector('#inv').onclick = () => share('OPAL · 생일 알려 줄래?', location.href.split('#')[0] + '#/invite/' + encodeURIComponent(ms.name));
    const gp = $app.querySelector('#gp');
    if (gp) {
      gp.querySelectorAll('[data-g]').forEach(b => b.onclick = () => b.classList.toggle('on'));
      $app.querySelector('#gb').onclick = () => {
        const sel = [...gp.querySelectorAll('.on')].map(b => nodes[+b.dataset.g].p.code);
        if (sel.length < 3) return toast('세 명 이상 골라 주세요');
        const key = 'group:' + hsh(sel.slice().sort().join('|'));
        buy(key, 'group', () => { LS.set('lastGroup', sel); location.hash = '#/group/' + hsh(sel.slice().sort().join('|')); });
      };
    }
  }
  function pair(a, b) {
    const A = sj(a), B = sj(b), c = compat(A, B), key = 'pair:' + hsh([a, b].sort().join('|')), open = unl(key);
    const tot = [0, 1, 2, 3, 4].map(i => A.elCount[i] + B.elCount[i]);
    const ms = []; for (let k = 0; k < 12; k++) { const d = new Date(CY, NOW.getMonth() + k, 1), y = d.getFullYear(), m = d.getMonth() + 1; const x = A.ms(y, m), z = B.ms(y, m); ms.push({ y, m, v: Math.round((x.love + x.people + z.love + z.people) / 4) }); }
    const bm = ms.slice().sort((p, q) => q.v - p.v);
    const ca = A.daeun[A.curIdx], cb = B.daeun[B.curIdx];
    $app.innerHTML = top('궁합') + `<div class="page">
      <div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">CHEMI · ${ilju(A)} × ${ilju(B)}</p><h1 class="who" style="margin-top:6px">${N(A)}와 ${N(B)}</h1></div></div>
      <div class="card" style="text-align:center"><p class="display" style="font-size:64px;line-height:1">${c.sc}</p><p class="h3" style="margin-top:6px">${c.label}</p></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">둘이 모인 오행</h2></div>${tot.map((v, i) => `<div class="elrow" style="--el:${EC[i]}"><b>${S.EL[i]}</b><span class="t"><i style="width:${v / 16 * 100}%"></i></span><em>${v}</em></div>`).join('')}
        <p class="lead small" style="margin-top:12px">${tot.indexOf(0) >= 0 ? `두 사람 모두 ${S.EL[tot.indexOf(0)]}의 기운이 없어요. 함께 있을 때 ${S.ELI[tot.indexOf(0)].act}을 의식적으로 챙기면 좋아요.` : '다섯 기운이 고루 모여 함께 있을 때 균형이 잡혀요.'}</p></section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">끌림과 부딪힘</h2>${open ? '' : `<span class="mk">${PRODUCT.pair.ink}</span>`}</div>
        ${open ? c.why.map(([t, d]) => `<div class="note-rx"><b>${t}</b>${d}</div>`).join('') + `
        <div class="card"><p class="small mute">함께하기 좋은 달</p><div class="bars">${ms.map(x => `<div><i style="height:${x.v}px;background:var(--fire)"></i>${x.m}월</div>`).join('')}</div><p class="lead small" style="margin-top:10px">함께 여행하거나 중요한 이야기를 꺼내기 좋은 달 <b>${bm[0].y}.${bm[0].m}</b>, <b>${bm[1].y}.${bm[1].m}</b> · 말을 아낄 달 <b>${bm[11].y}.${bm[11].m}</b></p></div>
        <div class="card"><p class="small mute">지금 두 사람의 계절</p><p class="lead" style="margin-top:6px">${N(A)}: ${ca ? `${ca.ko} · ${SEASON[ca.label][0]}` : '첫 대운 전'}<br>${N(B)}: ${cb ? `${cb.ko} · ${SEASON[cb.label][0]}` : '첫 대운 전'}</p><p class="lead small" style="margin-top:8px">${ca && cb && ca.label === cb.label ? '같은 계절을 지나고 있어 서로의 고민을 잘 알아줄 수 있어요.' : '서로 다른 계절을 지나는 중이라, 한쪽이 바쁠 때 다른 쪽이 기다려 주는 지혜가 필요해요.'}</p></div>`
        : `<div class="card"><p class="blur lead">${c.why.map(w => w[1]).join(' ')}</p></div><button class="btn seal-b" data-buy style="margin-top:14px">${won(priceOf('pair'))}으로 정밀 궁합 열기</button>`}</section>
      <a class="btn line" href="#/people" style="margin-top:30px">케미 맵으로</a></div>` + nav('#/people');
    bindTop('궁합');
    $app.querySelector('[data-buy]')?.addEventListener('click', () => buy(key, 'pair', () => pair(a, b)));
  }
  function group(h) {
    const sel = LS.get('lastGroup', []);
    if (!sel.length || hsh(sel.slice().sort().join('|')) !== h || !unl('group:' + h)) { location.hash = '#/people'; return; }
    const ss = sel.map(sj), tot = [0, 1, 2, 3, 4].map(i => ss.reduce((a, s) => a + s.elCount[i], 0));
    const pairs = []; ss.forEach((a, i) => ss.forEach((b, j) => { if (j > i) pairs.push([a, b, compat(a, b).sc]); })); pairs.sort((x, y) => y[2] - x[2]);
    const ROLE = ['추진하는 사람', '아이디어를 내는 사람', '살림과 실속을 챙기는 사람', '중심을 잡고 이끄는 사람', '분석하고 정리하는 사람'];
    $app.innerHTML = top('모임 케미') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">GROUP · ${ss.length}명</p><h1 class="who" style="margin-top:6px">${ss.map(N).join(' · ')}</h1></div></div>
      <div class="card" style="text-align:center"><p class="display" style="font-size:56px">${Math.round(pairs.reduce((a, p) => a + p[2], 0) / pairs.length)}</p><p class="lead">모임 평균 케미</p></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">각자의 자리</h2></div>${ss.map(s => `<div class="person" style="--el:${EC[s.dmEl]}"><span class="av">${s.pillars[2][0]}</span><div><b>${N(s)}</b><small>${ROLE[groupTop(s)[0][1]]}</small></div></div>`).join('')}</section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">모임의 오행</h2></div>${tot.map((v, i) => `<div class="elrow" style="--el:${EC[i]}"><b>${S.EL[i]}</b><span class="t"><i style="width:${v / Math.max(...tot) * 100}%"></i></span><em>${v}</em></div>`).join('')}<p class="lead small" style="margin-top:12px">가장 옅은 기운은 ${S.EL[tot.indexOf(Math.min(...tot))]}. 모일 때 ${S.ELI[tot.indexOf(Math.min(...tot))].act}을 함께 하면 분위기가 살아나요.</p></section>
      <section class="sec"><div class="sec-head"><span class="no">03</span><h2 class="h2">짝의 결</h2></div>${pairs.map(([a, b, sc], i) => `<div class="person"><div><b>${N(a)} · ${N(b)}</b><small>${i === 0 ? '가장 잘 맞는 짝' : i === pairs.length - 1 ? '서로 배려가 필요한 짝' : ''}</small><div class="meter"><i style="width:${sc}%"></i></div></div><span class="score">${sc}</span></div>`).join('')}</section>
      <a class="btn line" href="#/people" style="margin-top:30px">케미 맵으로</a></div>` + nav('#/people');
    bindTop('모임 케미');
  }

  /* ── 때 : 길일 달력 · 택일 ── */
  let calY = CY, calM = NOW.getMonth() + 1, calSel = null;
  function timing() {
    const m = mainP(); if (!m) { location.hash = '#/begin'; return; }
    const s = sj(m.code), curMonth = calY === CY && calM === NOW.getMonth() + 1, canSee = curMonth || subOn();
    const first = new Date(calY, calM - 1, 1).getDay(), days = new Date(calY, calM, 0).getDate();
    let cells = DOW.map(d => `<div class="h">${d}</div>`).join('') + '<div></div>'.repeat(first);
    const dayData = {};
    for (let d = 1; d <= days; d++) {
      const x = s.ds(calY, calM, d); dayData[d] = x;
      const lv = x.clash ? 0 : x.total >= 70 ? 4 : x.total >= 58 ? 3 : x.total >= 45 ? 2 : x.total >= 35 ? 1 : 0;
      const isT = calY === CY && calM === NOW.getMonth() + 1 && d === NOW.getDate();
      cells += `<div class="d s${canSee ? lv : 1} ${isT ? 'today' : ''} ${calSel === d ? 'sel' : ''}" data-d="${d}">${d}<small>${canSee ? S.ko(x.gz) : ''}</small></div>`;
    }
    const sd = calSel && canSee ? dayData[calSel] : null;
    const GOOD = ['혼자 집중하는 일, 운동', '기획, 글쓰기, 발표', '계약, 쇼핑, 돈 정리', '면접, 보고, 공식 약속', '공부, 서류, 상담'];
    $app.innerHTML = top('때') + `<div class="page">
      <h1 class="display" style="margin-top:24px;font-size:30px">타이밍이<br>전부니까.</h1>
      <section class="sec" style="margin-top:28px"><div class="sec-head"><span class="no">01</span><h2 class="h2">길일 달력</h2></div>
        <div class="calnav"><button class="ibtn" data-cm="-1">‹</button><b>${calY}. ${String(calM).padStart(2, '0')}</b><button class="ibtn" data-cm="1">›</button></div>
        <div class="cal" style="position:relative">${cells}</div>
        <div class="tags" style="margin-top:10px"><span class="tag f">좋은 날</span><span class="tag">보통</span><span class="tag s">● 부딪히는 날</span></div>
        ${!canSee ? `<div class="card" style="text-align:center"><p class="h3">다른 달은 이용권으로 열려요</p><p class="lead small" style="margin-top:6px">길일 캘린더 30일 이용권 · ${won(SUB_WON)} · 자동결제 없음</p><button class="btn seal-b" id="sub" style="margin-top:12px">이용권 구매하기</button></div>` : ''}
        ${sd ? `<div class="card"><p class="eyebrow">${calY}.${calM}.${calSel} · ${S.ko(sd.gz)}일</p><p class="h3" style="margin-top:6px">${sd.clash ? '내 날과 부딪히는 날이에요' : sd.label} · ${sd.total}</p><p class="lead small" style="margin-top:6px">${sd.ten}의 기운이 드는 날. 어울리는 일: ${GOOD[S.groupOf(sd.ten)]}.${sd.clash ? ' 큰 결정과 다툼은 피하세요.' : ''}</p></div>` : `<p class="small mute" style="margin-top:10px">날짜를 누르면 그날의 결을 보여 드려요.</p>`}</section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">택일</h2>${unl('taekil:' + s.key) ? '<span class="tag f">열림</span>' : `<span class="mk">${PRODUCT.taekil.ink}</span>`}</div>
        <p class="lead small">무엇을 할 날을 찾나요? 앞으로 90일 가운데 ${N(s)}에게 맞는 날을 골라 드려요.</p>
        <div class="pick" id="pp" style="margin-top:12px">${['이사', '계약', '고백·데이트', '면접·시험', '여행', '개업'].map((p, i) => `<button data-p="${i}" class="${i === 0 ? 'on' : ''}">${p}</button>`).join('')}</div>
        <button class="btn" id="tk" style="margin-top:12px">좋은 날 찾기</button><div id="tko"></div></section>
      <section class="sec"><div class="sec-head"><span class="no">03</span><h2 class="h2">열두 달의 때</h2></div><a class="prod" href="#/newyear"><span class="hz">★</span><div><b>${CY + 1} 신년 리포트</b><small>분야별 좋은 달과 조심할 달</small></div><span class="mk">${PRODUCT.newyear.ink}</span></a></section>
    </div>` + nav('#/timing');
    bindTop('때');
    $app.querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { calM += +b.dataset.cm; if (calM < 1) { calM = 12; calY--; } if (calM > 12) { calM = 1; calY++; } calSel = null; timing(); });
    $app.querySelectorAll('[data-d]').forEach(d => d.onclick = () => { calSel = +d.dataset.d; const y = scrollY; timing(); scrollTo(0, y); });
    $app.querySelector('#sub')?.addEventListener('click', () => goCheckout('pass30', () => timing()));
    let pur = 0; $app.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { pur = +b.dataset.p; $app.querySelectorAll('[data-p]').forEach(x => x.classList.toggle('on', x === b)); });
    $app.querySelector('#tk').onclick = () => buy('taekil:' + s.key, 'taekil', () => {
      const W = [['total', 'people'], ['money', 'work'], ['love', 'love'], ['work', 'work'], ['total', 'people'], ['money', 'total']][pur];
      const arr = []; for (let i = 1; i <= 90; i++) { const d = new Date(NOW.getTime() + i * 864e5), x = s.ds(d.getFullYear(), d.getMonth() + 1, d.getDate()); arr.push({ d, x, v: (x[W[0]] + x[W[1]]) / 2 - (x.clash ? 20 : 0) }); }
      arr.sort((p, q) => q.v - p.v);
      const row = (o, bad) => `<div class="r"><b>${o.d.getMonth() + 1}.${o.d.getDate()} (${DOW[o.d.getDay()]})</b><span>${S.ko(o.x.gz)}일 · ${o.x.ten}${o.x.clash ? ' · 부딪힘' : ''}</span><span class="score" style="font-size:17px;${bad ? 'color:var(--fire)' : ''}">${Math.round(o.v)}</span></div>`;
      $app.querySelector('#tko').innerHTML = `<div class="card daylist"><p class="small mute">좋은 날 다섯</p>${arr.slice(0, 5).map(o => row(o)).join('')}<p class="small mute" style="margin-top:14px">피할 날 셋</p>${arr.slice(-3).reverse().map(o => row(o, 1)).join('')}</div>`;
    });
  }

  /* ── 오팔로그 ── */
  function diary() {
    const m = mainP(); if (!m) { location.hash = '#/begin'; return; }
    const s = sj(m.code), list = LS.get('diary', []), todayE = list.find(e => e.date === TODAY), t = s.ds(NOW.getFullYear(), NOW.getMonth() + 1, NOW.getDate());
    const st = { mood: todayE?.mood || 0, tags: new Set(todayE?.tags || []) };
    const MOOD = [['1', '별로'], ['2', '그럭'], ['3', '보통'], ['4', '좋음'], ['5', '최고']];
    let stats = '';
    if (list.length >= 5) {
      const byG = [0, 1, 2, 3, 4].map(g => { const es = list.filter(e => S.groupOf(e.ten) === g); return [g, es.length, es.length ? es.reduce((a, e) => a + e.mood, 0) / es.length : 0]; });
      const xs = list.map(e => e.score), ys = list.map(e => e.mood), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
      const cov = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0), r = cov / Math.sqrt(xs.reduce((a, x) => a + (x - mx) ** 2, 0) * ys.reduce((a, y) => a + (y - my) ** 2, 0) || 1);
      const top1 = byG.filter(g => g[1]).sort((a, b) => b[2] - a[2])[0];
      const GN = ['나를 세우는 날(비겁)', '표현하는 날(식상)', '돈이 도는 날(재성)', '책임지는 날(관성)', '배우는 날(인성)'];
      stats = `<section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">나에게 맞는 날</h2></div>
        <div class="card"><p class="small mute">날의 종류별 평균 기분 (${list.length}일 기록)</p><div class="bars">${byG.map(([g, n, v]) => `<div><i style="height:${n ? v * 18 : 2}px"></i>${['비겁', '식상', '재성', '관성', '인성'][g]}<br>${n ? v.toFixed(1) : '-'}</div>`).join('')}</div></div>
        <p class="prose" style="margin-top:14px">${N(s)}의 기분이 가장 맑았던 날은 <b>${GN[top1[0]]}</b>이었어요. 그날의 운세 점수와 기분은 ${Math.abs(r) < .2 ? '거의 따로 움직였어요. 운보다 스스로의 리듬이 더 중요한 사람이에요.' : r > 0 ? `함께 움직이는 편이에요(상관 ${r.toFixed(2)}). 길일 달력을 일정에 활용해 보세요.` : `반대로 움직였어요(상관 ${r.toFixed(2)}). 남들이 쉬는 날에 오히려 힘이 나는 사람이에요.`}</p></section>`;
    }
    $app.innerHTML = top('기록') + `<div class="page">
      <h1 class="display" style="margin-top:24px;font-size:30px">하루 한 줄,<br>쌓이면 패턴이 돼요.</h1>
      <section class="sec" style="margin-top:28px"><div class="sec-head"><span class="no">01</span><h2 class="h2">오늘의 한 줄</h2></div>
        <p class="small mute">${TODAY} · ${S.ko(t.gz)}일 · ${t.ten}의 날 · 운 ${t.total}</p>
        <p class="small" style="margin:16px 0 8px;font-weight:600">오늘 기분은 몇 점?</p><div class="moods">${MOOD.map(([z, n], i) => `<button data-m="${i + 1}" class="${st.mood === i + 1 ? 'on' : ''}">${z}<small>${n}</small></button>`).join('')}</div>
        <p class="small" style="margin:16px 0 8px;font-weight:600">오늘 있었던 일</p><div class="pick">${['일', '돈', '사람', '사랑', '건강', '휴식', '배움'].map(k => `<button data-t="${k}" class="${st.tags.has(k) ? 'on' : ''}">${k}</button>`).join('')}</div>
        <textarea class="field" id="memo" style="margin-top:12px" maxlength="200" placeholder="짧게 적어 두면 나중에 패턴이 보여요">${esc(todayE?.memo || '')}</textarea>
        <button class="btn" id="sv" style="margin-top:10px">${todayE ? '고쳐 적기' : '적어 두기'}</button></section>
      ${stats || `<section class="sec"><div class="card"><p class="lead small">다섯 날을 적으면 ‘나에게 맞는 날’의 패턴을 그려 드려요. (지금 ${list.length}일)</p><button class="btn line sm" id="demo" style="margin-top:10px">예시 기록 14일로 미리 보기</button></div></section>`}
      <section class="sec"><div class="sec-head"><span class="no">03</span><h2 class="h2">지난 기록</h2>${list.length ? '<button class="small mute" id="clr">모두 지우기</button>' : ''}</div>
        ${list.slice(0, 30).map(e => `<div class="entry"><div class="d"><span>${e.date} · ${S.ko(e.gz)}일 · ${e.ten}</span><span>${MOOD[e.mood - 1][0]} ${MOOD[e.mood - 1][1]}${e.demo ? ' · 예시' : ''}</span></div>${e.memo || e.tags.length ? `<p>${e.tags.map(t => `<span class="tag" style="margin-right:4px">${t}</span>`).join('')}${esc(e.memo || '')}</p>` : ''}</div>`).join('') || '<p class="lead small">아직 기록이 없어요.</p>'}</section>
    </div>` + nav('#/diary');
    bindTop('오팔로그');
    $app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { st.mood = +b.dataset.m; $app.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('on', x === b)); });
    $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const k = b.dataset.t; st.tags.has(k) ? st.tags.delete(k) : st.tags.add(k); b.classList.toggle('on'); });
    $app.querySelector('#sv').onclick = () => { if (!st.mood) return toast('기분을 골라 주세요'); const l = LS.get('diary', []).filter(e => e.date !== TODAY); l.unshift({ date: TODAY, mood: st.mood, tags: [...st.tags], memo: $app.querySelector('#memo').value.trim(), gz: t.gz, score: t.total, ten: t.ten }); LS.set('diary', l); toast('오늘을 적어 두었어요'); diary(); };
    $app.querySelector('#demo')?.addEventListener('click', () => { const l = LS.get('diary', []); for (let i = 1; i <= 14; i++) { const d = new Date(NOW.getTime() - i * 864e5), ds = ymd(d); if (l.some(e => e.date === ds)) continue; const x = s.ds(d.getFullYear(), d.getMonth() + 1, d.getDate()); l.push({ date: ds, mood: Math.max(1, Math.min(5, Math.round(x.total / 22 + (Math.random() * 2 - 1)))), tags: [], memo: '', gz: x.gz, score: x.total, ten: x.ten, demo: 1 }); } l.sort((a, b) => b.date.localeCompare(a.date)); LS.set('diary', l); diary(); });
    $app.querySelector('#clr')?.addEventListener('click', () => { if (confirm('기록을 모두 지울까요?')) { LS.set('diary', []); diary(); } });
  }

  /* ── 오늘 · Q&A ── */
  function today() {
    const m = mainP(); if (!m) { location.hash = '#/begin'; return; }
    const s = sj(m.code), t = s.ds(NOW.getFullYear(), NOW.getMonth() + 1, NOW.getDate()), g = S.groupOf(t.ten), Y = S.ELI[s.yong];
    const MSG = [['내 뜻이 강해지는 날', '경쟁보다 협력이 이득이에요. 혼자 정하지 말고 한 번 더 물어보세요.'], ['표현이 살아나는 날', '떠오르는 생각을 적어 두세요. 말 한마디가 기회를 만들어요.'], ['돈이 오가는 날', '작은 기회를 챙기되, 충동적인 지출은 하루 미루세요.'], ['책임이 생기는 날', '약속 시간과 마감을 지키면 신뢰가 쌓여요.'], ['배움이 붙는 날', '책, 강의, 서류가 잘 풀려요. 계약서는 꼼꼼히 읽으세요.']];
    const freeLeft = LS.get('qt', '') !== TODAY;
    $app.innerHTML = top('오늘') + `<div class="page"><section style="text-align:center;padding:36px 0 10px"><p class="eyebrow">${TODAY} · ${S.ko(t.gz)}일 · ${t.gz}</p><p class="display" style="font-size:88px;line-height:1;margin-top:14px">${t.total}</p><p class="h3" style="margin-top:10px">${t.clash ? '내 날과 부딪히는 날' : MSG[g][0]}</p></section>
      ${verdict(t.clash ? (brush() === 'soft' ? '오늘은 한 박자 쉬어 가도 괜찮아요.' : '오늘은 큰 결정 금지. 말도 반만.') : MSG[g][1], true, '오늘의 한마디')}
      <div class="card">${[['money', '돈'], ['love', '사랑'], ['work', '일'], ['people', '사람']].map(([k, n]) => `<div class="elrow" style="--el:var(--text)"><b style="font-size:13px;font-family:var(--sans)">${n}</b><span class="t"><i style="width:${t[k]}%"></i></span><em>${t[k]}</em></div>`).join('')}</div>
      <div class="card"><dl class="kv"><dt>색</dt><dd>${Y.color}</dd><dt>방향</dt><dd>${Y.dir}</dd><dt>숫자</dt><dd>${Y.num}</dd><dt>곁에 둘 것</dt><dd>${Y.item}</dd></dl></div>
      <a class="today-strip" href="#/ask"><span class="seal" style="width:42px;height:42px;font-size:18px">Q</span><div style="flex:1"><b>오늘의 무료 질문</b><p class="small mute">${freeLeft ? '하루 한 번 무료로 물을 수 있어요' : '오늘은 사용했어요 · 내일 다시 채워져요'}</p></div><span class="mute">›</span></a>
      <a class="btn line" href="#/diary" style="margin-top:12px">오늘을 기록하기</a></div>` + nav('#/today');
    bindTop('오늘의 운'); bindVerdict();
  }
  function ask() {
    const m = mainP(); if (!m) { location.hash = '#/begin'; return; }
    const s = sj(m.code), hist = LS.get('asks', []), freeLeft = LS.get('qt', '') !== TODAY;
    $app.innerHTML = top('Q&A') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">ASK</p><h1 class="who" style="margin-top:6px">무엇이<br>궁금하세요?</h1></div></div>
      <div class="card"><p class="small" style="font-weight:700;margin-bottom:4px">궁금한 걸 골라 주세요</p>${qPicker()}<textarea class="field" id="q" maxlength="120" style="min-height:64px;margin-top:10px" placeholder="보기에 없으면 직접 적어도 돼요"></textarea><button class="btn" id="go" style="margin-top:10px">${freeLeft ? '무료로 묻기 (오늘 1회)' : (LS.get('askc', 0) > 0 ? `추가 질문권으로 묻기 (${LS.get('askc', 0)}회 남음)` : `${won(priceOf('ask'))}으로 묻기`)}</button>
        <p class="small mute" style="margin-top:10px">무료 질문은 매일 자정에 한 번씩 다시 채워져요.</p></div>
      <div class="qa">${hist.map(([q, a, d]) => `<div class="m me">${esc(q)}</div><div class="m ai">${a}<span class="small mute" style="display:block;margin-top:6px">${d}</span></div>`).join('')}</div></div>` + nav('');
    bindTop('Q&A'); bindPicker($app, $app.querySelector('#q'));
    $app.querySelector('#go').onclick = () => {
      const q = $app.querySelector('#q').value.trim(); if (!q) return toast('질문을 골라 주세요');
      const done = () => { const h = LS.get('asks', []); h.unshift([q, answer(s, q), TODAY]); LS.set('asks', h.slice(0, 30)); ask(); };
      if (LS.get('qt', '') !== TODAY) { LS.set('qt', TODAY); done(); }
      else buy('ask:' + Date.now(), 'ask', done);
    };
  }

  /* ── 지갑 · 보관함 · 안내 ── */
  function shop() {
    const askc = LS.get('askc', 0);
    $app.innerHTML = top('가격') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">PRICE</p><h1 class="who" style="margin-top:6px">모든 리포트 ${won(INK_WON)}</h1><p class="lead small" style="margin-top:6px">충전 없이, 보고 싶은 리포트만 그때그때 결제해요. 결제하면 바로 열려요.</p></div></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">가격</h2></div>${Object.entries(PRODUCT).map(([k, p]) => `<div class="prod"><div><b>${p.name}</b><small>${p.desc}</small></div><b class="price">${won(priceOf(k))}</b></div>`).join('')}
        <a class="prod" href="#/checkout/pass30"><div><b>길일 캘린더 30일 이용권</b><small>모든 달의 길일 보기 · 자동결제 없음</small></div><span class="tag">${subOn() ? new Date(LS.get('sub', 0)).toLocaleDateString('ko-KR') + '까지' : won(SUB_WON)}</span></a>
        ${askc ? `<p class="lead small" style="margin-top:10px">남은 추가 질문권: <b>${askc}회</b></p>` : ''}
        <p class="notice">자동결제(정기결제)는 없어요. 결제한 리포트는 이 기기에서 계속 볼 수 있어요. <a href="#/refund" style="color:var(--water)">환불 규정</a></p></section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">결제 내역</h2></div>${LS.get('orders', []).map(o => `<div class="prod"><div><b>${esc(o.orderName)}${o.mode === 'test' ? ' <span class="tag s" style="padding:2px 7px">테스트</span>' : ''}</b><small>${new Date(o.approvedAt).toLocaleString('ko-KR')} · ${esc(o.method || '')} · ${esc(o.orderId)}</small></div><div style="flex:none;text-align:right"><b>${won(o.amount)}</b>${o.receiptUrl ? `<br><a class="small" style="color:var(--water)" href="${esc(o.receiptUrl)}" target="_blank" rel="noopener">영수증</a>` : ''}</div></div>`).join('') || '<p class="lead small">아직 결제 내역이 없어요.</p>'}</section></div>` + nav('');
    bindTop('가격');
  }

  function library() {
    const list = profiles(), u = LS.get('unl', {});
    $app.innerHTML = top('보관함') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">ARCHIVE</p><h1 class="who" style="margin-top:6px">보관함</h1></div></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">사람들</h2></div>${list.map(p => { const s = sj(p.code); return `<div class="person" style="--el:${EC[s.dmEl]}"><span class="av">${s.pillars[2][0]}</span><div><b>${N(s)}</b> <span class="tag" style="padding:1px 7px">${esc(p.rel)}</span><small>${s.solarStr} · ${ilju(s)}일주${unl('report:' + s.key) ? ' · 전권 열림' : ''}</small></div><a class="btn line sm" href="#/me/${p.code}">리포트</a>${p.me ? '<a class="btn line sm" href="#/begin/edit">수정</a>' : `<button class="btn line sm" data-main="${p.code}">나로</button><button class="small mute" data-del="${p.code}">삭제</button>`}</div>`; }).join('') || '<p class="lead small">아직 없어요.</p>'}</section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">열어 둔 풀이</h2></div><p class="lead small">${Object.keys(u).filter(k => !k.startsWith('ask:')).length}개 · 이 기기에 평생 보관돼요.</p></section>
      <p class="notice">로그인 기능이 붙으면 다른 기기에서도 그대로 열 수 있어요.</p></div>` + nav('');
    bindTop('보관함');
    $app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (!confirm('삭제할까요?')) return; LS.set('profiles', profiles().filter(p => p.code !== b.dataset.del)); library(); });
    $app.querySelectorAll('[data-main]').forEach(b => b.onclick = () => { const l = profiles(); l.forEach(p => { p.me = p.code === b.dataset.main; if (p.me) p.rel = '나'; }); LS.set('profiles', l); toast('기준 사람을 바꿨어요'); library(); });
  }
  function addFromLink(code) { try { const s = sj(code); if (!mainP()) { addProfile(code, true); toast('오팔을 열었어요'); location.hash = '#/me'; return; } addProfile(code, false, '친구'); toast(`${s.name}님을 케미 맵에 더했어요`); } catch { toast('링크를 읽을 수 없어요'); } location.hash = '#/people'; }
  function doc(kind) {
    const D = {
      faq: ['자주 묻는 질문', [['사주는 어떻게 계산하나요?', '절기를 기준으로 달을 나누는 만세력으로 여덟 글자를 세워요. 서울의 경도에 맞춰 태어난 시각을 30분 보정하고, 음력과 윤달은 양력으로 바꿔 계산해요.'], ['같은 사주인데 다른 곳과 결과가 달라요', '자시(밤 11시~1시) 처리, 시각 보정, 대운 시작 나이 계산법이 곳마다 달라요. 오팔은 계산 기준을 이 페이지에 공개해요.'], ['태어난 시간을 몰라도 되나요?', '네. 시의 두 글자를 빼고 여섯 글자로 풀어요.'], ['가격은 얼마인가요?', `모든 리포트가 ${won(INK_WON)}이에요. 충전 없이 보고 싶은 리포트만 결제하면 바로 열려요. 자동결제는 없어요.`], ['무료로 볼 수 있는 건요?', '무료 리포트(여덟 글자, 타고난 결, 인생의 계절, 지나온 해), 케미 맵와 궁합 점수, 이번 달 길일 달력, 오늘의 운, 오팔로그, 하루 한 번 Q&A이에요.']]],
      terms: ['이용약관', [['제1조 목적', '이 약관은 OPAL(이하 서비스)이 제공하는 사주 풀이 디지털 콘텐츠의 이용 조건과 절차, 회사와 이용자의 권리·의무를 정해요.'], ['제2조 서비스 내용', '이용자가 입력한 생년월일·태어난 시간·출생지를 바탕으로, 명리학 계산 규칙에 따라 소프트웨어가 자동으로 만든 풀이 리포트(무료 요약, 풀 리포트, 신년 리포트, 궁합, 택일, 추가 질문 등)를 화면으로 제공해요. 사람이 1:1로 상담하는 서비스가 아니에요.'], ['제3조 서비스의 성격', '풀이는 명리학 해석을 바탕으로 한 참고·오락용 콘텐츠이며, 미래를 확정적으로 예측하거나 결과를 보장하지 않아요. 건강·법률·투자·진로 등 중요한 결정은 반드시 해당 분야 전문가와 상의해 주세요.'], ['제4조 이용 요금과 결제', '무료 요약은 무료로 볼 수 있고, 유료 리포트는 각 화면에 표시된 가격(리포트 1개 2,990원 등)을 결제하면 즉시 열려요. 결제는 전자결제대행사(PG)를 통해 이루어지며 자동결제(정기결제)는 없어요.'], ['제5조 청약철회와 환불', '유료 리포트는 결제 즉시 제공이 끝나는 디지털 콘텐츠라 전자상거래법 제17조 제2항에 따라 결제 후 청약철회가 제한되며, 결제 전에 이를 안내하고 동의를 받아요. 다만 리포트가 열리지 않거나 중복 결제되는 등 제공에 문제가 있으면 전액 환불해요. 자세한 내용은 환불 규정을 따라요.'], ['제6조 미성년자 이용', '만 19세 미만 이용자가 결제하려면 법정대리인(부모님 등)의 동의가 필요해요. 법정대리인의 동의 없이 이루어진 미성년자의 결제는 본인 또는 법정대리인이 취소할 수 있어요.'], ['제7조 이용자의 의무', '다른 사람의 결제수단을 무단으로 쓰거나, 서비스를 비정상적으로 이용하거나, 콘텐츠를 허락 없이 복제·판매해서는 안 돼요. 이를 어기면 이용이 제한될 수 있어요.'], ['제8조 저작권', '서비스의 화면, 문장, 그래프 등 콘텐츠의 저작권은 서비스 운영자에게 있어요. 개인적으로 보거나 공유하는 것은 괜찮지만, 상업적으로 쓰려면 사전 동의가 필요해요.'], ['제9조 데이터 보관', '입력한 사주 정보와 열람 기록은 이용자의 브라우저에 저장돼요. 브라우저 데이터를 지우거나 다른 기기를 쓰면 열람 기록이 보이지 않을 수 있으니, 이 경우 주문번호로 문의해 주세요.'], ['제10조 책임의 제한', '천재지변, 통신 장애 등 운영자가 통제할 수 없는 사유로 서비스를 제공하지 못한 경우에는 책임이 제한돼요. 풀이 내용을 근거로 한 이용자의 판단과 그 결과에 대해서는 책임지지 않아요.'], ['제11조 분쟁 해결', '서비스 이용과 관련한 불만은 고객센터로 접수하면 영업일 기준 3일 이내 답변해요. 해결되지 않으면 한국소비자원, 전자거래분쟁조정위원회 등에 조정을 신청할 수 있어요.'], ['부칙', '이 약관은 2026년 12월 4일부터 적용돼요.']]],
      privacy: ['개인정보처리방침', [['사주 정보', '이름(별명)·생년월일시·성별은 서버로 보내지 않고 이용자의 브라우저에만 저장해요. 브라우저 데이터를 지우면 함께 사라져요.'], ['결제 정보', '결제는 전자결제대행사(PG)가 처리하며, OPAL은 카드번호를 받거나 저장하지 않아요. 주문번호·결제금액·결제수단·승인시각만 결제 확인과 환불 처리를 위해 사용해요.'], ['보관 기간', '전자상거래법에 따라 대금결제 및 재화 공급 기록은 5년, 소비자 불만·분쟁 처리 기록은 3년 보관해요.'], ['문의', '개인정보 보호책임자: (입력) · 이메일: (입력)']]],
      refund: ['환불 규정', [['리포트', '리포트는 결제하는 즉시 열리는 디지털 콘텐츠예요. 전자상거래법 제17조 제2항에 따라 결제 후에는 청약철회가 제한되며, 결제 전에 이 내용을 안내하고 동의를 받아요.'], ['전액 환불되는 경우', '결제했는데 리포트가 열리지 않거나, 중복 결제되는 등 서비스 제공에 문제가 있으면 전액 환불해요.'], ['30일 이용권', '결제 후 7일 이내이고 다른 달 캘린더를 한 번도 열어 보지 않았다면 전액 환불돼요.'], ['추가 질문권', '결제 후 7일 이내, 사용하지 않은 질문권은 전액 환불돼요.'], ['자동결제', '자동결제(정기결제)는 없어요.'], ['신청 방법', '고객센터 이메일로 주문번호(결제 내역에서 확인)와 함께 요청해 주세요. 영업일 기준 3일 이내 처리해요.']]]
    }[kind];
    $app.innerHTML = top(D[0]) + `<div class="page"><h1 class="display" style="margin-top:30px;font-size:30px">${D[0]}</h1>${D[1].map(([q, a]) => `<div class="card flat"><p class="h3">${q}</p><p class="lead small" style="margin-top:8px">${a}</p></div>`).join('')}</div>` + nav('');
    bindTop(D[0]);
  }

  /* ── router ── */
  /* ── 관리자 ── */
  function admin() {
    if (!ADMIN) {
      $app.innerHTML = top('관리자') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">ADMIN</p><h1 class="who" style="margin-top:6px">관리자 로그인</h1><p class="lead small">관리자 토큰을 넣어 주세요.</p></div></div>
        <input class="field" id="tk" type="password" autocomplete="current-password" placeholder="관리자 토큰" style="margin-top:18px"><div class="err" id="er"></div><button class="btn" id="go" style="margin-top:12px">들어가기</button></div>` + nav('');
      bindTop('관리자');
      const go = async () => { const tok = document.getElementById('tk').value.trim(); const r = tok && await verifyAdmin(tok); if (!r) { document.getElementById('er').textContent = '토큰이 맞지 않아요'; return; } LS.set('admin', tok); ADMIN = r; toast('관리자 모드가 켜졌어요'); admin(); };
      document.getElementById('go').onclick = go; document.getElementById('tk').onkeydown = e => { if (e.key === 'Enter') go(); };
      return;
    }
    const cust = LS.get('adminCustomer', false), m = mainP();
    $app.innerHTML = top('관리자') + `<div class="page"><div class="cover" style="grid-template-columns:1fr"><div><p class="eyebrow">ADMIN</p><h1 class="who" style="margin-top:6px">관리자 테스트 도구</h1><p class="lead small">이 기기에서만 적용돼요. 손님 화면에는 영향이 없어요.</p></div></div>
      <section class="sec"><div class="sec-head"><span class="no">01</span><h2 class="h2">보기 모드</h2></div>
        <div class="seg"><button data-v="0" class="${cust ? '' : 'on'}">관리자 (전부 열림)</button><button data-v="1" class="${cust ? 'on' : ''}">손님처럼 보기</button></div>
        <p class="small mute" style="margin-top:8px">관리자 모드에서는 모든 리포트·궁합·택일·이용권이 결제 없이 열려요. ‘손님처럼 보기’로 바꾸면 무료 화면과 잠금, 결제 흐름을 그대로 볼 수 있어요.</p></section>
      <section class="sec"><div class="sec-head"><span class="no">02</span><h2 class="h2">결제 테스트</h2></div>
        <div class="card"><dl class="kv"><dt>결제 모드</dt><dd>${ADMIN.payMode === 'live' ? '실결제 (라이브)' : '테스트 (실제 청구 없음)'}</dd><dt>연동 방식</dt><dd>${ADMIN.clientKeyType}</dd><dt>추가 질문권</dt><dd>${LS.get('askc', 0)}회</dd></dl></div>
        
        <a class="btn sm" href="#/checkout/rreport" onclick="sessionStorage.setItem('op_ukey','report:admintest')" style="margin-top:8px">${won(2990)} 결제창 테스트</a>
        <p class="small mute" style="margin-top:8px">테스트 모드에서는 결제창에서 끝까지 진행해도 실제로 돈이 나가지 않아요. 내역은 토스페이먼츠 개발자센터에서 볼 수 있어요.</p></section>
      <section class="sec"><div class="sec-head"><span class="no">03</span><h2 class="h2">데이터</h2></div>
        <div class="grid2"><a class="btn line sm" href="${m ? '#/begin/edit' : '#/begin'}">${m ? '내 정보 수정' : '내 오팔 만들기'}</a><button class="btn line sm" data-lock>열어 둔 리포트 잠그기</button></div>
        <button class="btn line sm" data-reset style="margin-top:8px">이 기기 데이터 모두 지우기 (처음 방문처럼)</button></section>
      <button class="small mute" data-out style="margin-top:24px;text-decoration:underline">관리자 모드 끄기</button></div>` + nav('');
    bindTop('관리자');
    $app.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { LS.set('adminCustomer', b.dataset.v === '1'); toast(b.dataset.v === '1' ? '손님 화면으로 봐요' : '관리자 모드로 봐요'); admin(); });
    
    $app.querySelector('[data-lock]').onclick = () => { if (!confirm('이 기기에서 열어 둔 리포트를 모두 잠글까요?')) return; LS.set('unl', {}); LS.set('sub', 0); toast('잠갔어요'); admin(); };
    $app.querySelector('[data-reset]').onclick = () => { if (!confirm('프로필, 결제 내역, 열어 둔 리포트를 모두 지울까요? 관리자 로그인은 유지돼요.')) return; const tok = LS.get('admin', null); Object.keys(localStorage).filter(k => k.startsWith('op_')).forEach(k => localStorage.removeItem(k)); LS.set('admin', tok); toast('지웠어요'); admin(); };
    $app.querySelector('[data-out]').onclick = () => { LS.set('admin', null); LS.set('adminCustomer', false); ADMIN = null; toast('관리자 모드를 껐어요'); location.hash = '#/'; };
  }

  function route() {
    const h = location.hash.slice(1) || '/', [p, qs] = h.split('?'), a = p.split('/').filter(Boolean), ch = new URLSearchParams(qs || '').get('ch');
    window.scrollTo(0, 0);
    try {
      switch (a[0]) {
        case undefined: return home();
        case 'begin': return begin(a[1]);
        case 'invite': return begin('invite', decodeURIComponent(a[1] || '친구'));
        case 'add': return addFromLink(a[1]);
        case 'me': return me(a[1]);
        case 'full': return full(a[1], ch);
        case 'newyear': return newyear(a[1]);
        case 'people': return people();
        case 'pair': return pair(a[1], a[2]);
        case 'group': return group(a[1]);
        case 'timing': return timing();
        case 'diary': return diary();
        case 'today': return today();
        case 'ask': return ask();
        case 'shop': return shop();
        case 'checkout': return checkout(a[1]);
        case 'library': return library();
        case 'admin': return admin();
        case 'faq': case 'terms': case 'privacy': case 'refund': return doc(a[0]);
        default: return home();
      }
    } catch (e) { console.error(e); $app.innerHTML = top() + `<div class="page"><p class="lead" style="margin-top:40px">문제가 생겼어요: ${esc(e.message)}</p><a class="btn" href="#/" style="margin-top:16px">처음으로</a></div>`; bindTop(''); }
  }
  window.addEventListener('hashchange', route);
  route();
  { const tok = LS.get('admin', null); if (tok) verifyAdmin(tok).then(r => { if (r) { ADMIN = r; route(); } else LS.set('admin', null); }); }
})();
