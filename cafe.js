// 네이버 카페 "아름다운 내집갖기" › 오늘의 실거래가 게시판에 수도권 글 1편 (launchd com.hanbogi.home-cafe 07:10·13·18시)
// 글은 build.js가 history/cafe/YYYY-MM-DD.json에 만들어 두고, 여기서 사이트 화면을 캡처해 함께 올린다.
// node cafe.js auth  — 처음 한 번: 네이버 로그인 동의 → refresh 토큰을 키체인에 저장
// node cafe.js       — 오늘 글 올리기(하루 1편, history/cafe/posted.txt로 중복 방지)
// node cafe.js --dry — 올리지 않고 미리보기 HTML을 Chrome으로 연다
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const SITE = 'https://home.hanbogi.com', CLUB = 10955043, MENU = 3546, CB = 'http://localhost:8765/callback';
const CD = path.join(__dirname, 'history', 'cafe'), POSTED = path.join(CD, 'posted.txt');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const key = (s) => execFileSync('security', ['find-generic-password', '-a', 'hanbogi', '-s', s, '-w']).toString().trim();
const setKey = (s, v) => execFileSync('security', ['add-generic-password', '-U', '-a', 'hanbogi', '-s', s, '-w', v]);
const ID = key('naver-cafe-client-id'), SECRET = key('naver-cafe-secret');

async function token(params) {
  const r = await fetch('https://nid.naver.com/oauth2.0/token?' + new URLSearchParams({ client_id: ID, client_secret: SECRET, ...params }));
  const j = await r.json();
  if (!j.access_token) throw new Error('토큰 실패: ' + (j.error_description || j.error || r.status));
  if (j.refresh_token) setKey('naver-cafe-refresh', j.refresh_token);
  return j.access_token;
}

function auth() {
  const state = Math.random().toString(36).slice(2);
  const srv = http.createServer(async (req, res) => {
    const u = new URL(req.url, CB);
    if (u.pathname !== '/callback') return res.end();
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    try {
      if (u.searchParams.get('state') !== state) throw new Error('state 불일치');
      await token({ grant_type: 'authorization_code', code: u.searchParams.get('code'), state });
      res.end('<h2>연결됐어요. 이 창은 닫으셔도 돼요.</h2>'); console.log('refresh 토큰 저장 완료');
    } catch (e) { res.end('<h2>실패: ' + e.message + '</h2>'); console.error(e.message); }
    srv.close();
  }).listen(8765, () => {
    const url = 'https://nid.naver.com/oauth2.0/authorize?' + new URLSearchParams({ response_type: 'code', client_id: ID, redirect_uri: CB, state, auth_type: 'reprompt' }); // reprompt: 카페 글쓰기 항목 동의를 다시 받는다
    execFileSync('open', ['-a', 'Google Chrome', url]);
    console.log('Chrome에서 동의를 눌러 주세요 (5분 대기)');
  });
  setTimeout(() => { console.error('시간 초과'); process.exit(1); }, 300000).unref();
}

// 표지: 한눈실거래 프로필과 같은 진청록·흰 집·주황 상승선·노랑 강조. 지역 이름과 그날 숫자 3개를 크게
const coverHtml = (c) => `<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:820px;height:520px;background:#1d5c63;color:#fff;font-family:'Apple SD Gothic Neo',sans-serif;position:relative;overflow:hidden}
.bg{position:absolute;right:-60px;bottom:-40px;width:520px;opacity:.10}
.top{position:absolute;left:56px;top:44px;display:flex;align-items:center;gap:14px;font-size:26px;font-weight:700}
.top b{color:#f6c453}.date{margin-left:14px;padding:4px 14px;border:2px solid rgba(255,255,255,.5);border-radius:999px;font-size:20px;font-weight:600}
h1{position:absolute;left:56px;top:118px;margin:0;font-size:${c.n.length > 6 ? 76 : 96}px;font-weight:800;letter-spacing:-2px}
h2{position:absolute;left:60px;top:${c.n.length > 6 ? 214 : 236}px;margin:0;font-size:46px;font-weight:800;color:#f6c453}
.stats{position:absolute;left:56px;right:56px;bottom:48px;display:flex;gap:14px}
.s{flex:1;background:rgba(255,255,255,.12);border-radius:16px;padding:14px 18px}.s i{display:block;font-style:normal;font-size:18px;opacity:.85}.s b{font-size:34px}.s b.o{color:#ff8a5c}
</style><body>
<svg class="bg" viewBox="0 0 100 80"><path d="M50 4 L94 40 H84 V76 H16 V40 H6 Z" fill="#fff"/></svg>
<div class="top"><svg width="40" height="34" viewBox="0 0 100 80"><path d="M50 4 L94 40 H84 V76 H16 V40 H6 Z" fill="#fff"/><path d="M26 60 L44 48 L54 54 L76 32" stroke="#f07a3c" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>한눈<b>실거래</b><span class="date">${c.date}</span></div>
<h1>${c.n}</h1><h2>아파트 실거래가</h2>
<svg style="position:absolute;right:70px;top:120px" width="210" height="130" viewBox="0 0 210 130"><path d="M8 118 L70 72 L110 92 L196 14" stroke="#f07a3c" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M160 10 L200 10 L200 50" stroke="#f07a3c" stroke-width="14" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<div class="stats"><div class="s"><i>최근 2주 거래</i><b>${c.recent}건</b></div><div class="s"><i>2주 최고가</i><b>${c.top ? c.top[1] : '-'}</b></div><div class="s"><i>2주 신고가</i><b class="o">${c.recs}건</b></div></div>
</body>`;

// 월별 중위가 추이 선 (마지막 점 강조). 2개월 미만이면 빈칸
const spark = (ps) => {
  if (!ps || ps.length < 2) return '<div class="nos">추이 없음</div>';
  const W = 150, H = 76, lo = Math.min(...ps), hi = Math.max(...ps);
  const xy = ps.map((v, i) => [4 + i * (W - 8) / (ps.length - 1), H - 6 - (hi === lo ? (H - 12) / 2 : (v - lo) * (H - 12) / (hi - lo))].map((n) => n.toFixed(1)));
  const [lx, ly] = xy[xy.length - 1];
  return `<svg width="${W}" height="${H}"><polyline fill="none" stroke="#3b6fd8" stroke-width="3" stroke-linejoin="round" points="${xy.map((p) => p.join(',')).join(' ')}"/><circle cx="${lx}" cy="${ly}" r="6" fill="#3b6fd8"/></svg>`;
};
const pfH = (e) => `${e.p} <s>(${e.f}층)</s><u>${e.d}</u>`;
// 요약 카드: 그 지역 신고가·주요 거래 5건. 사이트 거래 카드처럼 추이·직전거래·3년 최고/최저·전세까지 (10-31 사용자: 가격만 있으면 밋밋)
const sumHtml = (c, rows) => `<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:820px;background:#f6f7f9;font-family:'Apple SD Gothic Neo',sans-serif;color:#1b2430;padding:28px 30px;box-sizing:border-box}
h3{margin:0 0 16px;font-size:30px}h3 span{color:#1d5c63}
.r{display:flex;gap:18px;background:#fff;border:1px solid #e3e7ec;border-top:5px solid #1d5c63;border-radius:14px;padding:18px 22px;margin-bottom:14px}
.l{width:150px;text-align:center}.rk{display:block;font-size:22px;font-weight:800;margin-bottom:6px}.nos{color:#9aa5b1;font-size:15px;padding-top:24px}
.m{flex:1;min-width:0}.a{font-size:25px;font-weight:800}.at{font-size:15px;color:#5d6b7a;margin:2px 0 8px}
.f{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;background:#fde8e4;color:#d6322a;font-size:15px;font-weight:700;vertical-align:4px}
.p{font-size:34px;font-weight:800;margin-bottom:8px}.p em{font-style:normal;font-size:21px;margin-left:10px;color:#2f5fd0}.p em.up{color:#d6322a}
.ch{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.ch span{border:1.5px solid #d5dbe2;border-radius:8px;padding:3px 10px;font-size:17px;font-weight:700}.ch .py{color:#2f5fd0;background:#eef3fd;border-color:#c9d8f6}
.kv{display:grid;grid-template-columns:96px 1fr;gap:6px 10px;background:#f6f7f9;border-radius:10px;padding:10px 14px;font-size:17px}
.kv dt{font-weight:800;color:#5d6b7a}.kv dt.hi{color:#d6322a}.kv dt.j{color:#13895a}.kv dd{margin:0;font-weight:700}
.kv s{text-decoration:none;color:#8a96a3;font-weight:500}.kv u{text-decoration:none;color:#8a96a3;font-weight:500;float:right}.kv b{margin-left:6px;padding:1px 8px;border-radius:6px;font-size:14px;background:#fde8e4;color:#d6322a}.kv b.g{background:#e3f5ec;color:#13895a}
</style><body><h3><span>${c.n}</span> 주요 거래 한눈에</h3>
${rows.map((x, i) => `<div class="r"><div class="l"><b class="rk">${i + 1}위</b>${spark(x.sp)}</div><div class="m">
<div class="a">${x.a}${x.r ? '<span class="f">신고가</span>' : ''}</div><div class="at">${x.at}</div>
<div class="p">${x.w || x.p}${x.c ? `<em class="${x.c.up ? 'up' : ''}">${x.c.t}</em>` : ''}</div>
<div class="ch"><span>${x.f ? x.f + '층' : ''}</span><span>전용 ${x.are || x.ar}㎡</span>${x.py ? `<span class="py">${x.py}평형</span>` : ''}<span>계약 ${x.d}</span></div>
${x.pv !== undefined ? `<dl class="kv"><dt>직전거래</dt><dd>${x.pv ? pfH(x.pv) : '<s>3년 내 첫 거래</s>'}</dd>${x.hi ? `<dt class="hi">3년 최고</dt><dd>${pfH(x.hi)}<b>회복률 ${x.hip}%</b></dd><dt>3년 최저</dt><dd>${pfH(x.lo)}</dd>` : ''}${x.jr ? `<dt class="j">전세</dt><dd>${x.jr.p} <s>(6개월 중위)</s><b class="g">갭 ${x.jr.gap} (${x.jr.pct}%)</b></dd>` : ''}</dl>` : ''}
</div></div>`).join('')}</body>`;

async function post(dry, images) {
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const f = path.join(CD, today + '.json');
  if (!fs.existsSync(f)) return console.log(today, '글 없음(빌드 안 됐거나 수도권 거래 0건)');
  const { posts = [] } = JSON.parse(fs.readFileSync(f, 'utf8')); // 신도시별 여러 편 (build.js)
  const done = fs.existsSync(POSTED) ? fs.readFileSync(POSTED, 'utf8') : '';
  const shot1 = (out, url, h) => execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=2', `--window-size=820,${h}`, `--screenshot=${out}`, url], { stdio: "ignore", timeout: 60000 });
  const shot = (...a) => { try { shot1(...a); } catch { execFileSync("sleep", ["10"]); shot1(...a); } }; // 09시 화면 잠김 때 헤드리스 캡처가 한 번씩 실패한다
  const pv = [];
  let sent = 0;
  for (const [n, { key: k, subject, html, cover, sum }] of posts.entries()) {
    if (!dry && done.includes(`${today} ${k} `)) { console.log(today, k, '이미 올림'); continue; }
    const ch = path.join(CD, `${today}-${n}-cover.html`), imgs = [path.join(CD, `${today}-${n}-cover.png`)];
    fs.writeFileSync(ch, coverHtml(cover));
    shot(imgs[0], 'file://' + ch, 520);
    const sh = path.join(CD, `${today}-${n}-sum.html`); imgs.push(path.join(CD, `${today}-${n}-sum.png`));
    const sumH = 110 + sum.reduce((h, x) => h + 212 + 33 * (x.pv === undefined ? -2 : 1 + (x.hi ? 2 : 0) + (x.jr ? 1 : 0)), 0); // 카드 1장 ≈ 212 + 표 한 줄 33px
    fs.writeFileSync(sh, sumHtml(cover, sum)); shot(imgs[1], 'file://' + sh, sumH);
    if (images) continue;
    // 표지·요약 이미지는 05시 배포 때 사이트(/cafe/)에 올려 두고 지역 페이지 링크를 건다. 아직 안 올라가 있으면 예전처럼 첨부
    const urls = imgs.map((p) => `${SITE}/cafe/${path.basename(p)}`), region = SITE + ((html.match(/\/r\/\d+\//) || ['/'])[0]);
    const live = !dry && (await Promise.all(urls.map((u) => fetch(u, { method: 'HEAD' }).then((r) => r.ok, () => false)))).every(Boolean);
    let body = (live ? urls.map((u) => `<p style="text-align:center"><a href="${region}"><img src="${u}" width="740"></a></p>`).join('') : '') + html;
    // 사이트로 들어온 조회를 GA4에서 카페 글별로 셀 수 있게 우리 링크마다 utm
    body = body.replace(/href="(https:\/\/(?:home|calc)\.hanbogi\.com[^"]*)"/g, (_, u) => `href="${u}${u.includes('?') ? '&' : '?'}utm_source=naver_cafe&utm_medium=cafe&utm_campaign=${encodeURIComponent(`${today}-${k}`)}"`);
    const fd = new FormData();
    fd.append('subject', encodeURIComponent(subject)); // 멀티파트는 UTF-8로 한 번 URL 인코딩(네이버 문서). 안 하면 MS949로 읽혀 한글이 깨진다
    // 네이버 답변(10-21): 본문의 큰따옴표가 서버 내부 JSON을 깨서 403·999 → 태그 속성은 작은따옴표, 글 속 큰따옴표는 &quot;
    fd.append('content', encodeURIComponent(body.replace(/<[^>]*>/g, (t) => t.replace(/"/g, "'")).replace(/"/g, '&quot;')));
    if (!live) imgs.forEach((p) => fd.append('image', new Blob([fs.readFileSync(p)], { type: 'image/png' }), path.basename(p)));
    if (dry) { pv.push(`<h2>${subject.replace(/</g, '&lt;')}</h2>${imgs.map((p) => `<img src="${path.basename(p)}" style="width:100%;margin:8px 0">`).join('')}${html}<hr>`); continue; }
    // 10-21 하루 3편(8~20분 간격) 올렸다가 "글 간격 너무 빠르게 도배" 7일 활동정지(~10-29) → 하루 1편, 정지 중엔 안 올림
    if (!dry && today <= '2026-10-29') { console.log('카페 활동정지(10-29 해제) — 생략'); break; }
    if (!dry && done.split('\n').filter((l) => l.startsWith(today)).length + sent >= 1) { console.log('하루 1편 제한(도배 정지 방지) — 나머지는 생략'); break; }
    if (sent++) break; // 한 번 실행에 1편만(사용자 결정 10-21: 하루 1편). 09시가 실패하면 13·18시 회차가 대신 올린다
    const access = await token({ grant_type: 'refresh_token', refresh_token: key('naver-cafe-refresh') });
    const r = await fetch(`https://openapi.naver.com/v1/cafe/${CLUB}/menu/${MENU}/articles`, { method: 'POST', headers: { Authorization: 'Bearer ' + access }, body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`글쓰기 실패 ${k} ${r.status}: ${JSON.stringify(j)}`);
    fs.appendFileSync(POSTED, `${today} ${k} ${j.message?.result?.articleUrl || ''}\n`);
    console.log('올림:', k, j.message?.result?.articleUrl || JSON.stringify(j));
  }
  if (images) { // node cafe.js --images: deploy_local.sh가 배포 전에 실행. 지난 글 이미지도 계속 보이게 history의 전부를 dist/cafe로
    // ponytail: 하루 PNG 약 0.8MB 누적(1년 ~300MB), GitHub Pages 1GB에 가까워지면 오래된 것부터 jpg로 줄이기
    const out = path.join(__dirname, 'dist', 'cafe'); fs.mkdirSync(out, { recursive: true });
    for (const b of fs.readdirSync(CD).filter((x) => /-(cover|sum)\.png$/.test(x))) fs.copyFileSync(path.join(CD, b), path.join(out, b));
    return console.log('카페 이미지 → dist/cafe');
  }
  if (dry && pv.length) { // 미리보기: 카페에 올라갈 모양을 로컬 HTML로 열어 확인 (카페 API에는 임시저장이 없다)
    const file = path.join(CD, today + '-미리보기.html');
    fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><title>카페 미리보기</title><body style="max-width:860px;margin:24px auto;font:16px/1.7 sans-serif;padding:0 16px">${pv.join('')}</body>`);
    execFileSync('open', ['-a', 'Google Chrome', file]);
    console.log('미리보기:', file);
  }
}

if (process.argv[2] === 'auth') auth();
else post(process.argv.includes('--dry'), process.argv.includes('--images')).catch((e) => { console.error(e.message); process.exit(1); });
