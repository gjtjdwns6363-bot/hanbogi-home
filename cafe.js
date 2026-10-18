// 네이버 카페 "아름다운 내집갖기" › 오늘의 실거래가 게시판에 수도권 글 1편 (launchd com.hanbogi.home-cafe 09:00)
// 글은 build.js가 history/cafe/YYYY-MM-DD.json에 만들어 두고, 여기서 사이트 화면을 캡처해 함께 올린다.
// node cafe.js auth  — 처음 한 번: 네이버 로그인 동의 → refresh 토큰을 키체인에 저장
// node cafe.js       — 오늘 글 올리기(하루 1편, history/cafe/posted.txt로 중복 방지)
// node cafe.js --dry — 올리지 않고 미리보기 HTML을 Chrome으로 연다
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const CLUB = 10955043, MENU = 3546, CB = 'http://localhost:8765/callback', SITE = 'https://home.hanbogi.com';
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
    const url = 'https://nid.naver.com/oauth2.0/authorize?' + new URLSearchParams({ response_type: 'code', client_id: ID, redirect_uri: CB, state });
    execFileSync('open', ['-a', 'Google Chrome', url]);
    console.log('Chrome에서 동의를 눌러 주세요 (5분 대기)');
  });
  setTimeout(() => { console.error('시간 초과'); process.exit(1); }, 300000).unref();
}

async function post(dry) {
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const f = path.join(CD, today + '.json');
  if (!fs.existsSync(f)) return console.log(today, '글 없음(빌드 안 됐거나 수도권 거래 0건)');
  if (!dry && fs.existsSync(POSTED) && fs.readFileSync(POSTED, 'utf8').includes(today)) return console.log(today, '이미 올림');
  const { subject, html, caps } = JSON.parse(fs.readFileSync(f, 'utf8'));
  const fd = new FormData();
  fd.append('subject', encodeURIComponent(subject)); // 멀티파트는 UTF-8로 한 번 URL 인코딩(네이버 문서). 안 하면 MS949로 읽혀 한글이 깨진다
  fd.append('content', encodeURIComponent(html));
  caps.forEach((p, i) => { // 넓은 화면 2열 카드, 위쪽 1400px만(제목·탭·상위 거래)
    const out = path.join(CD, `${today}-${i}.png`);
    execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=820,1400', `--screenshot=${out}`, SITE + p], { stdio: 'ignore', timeout: 60000 });
    fd.append('image', new Blob([fs.readFileSync(out)], { type: 'image/png' }), `${today}-${i}.png`);
  });
  if (dry) { // 미리보기: 카페에 올라갈 모양을 로컬 HTML로 열어 확인 (카페 API에는 임시저장이 없다)
    const pv = path.join(CD, today + '-미리보기.html');
    fs.writeFileSync(pv, `<!doctype html><meta charset="utf-8"><title>카페 미리보기</title><body style="max-width:860px;margin:24px auto;font:16px/1.7 sans-serif;padding:0 16px"><h2>${subject.replace(/</g, '&lt;')}</h2>${caps.map((_, i) => `<img src="${today}-${i}.png" style="width:100%;margin:8px 0">`).join('')}${html}</body>`);
    execFileSync('open', ['-a', 'Google Chrome', pv]);
    return console.log('미리보기:', pv);
  }
  const access = await token({ grant_type: 'refresh_token', refresh_token: key('naver-cafe-refresh') });
  const r = await fetch(`https://openapi.naver.com/v1/cafe/${CLUB}/menu/${MENU}/articles`, { method: 'POST', headers: { Authorization: 'Bearer ' + access }, body: fd });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`글쓰기 실패 ${r.status}: ${JSON.stringify(j)}`);
  fs.appendFileSync(POSTED, today + ' ' + (j.message?.result?.articleUrl || '') + '\n');
  console.log('올림:', j.message?.result?.articleUrl || JSON.stringify(j));
}

if (process.argv[2] === 'auth') auth();
else post(process.argv.includes('--dry')).catch((e) => { console.error(e.message); process.exit(1); });
