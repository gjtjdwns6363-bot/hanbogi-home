// node test.js — 핵심 순수 함수 검사
const assert = require('assert');
const fs = require('fs');
const { fmtWon, median, normDate, areaBand, parseRtms, toMan, recKey, putMonth, findRecords, emptyHist, dealRows, chg, pct, jeonseMedian } = require('./build.js');

assert.strictEqual(fmtWon(123500), '12억 3,500만');
assert.strictEqual(fmtWon(120000), '12억');
assert.strictEqual(fmtWon(8500), '8,500만');
assert.strictEqual(fmtWon(10001), '1억 1만');
assert.strictEqual(toMan(' 245,000'), 245000);
assert.strictEqual(toMan(' '), 0);

assert.strictEqual(median([]), null);
assert.strictEqual(median([3, 1, 2]), 2);
assert.strictEqual(median([100, 200, 400, 300]), 250);

assert.strictEqual(normDate('2026.09.01'), '2026-09-01');
assert.strictEqual(normDate('20260901'), '2026-09-01');
assert.strictEqual(normDate('2026-09-01'), '2026-09-01');
assert.strictEqual(normDate(null), '');
assert.strictEqual(normDate('26.09'), '');

assert.strictEqual(areaBand(59.99), '60㎡ 이하');
assert.strictEqual(areaBand(84.99), '60~85㎡');
assert.strictEqual(areaBand(85.01), '85~135㎡');

const ok = parseRtms(fs.readFileSync(__dirname + '/fixtures/RTMSDataSvcAptTradeDev_11680_202609.xml', 'utf8'));
assert.strictEqual(ok.code, '000');
assert.strictEqual(ok.total, 6);
assert.strictEqual(ok.items[0].aptNm, '개포자이프레지던스');
assert.strictEqual(ok.items[5].cdealType, 'O');
const err = parseRtms(fs.readFileSync(__dirname + '/fixtures/RTMSDataSvcAptTradeDev_11110_202609.xml', 'utf8'));
assert.strictEqual(err.code, '05');
assert.strictEqual(parseRtms('Unauthorized').code, 'NOXML');

// 신고가
const T = (day, amt, o = {}) => ({ aptSeq: '11680-1', excluUseAr: '84.97', dealYear: '2026', dealMonth: '9', dealDay: String(day), dealAmount: amt, floor: '10', cdealType: ' ', ...o });
assert.strictEqual(recKey(T(1, 1)), recKey(T(1, 1, { excluUseAr: '85.4' })));          // 84.97·85.4 → 85㎡ 같은 키
assert.notStrictEqual(recKey(T(1, 1)), recKey(T(1, 1, { excluUseAr: '84.4' })));       // 84.4 → 84㎡ 다른 키
assert.strictEqual(recKey({ aptSeq: '', sggCd: '11680', umdNm: '대치동', aptNm: '은마', jibun: '316', excluUseAr: '76.79' }), '11680/대치동/은마/316|77');
const rec = (kind, rows, older = []) => { const H = emptyHist()[kind]; putMonth(H, '202608', kind, older); putMonth(H, '202609', kind, rows); return findRecords(kind, rows, H).map((x) => x.r.dealDay + ':' + x.p + '>' + x.prev); };
const aug = (day, amt, o) => T(day, amt, { dealMonth: '8', ...o });
assert.deepStrictEqual(rec('t', [T(5, '100,000')]), []);                                  // 첫 거래는 신고가 아님
assert.deepStrictEqual(rec('t', [T(5, '100,000')], [aug(20, '90,000')]), ['5:100000>90000']);
assert.deepStrictEqual(rec('t', [T(5, '100,000'), T(5, '90,000')]), []);             // 같은 날 거래끼리는 비교 안 함
assert.deepStrictEqual(rec('t', [T(5, '90,000'), T(20, '120,000')]), ['20:120000>90000']);
assert.deepStrictEqual(rec('t', [T(5, '100,000'), T(20, '120,000')], [aug(1, '110,000')]), ['20:120000>110000']); // 9/5는 8/1 최고가 미달
assert.deepStrictEqual(rec('t', [T(5, '100,000'), T(20, '80,000')]), []);             // 나중 거래(9/20)가 9/5의 비교 대상이 되지 않음
assert.deepStrictEqual(rec('t', [T(20, '100,000')], [aug(1, '90,000'), aug(9, '150,000', { cdealType: 'O' })]), ['20:100000>90000']); // 해제 거래는 기록·비교 모두 제외
assert.deepStrictEqual(rec('t', [T(20, '200,000', { cdealType: 'O' })], [aug(1, '90,000')]), []);
const J = (day, dep, rent, o) => T(day, undefined, { deposit: dep, monthlyRent: rent, ...o });
assert.deepStrictEqual(rec('r', [J(20, '60,000', '0')], [J(1, '50,000', '0', { dealMonth: '8' }), J(2, '90,000', '100', { dealMonth: '8' })]), ['20:60000>50000']); // 월세는 제외
assert.deepStrictEqual(rec('r', [J(20, '99,000', '50')], [J(1, '50,000', '0', { dealMonth: '8' })]), []);
{ const H = emptyHist().t; putMonth(H, '202609', 't', [T(5, '100,000'), T(6, '100,000')]); putMonth(H, '202609', 't', [T(5, '100,000')]); // 같은 달 다시 넣으면 교체
  assert.strictEqual(H.k[recKey(T(1, 1))].length, 1); assert.deepStrictEqual(H.m, ['202609']); }

// 벤치마킹 명세 검증
assert.deepStrictEqual(chg(62800, 61500), [1300, '2.1']);                                       // 변동률 +2.1%
assert.strictEqual(pct(62800, 74000), 85);                                                       // 최고가 대비 85%
assert.deepStrictEqual(rec('t', [T(20, '90,000')], [aug(1, '90,000')]), []);                 // 동률은 신고가 아님
{ // 직전거래·신고가 표시: 해제 제외, 같은 날 여러 건이어도 한 줄씩, firstSeen 고정
  const h = emptyHist(), rows = [T(10, '90,000'), T(10, '91,000', { floor: '3' }), T(12, '99,000', { cdealType: 'O', cdealDay: '26.09.20' }), T(15, '95,000')];
  putMonth(h.t, '202609', 't', rows);
  const d = { trade: { 202609: rows }, rent: {} };
  const a = dealRows(d, h, ['202609'], '2026-09-26', {}, {});
  assert.strictEqual(a.deals.length, 4);                                                          // 중복 행 없음
  const last = a.deals[3];
  assert.strictEqual(last.pv[0], 91000);                                                          // 직전 = 9/10 (해제된 9/12 99,000 제외)
  assert.strictEqual(last.hi[0], 91000); assert.strictEqual(last.r, 1);
  assert.strictEqual(a.deals[2].cd, '2026-09-20'); assert.ok(!a.deals[2].r);                          // 해제일 표시, 해제는 신고가 아님
  assert.strictEqual(last.s, '2026-09-26');
  const b = dealRows(d, h, ['202609'], '2026-09-27', a.seen, a.seenX);                        // 다음 날 다시 빌드해도
  assert.strictEqual(b.deals[3].s, '2026-09-26');                                                 // 공개일은 그대로
  assert.strictEqual(dealRows(d, h, ['202609'], '2026-09-26', undefined).deals[3].s, undefined);    // 첫 수집 날은 기준선(공개일 없음)
}
assert.deepStrictEqual(jeonseMedian([[20260801, 50000, 3], [20260901, 60000, 5], [20260910, 90000, 7, 1], [20250101, 10000, 1]], 20260915), [55000, 2]); // 6개월·갱신 제외

// 홈 최근 신고가: 기본 상승률(이전 최고 대비) 높은 순, 같으면 최신 계약 먼저
{ const { REC_SORT, recCard } = require('./build.js');
  const R = (id, p, prev, d) => ['11', '서울 강남구', '11680', id, 84.9, '10', p, prev, '2026-01-02', d, '11680-1', '대치동', 2000, 0, [90000, 100000]];
  const L = [R('a', 110000, 100000, '2026-09-10'), R('b', 200000, 150000, '2026-09-01'), R('c', 220000, 200000, '2026-09-20'), R('d', 105000, 100000, '2026-09-25')];
  const ids = (k) => L.slice().sort(REC_SORT[k]).map((x) => x[3]).join('');
  assert.strictEqual(ids('rate'), 'bcad');                                                         // 33.3% > 10%(9/20) = 10%(9/10) > 5%
  assert.strictEqual(ids('amt'), 'bcad');
  assert.strictEqual(ids('new'), 'dcab');
  const h = recCard(L[1], 0, 't', 2026);
  assert.ok(h.includes('1위') && h.includes('<svg class="spark"') && h.includes('+33.3%') && h.includes('27년차') && h.includes('이전 최고가') && h.includes('/apt/11680-1/#a85'));
  const sec = require('./build.js').recSection({ t: L, r: [] }, { t: [], r: [] }, [], 2026);                     // 홈에 싣는 스크립트가 문법 오류 없이 파싱되는지
  new Function(sec.html.match(/<script>([\s\S]*)<\/script>/)[1]); assert.strictEqual(JSON.parse(sec.json).t.length, 4);
  // 날짜 표기: 단지 이름 옆 계약일, 이전 최고가 날짜, 처음 본 날이 있으면 'N일 만에 공개'
  const { ymd2, recFilter, sggOpts } = require('./build.js');
  assert.strictEqual(ymd2('2026-09-23'), '26.09.23'); assert.strictEqual(ymd2(''), '');
  assert.ok(h.includes('</a> <span class="dt">계약 26.09.01</span></h3>') && h.includes('· 26.01.02 계약') && !h.includes('만에 공개'));
  assert.ok(recCard([...L[1], '2026-09-04'], 0, 't', 2026).includes('공개 26.09.04 · 계약 후 3일 만에 공개'));
  assert.ok(recCard([...L[1], '2026-09-01'], 0, 't', 2026).includes('계약 당일 공개'));
  // 지역 필터: 시도 → 시군구, '' = 전체
  const M = [...L, ['11', '서울 서초구', '11650', 'e', 84, '1', 3, 2, '', '2026-09-02', '', '', 0, 0, []], ['41', '경기 성남시 분당구', '41135', 'f', 84, '1', 3, 2, '', '2026-09-02', '', '', 0, 0, []]];
  const f = (sd, sg) => recFilter(M, sd, sg).map((x) => x[3]).join('');
  assert.strictEqual(f('', ''), 'abcdef'); assert.strictEqual(f('11', ''), 'abcde'); assert.strictEqual(f('11', '11650'), 'e'); assert.strictEqual(f('41', '41135'), 'f'); assert.strictEqual(f('41', '11650'), '');
  const D = { t: M, r: [M[4]] };
  assert.deepStrictEqual(sggOpts(D, 't', '11'), [['11680', '강남구', 4], ['11650', '서초구', 1]]);
  assert.deepStrictEqual(sggOpts(D, 'r', '11'), [['11680', '강남구', 0], ['11650', '서초구', 1]]); // 다른 탭에만 있어도 선택지 유지(0건)
  assert.deepStrictEqual(sggOpts(D, 't', '41'), [['41135', '성남시 분당구', 1]]);
  assert.ok(sec.html.includes('id="rec-sgg"')); }

// IndexNow: 사이트맵 lastmod == 오늘인 URL만, 색인 순서대로, 상한까지
{ const { changedUrls } = require('./indexnow.js'), os = require('os'), dir = fs.mkdtempSync(require('path').join(os.tmpdir(), 'inow-'));
  const u = (p, d) => `<url><loc>https://home.hanbogi.com${p}</loc><lastmod>${d}</lastmod></url>`;
  fs.writeFileSync(dir + '/sitemap.xml', '<sitemapindex><sitemap><loc>https://home.hanbogi.com/sitemap-main.xml</loc></sitemap><sitemap><loc>https://home.hanbogi.com/sitemap-apt-hot.xml</loc></sitemap></sitemapindex>');
  fs.writeFileSync(dir + '/sitemap-main.xml', [u('/', '2026-09-28'), u('/lh/', '2026-09-27')].join('\n'));
  fs.writeFileSync(dir + '/sitemap-apt-hot.xml', [u('/apt/1-1/', '2026-09-28'), u('/apt/1-2/', '2026-09-28')].join('\n'));
  assert.deepStrictEqual(changedUrls(dir, '2026-09-28'), ['https://home.hanbogi.com/', 'https://home.hanbogi.com/apt/1-1/', 'https://home.hanbogi.com/apt/1-2/']);
  assert.strictEqual(changedUrls(dir, '2026-09-28', 2).length, 2);
  fs.rmSync(dir, { recursive: true }); }

{ const { safetyMargin, mgText } = require('./build.js'); // 안전마진: 비슷한 연식 평균가, 같은 평형 없으면 ㎡당 환산
  const Hk = { 'a|84': [[20260801, 100000], [20260810, 110000], [20260820, 120000]], 'b|85': [[20260815, 130000], [20260901, 90000]], 'c|59': [[20260901, 50000]], 'd|84': [[20250101, 150000]], 'e|84': [[20260101, 200000]], 'f|84': [[20250101, 999999]] };
  const Y = { a: 2024, b: 2025, c: 2024, d: 2010, e: 2010, f: 2024 }; // d·e는 연식이 달라 제외, f는 기간 밖
  const m = safetyMargin(Hk, Y, 84.98, 90000, 2022, 2027, 20260401);
  assert.deepStrictEqual([m.n, m.avg, m.gap, m.conv], [5, 110000, 20000, false]);
  const c = safetyMargin(Hk, Y, 100, 90000, 2022, 2027, 20260401); // 100㎡ 근처 거래 없음 → ㎡당 환산 (a·b 5건 + c 1건 중 ±20㎡ 안: 84·85 5건)
  assert.strictEqual(c.conv, true); assert.strictEqual(c.n, 5); assert.strictEqual(c.avg, Math.round((100000 / 84 + 110000 / 84 + 120000 / 84 + 130000 / 85 + 90000 / 85) / 5 * 100));
  assert.strictEqual(safetyMargin(Hk, Y, 59, 40000, 2022, 2027, 20260401), null); // 59㎡ 1건뿐
  assert.strictEqual(safetyMargin(Hk, {}, 84.98, 90000, 2022, 2027, 20260401), null); // 연식 모르면 산정 안 함
  assert.strictEqual(mgText(m), '+2.0억'); assert.strictEqual(mgText({ gap: -15000 }), '-1.5억'); assert.strictEqual(mgText(null), '-'); }

console.log('test.js: 모두 통과');

// 임대주택 알리미
{
  const rental = require('./rental.js');
  const mh = [
    { pblancId: '1', houseSn: 1, sttusNm: '일반공고', pblancNm: 'A 행복주택 모집', suplyInsttNm: 'LH', suplyTyNm: '행복주택', rcritPblancDe: '20260920', beginDe: '20261001', endDe: '20261003', przwnerPresnatnDe: '20261120', brtcNm: '인천광역시', signguNm: '연수구', hsmpNm: 'A', sumSuplyCo: 10, url: 'https://x/1' },
    { pblancId: '1', houseSn: 2, suplyTyNm: '행복주택', brtcNm: '서울특별시', signguNm: '강동구', hsmpNm: 'B', sumSuplyCo: 5, beginDe: '20261001', endDe: '20261003' },
    { pblancId: '1', houseSn: 2, suplyTyNm: '행복주택', brtcNm: '서울특별시', signguNm: '강동구', hsmpNm: 'B', sumSuplyCo: 5, beginDe: '20261001', endDe: '20261003' },
    { pblancId: '2', houseSn: 0, suplyTyNm: '매입임대', pblancNm: '상시', brtcNm: '전라남도', beginDe: '20260901', endDe: '20270131' },
    { pblancId: '3', houseSn: 0, suplyTyNm: '국민임대', pblancNm: '지난 공고', brtcNm: '경기도', beginDe: '20260901', endDe: '20260920' },
  ];
  const ns = rental.normalize(mh, [], '2026-09-29');
  assert.deepStrictEqual(ns.map((n) => [n.id, n.status]), [['m2', '접수중'], ['m1', '예정']]); // 마감 제외, 접수중 먼저
  const a = ns.find((n) => n.id === 'm1');
  assert.deepStrictEqual([a.units, a.sidos, a.dday], [15, ['인천', '서울'], 2]); // 같은 단지 중복 행은 한 번만
  assert.deepStrictEqual(ns.find((n) => n.id === 'm2').sidos, ['전남광주']);
  const pub = rental.normalize([], [{ HOUSE_MANAGE_NO: '9', HOUSE_NM: '푸르지오', HSSPLY_ADRES: '부산광역시 강서구 범방동', SUBSCRPT_RCEPT_BGNDE: '20260928', SUBSCRPT_RCEPT_ENDDE: '20260929', TOT_SUPLY_HSHLDCO: 80 }], '2026-09-29');
  assert.deepStrictEqual([pub[0].type, pub[0].sidos, pub[0].dday], ['공공지원민간임대', ['부산'], 0]);
  const H = { esc: (s) => s, table: (h, r) => r.join(''), td: (v) => v, link: (u, t) => t, md: (d) => d, comma: (n) => n, CALC: '', GRANT: '', year: '2026' };
  const pg = rental.pages(ns, H);
  assert.strictEqual(pg.length, 1 + rental.TYPES.length + rental.SIDOS.length + ns.length); // 공고마다 요약 페이지
  const dp = pg.find((p) => p.p === '/rental/n/m1/');
  assert.ok(dp && dp.body.includes('A 행복주택 모집') && dp.body.includes('/rental/t/happy/') && dp.crumbs.length === 4);
  assert.ok(rental.row(a, H).includes('/rental/n/m1/')); // 목록 제목은 내부 요약 페이지로
  assert.ok(pg.find((p) => p.p === '/rental/t/permanent/').noindex && !pg.find((p) => p.p === '/rental/t/happy/').noindex); // 공고 0건 페이지는 noindex
}
