// 임대주택 알리미 — 마이홈포털(HWSPR02) 모집공고 + 청약홈 공공지원민간임대를 한 모양으로 합치고 /rental/ 페이지를 만든다
const norm = (s) => { const d = String(s ?? '').replace(/\D/g, ''); return d.length === 8 ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}` : ''; };

const SIDOS = [ // [짧은 이름, slug, 별칭...]
  ['서울', 'seoul', '서울특별시'], ['부산', 'busan', '부산광역시'], ['대구', 'daegu', '대구광역시'], ['인천', 'incheon', '인천광역시'],
  ['대전', 'daejeon', '대전광역시'], ['울산', 'ulsan', '울산광역시'], ['세종', 'sejong', '세종특별자치시'], ['경기', 'gyeonggi', '경기도'],
  ['강원', 'gangwon', '강원특별자치도', '강원도'], ['충북', 'chungbuk', '충청북도'], ['충남', 'chungnam', '충청남도'],
  ['전북', 'jeonbuk', '전북특별자치도', '전라북도'], ['전남광주', 'jeonnam-gwangju', '전남광주통합특별시', '전라남도', '전남', '광주광역시', '광주'],
  ['경북', 'gyeongbuk', '경상북도'], ['경남', 'gyeongnam', '경상남도'], ['제주', 'jeju', '제주특별자치도'],
];
const sidoShort = (s) => { s = String(s || '').trim().split(/\s+/)[0]; const r = SIDOS.find((x) => x[0] === s || x.slice(2).includes(s)); return r ? r[0] : ''; };

// 유형: [이름, slug, 한 줄 요약, 대상, 소득·자산, 임대 조건]  — 세부 수치는 해마다·공고마다 달라 공고문 확인을 안내한다
const TYPES = [
  ['행복주택', 'happy', '청년·신혼부부·고령자 등 주거 지원이 필요한 계층을 위한 공공임대예요. 대학가·직장 근처 역세권에 짓는 경우가 많아요.',
    '무주택자로서 대학생·청년(만 19~39세), 신혼부부(혼인 7년 이내)·한부모가족, 고령자(만 65세 이상), 주거급여 수급자 등 계층별로 자격이 달라요.',
    '도시근로자 월평균소득 100~120% 이하가 기본이고, 계층별 우대와 함께 총자산·자동차 가액 기준이 있어요.',
    '시세보다 저렴한 보증금·월세로 계층별로 6~10년(자녀가 있는 신혼부부 등은 더 길게) 거주할 수 있어요.'],
  ['국민임대', 'national', '무주택 서민을 위한 가장 대표적인 공공임대예요. 50년·영구임대보다 소득 기준이 넓어요.',
    '입주자 모집공고일 현재 무주택 세대구성원이에요. 청약저축·거주지·소득 순으로 순위를 정하는 경우가 많아요.',
    '도시근로자 월평균소득의 70% 이하(전용 50㎡ 이상은 100% 이하)에 총자산·자동차 가액 기준을 함께 봐요.',
    '시세의 60~80% 수준 임대료로 최대 30년까지 살 수 있어요.'],
  ['영구임대', 'permanent', '생계·의료급여 수급자 등 가장 취약한 계층을 위한 임대예요. 소득이 낮을수록 임대료도 낮아요.',
    '생계·의료급여 수급자, 국가유공자, 한부모가족, 65세 이상 수급자 등 소득이 낮은 무주택 세대구성원이에요.',
    '소득 기준이 낮고(수급자·중위소득 50% 안팎), 총자산·자동차 가액 기준이 있어요.',
    '시세의 30% 안팎 임대료로 오래 거주할 수 있어요.'],
  ['통합공공임대', 'integrated', '영구·국민·행복주택을 하나로 합친 유형이라 소득 범위가 넓고 청년·신혼·고령자 모두 신청할 수 있어요.',
    '무주택 세대구성원이고, 소득 구간에 따라 최우선·우선·일반 순으로 공급돼요.',
    '기준 중위소득 150% 이하 등 넓은 소득 기준에 총자산·자동차 가액 기준이 있어요.',
    '소득 구간별로 시세의 35~90% 수준 임대료로 최장 30년 살 수 있어요.'],
  ['매입임대', 'purchase', 'LH·지자체가 기존 다가구·다세대·아파트를 사들여 저렴하게 빌려주는 임대예요. 상시로 접수받는 공고가 많아요.',
    '수급자·차상위·한부모가족 등 저소득층 유형과 청년·신혼부부 유형으로 나뉘고, 공고마다 자격이 달라요.',
    '유형별로 소득 기준이 달라요. 청년·신혼 유형은 도시근로자 월평균소득 100% 이하가 일반적이에요.',
    '시세의 30~50% 수준의 낮은 임대료로 2~10년 살 수 있고, 재계약이 가능한 경우가 많아요.'],
  ['전세임대', 'jeonse', '내가 직접 구한 전세집을 LH가 계약해서 다시 빌려주는 방식이에요. 집 고르는 폭이 넓어요.',
    '기초수급자·차상위·한부모·청년·신혼부부·다자녀 등 유형별 공고로 나뉘어요.',
    '유형별로 소득 기준이 다르고, 총자산·자동차 가액 기준이 있어요.',
    '전세보증금을 지원한도 안에서 LH가 대신 내주고, 입주자는 보증금 일부와 저렴한 이자(월세)만 부담해요. 지원한도는 지역별로 달라요.'],
  ['10년임대', 'ten', '10년간 임대로 살다가 분양전환을 받을 수 있는 공공임대예요.',
    '무주택 세대구성원이에요. 일반공급과 특별공급(신혼부부·생애최초 등)으로 나뉘는 공고가 많아요.',
    '공고마다 달라요. 소득 기준이 없는 경우도 있으니 공고문을 확인하세요.',
    '임대 기간 뒤 분양전환 가격은 감정평가 기준 등으로 정해져요. 임대보증금·월 임대료는 공고문 참고.'],
  ['50년임대', 'fifty', '50년간 거주할 수 있는 장기 공공임대예요. 분양전환 없이 임대로 유지돼요.',
    '무주택 세대구성원 중 소득이 낮은 가구예요.',
    '국민임대에 준하는 소득·자산 기준을 적용하는 경우가 많아요. 공고문을 확인하세요.',
    '장기 거주가 가능하지만 분양전환은 없어요.'],
  ['공공지원민간임대', 'pubprivate', '민간 사업자가 공공의 지원을 받아 짓고 8년 이상 임대하는 주택이에요. 청약홈에서 접수해요.',
    '무주택자가 대상이고, 청약통장과 특별공급(신혼·생애최초·다자녀 등) 조건은 단지마다 달라요.',
    '일반공급은 소득 기준이 없는 단지가 많고, 특별공급은 소득 기준이 있어요.',
    '초기 임대료가 정해지고 상승률 제한(연 5%)이 있어요. 8~10년 거주 후 분양전환되는 단지도 있어요.'],
];
const TYPE_BY_NAME = Object.fromEntries(TYPES.map((t) => [t[0], t]));

// 마이홈포털 행(단지 단위) → 공고 단위로 묶기
function fromMyhome(items, today) {
  const map = new Map();
  for (const x of items || []) {
    const id = 'm' + x.pblancId;
    let n = map.get(id);
    if (!n) {
      n = { id, src: 'myhome', title: String(x.pblancNm || '').trim(), org: x.suplyInsttNm || '', type: x.suplyTyNm || '', house: x.houseTyNm || '',
        notice: norm(x.rcritPblancDe), begin: norm(x.beginDe), end: norm(x.endDe), result: norm(x.przwnerPresnatnDe),
        url: x.url || x.pcUrl || '', myUrl: x.pcUrl || '', fix: x.sttusNm === '정정공고', contact: (x.refrnc || '').trim(), places: [], units: 0 };
      map.set(id, n);
    }
    const key = [x.houseSn, x.hsmpNm, x.fullAdres].join('|');
    if (n.places.some((p) => p.key === key)) continue;
    n.places.push({ key, name: (x.hsmpNm || '').trim(), sido: sidoShort(x.brtcNm), sgg: (x.signguNm || '').trim(), units: +x.sumSuplyCo || 0, dep: Math.round((+x.rentGtn || 0) / 1e4), rent: Math.round((+x.mtRntchrg || 0) / 1e4) });
    n.units += +x.sumSuplyCo || 0;
  }
  return [...map.values()];
}

// 청약홈 공공지원민간임대
function fromApplyhome(items) {
  return (items || []).filter((x) => x.HOUSE_MANAGE_NO).map((x) => {
    const adr = (x.HSSPLY_ADRES || '').trim();
    return { id: 'a' + x.HOUSE_MANAGE_NO, src: 'applyhome', title: `${x.HOUSE_NM} 공공지원민간임대 입주자 모집`, org: x.BSNS_MBY_NM || '', type: '공공지원민간임대', house: '아파트',
      notice: norm(x.RCRIT_PBLANC_DE), begin: norm(x.SUBSCRPT_RCEPT_BGNDE), end: norm(x.SUBSCRPT_RCEPT_ENDDE), result: norm(x.PRZWNER_PRESNATN_DE),
      url: x.PBLANC_URL || '', myUrl: '', fix: false, contact: x.MDHS_TELNO ? `문의 ${x.MDHS_TELNO}` : '',
      places: [{ key: adr, name: x.HOUSE_NM, sido: sidoShort(adr) || sidoShort(x.SUBSCRPT_AREA_CODE_NM), sgg: adr.split(/\s+/)[1] || '', units: +x.TOT_SUPLY_HSHLDCO || 0 }], units: +x.TOT_SUPLY_HSHLDCO || 0 };
  });
}

const dayDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

// 접수 상태·D-day 붙이고, 마감된 공고는 뺀 뒤 마감 임박순(예정은 시작순)으로 정렬
function normalize(myhome, pubs, today) {
  const all = [...fromMyhome(myhome, today), ...fromApplyhome(pubs)];
  const live = [];
  for (const n of all) {
    n.sidos = [...new Set(n.places.map((p) => p.sido).filter(Boolean))];
    n.sggs = [...new Set(n.places.map((p) => p.sgg).filter(Boolean))].slice(0, 3);
    if (n.end && n.end < today) continue;
    if (n.begin && n.begin > today) { n.status = '예정'; n.dday = dayDiff(today, n.begin); } else { n.status = '접수중'; n.dday = n.end ? dayDiff(today, n.end) : null; }
    live.push(n);
  }
  const key = (n) => (n.status === '접수중' ? '0' : '1') + (n.status === '접수중' ? n.end || '9999-12-31' : n.begin) + n.title;
  return live.sort((a, b) => key(a).localeCompare(key(b)));
}

// ---------- 화면 ----------
// H = build.js 의 헬퍼 { esc, table, td, link, md, comma, CALC, GRANT }
const ddayText = (n) => (n.status === '예정' ? `${n.dday}일 뒤 시작` : n.dday == null ? '상시' : n.dday === 0 ? '오늘 마감' : `D-${n.dday}`);
const placeText = (n) => { const s = n.sidos.join('·'); return s + (n.sggs.length ? ' ' + n.sggs.join('·') + (n.places.length > n.sggs.length && n.sggs.length >= 3 ? ' 등' : '') : ''); };
// 보증금이 있는 공고(대부분 국민·10년·영구 등)는 최저 보증금 기준으로 전세대출 계산기 링크를 붙인다.
function deposit(n) {
  const ps = n.places.filter((p) => p.dep > 0);
  if (!ps.length) return null;
  const lo = ps.reduce((a, p) => (p.dep < a.dep ? p : a)), hi = Math.max(...ps.map((p) => p.dep));
  return { dep: lo.dep, rent: lo.rent, hi };
}
const manText = (v, H) => (v >= 10000 ? H.comma(Math.floor(v / 1e4)) + '억' + (v % 1e4 ? ' ' + H.comma(v % 1e4) + '만' : '') : H.comma(v) + '만');
function costText(n, H) {
  const d = deposit(n);
  if (!d) return '<span class="hint">공고문 확인</span>';
  const q = new URLSearchParams({ dep: d.dep, rent: d.rent, ttl: n.title.slice(0, 60) }).toString().replace(/&/g, "&amp;");
  return `<b>${manText(d.dep, H)}</b>${d.hi > d.dep ? '~' : ''}` + (d.rent ? ` / 월 ${H.comma(d.rent)}만` : '') + `<br><a href="${H.CALC}/jeonse-loan/?${q}" style="font-weight:700">🧮 월 납입액 계산</a>`;
}
const period = (n, H) => (n.begin || n.end ? `${H.md(n.begin)} ~ ${H.md(n.end)}` : '-');

const detailPath = (n) => `/rental/n/${n.id}/`;
const HEAD = ['공고명', '유형', '지역', '공급 ', '보증금·월 임대료', '접수 기간', '당첨 발표', '상태', '원문'];
const row = (n, H) => `<tr data-type="${H.esc(n.type)}" data-sido="|${n.sidos.join('|')}|" data-status="${n.status}">` +
  H.td(`<a href="${detailPath(n)}">${H.esc(n.title)}</a>` + (n.fix ? ' <span class="hint">정정</span>' : '')) + H.td(H.esc(n.type)) + H.td(H.esc(placeText(n))) +
  H.td(n.units ? H.comma(n.units) + '호' : '-', true) + H.td(costText(n, H)) + H.td(period(n, H)) + H.td(H.md(n.result)) +
  H.td(`<b class="${n.status === '접수중' ? (n.dday != null && n.dday <= 3 ? 'down' : '') : 'hint'}">${n.status}</b> <span class="hint">${ddayText(n)}</span>`) + H.td(n.url ? H.link(n.url, '원문') : '-') + '</tr>';

function list(ns, H) {
  const open = ns.filter((n) => n.status === '접수중'), soon = ns.filter((n) => n.status === '예정');
  return `<h2>접수 중 (${open.length}건, 마감 임박순)</h2>${H.table(HEAD, open.map((n) => row(n, H)))}` +
    `<h2>접수 예정 (${soon.length}건, 시작 빠른 순)</h2>${H.table(HEAD, soon.map((n) => row(n, H)))}`;
}

const countBy = (ns, f) => { const m = {}; for (const n of ns) for (const k of new Set([].concat(f(n)))) if (k) m[k] = (m[k] || 0) + 1; return m; };

// 내 조건 필터 — 가구원수·월소득을 넣으면 도시근로자 월평균소득(통합공공임대는 기준 중위소득) 대비 %를 계산해
// 유형별로 신청해 볼 만한지 걸러 준다. 기준값은 마이홈포털 유형별 안내(소득 2026.1.1·자산 2026.2.27 공고분 적용, 2026-09-29 확인).
// 소득·자산 기준은 해마다 바뀌므로 갱신 시 아래 U100·M100·한도 숫자를 함께 고친다.
const FILTER = (sidoNames) => `<details class="card" id="mine"><summary style="cursor:pointer"><b>🙋 내 조건으로 찾기</b> <span class="hint">눌러서 열기 · 입력값은 저장되지 않아요</span></summary>
<div class="row2" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
<div><label for="f-sido">지역</label><select id="f-sido"><option value="">전국</option>${sidoNames.map((s) => `<option>${s}</option>`).join('')}</select></div>
<div><label for="f-age">신청인 만 나이</label><input type="number" id="f-age" min="0" max="120" inputmode="numeric" placeholder="비우면 19세"></div>
<div><label for="f-mar">가구 상황</label><select id="f-mar"><option value="single">미혼 1인 가구</option><option value="newly">신혼부부 (혼인 7년 이내)</option><option value="married">기혼 (혼인 7년 초과)</option><option value="parent">한부모 가족</option></select></div>
<div><label for="f-size">가구원 수 <span class="hint">(본인 포함)</span></label><select id="f-size"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option></select></div>
<div><label for="f-inc">세대 월평균 소득 <span class="hint">(만 원, 세전 · 세대원 전원 합계)</span></label><input type="text" id="f-inc" inputmode="numeric" placeholder="예: 350"></div>
<div><label for="f-ast">총자산 <span class="hint">(만 원, 부채 뺀 값 · 선택)</span></label><input type="text" id="f-ast" inputmode="numeric" placeholder="예: 8,000"></div>
<div><label for="f-re">부동산(토지·건물) <span class="hint">(만 원 · 선택)</span></label><input type="text" id="f-re" inputmode="numeric" placeholder="없으면 0"></div>
<div><label for="f-car">자동차 가액 <span class="hint">(만 원 · 선택)</span></label><input type="text" id="f-car" inputmode="numeric" placeholder="없으면 0"></div>
</div>
<label><input type="checkbox" id="f-w" style="width:auto"> 생계·의료·주거급여 수급자 또는 차상위계층이에요</label>
<label><input type="checkbox" id="f-dual" style="width:auto"> 맞벌이예요 (신혼·한부모, 본인·배우자 모두 근로·사업소득)</label>
<label><input type="checkbox" id="f-open" checked style="width:auto"> 지금 접수 중인 공고만</label>
<div style="display:flex;gap:8px;margin-top:8px"><button type="button" id="f-go" style="margin:0">🔍 검색</button><button type="button" id="f-reset" style="margin:0;background:var(--card);color:var(--ink);border:1px solid var(--line)">초기화</button></div>
<p id="f-inc-r" class="hint" style="margin:8px 0 0"></p>
<p id="f-sum" style="margin:6px 0 0"></p>
<p id="f-why" class="hint" style="margin:6px 0 0"></p>
<p class="hint" style="margin:6px 0 0">무주택 세대구성원 기준이에요. 소득은 세대원 전원의 근로·사업·재산·이전소득을 합친 월평균이고, 실제 판정은 공적자료로 하며 순위·면적별 기준이 공고마다 달라요. 정확한 자격은 마이홈포털 <a href="https://www.myhome.go.kr" rel="nofollow noopener" target="_blank">자가진단</a>과 공고문으로 꼭 확인하세요.</p></details>
<script>(function(){
var $=function(i){return document.getElementById(i)};
var U100={1:3813363,2:5866270,3:8168429,4:8802202,5:9326985,6:9906263,7:10485541,8:11064819};
var M100={1:2564238,2:4199292,3:5359036,4:6494738,5:7556719,6:8555952,7:9515150,8:10474348};
function nv(i){var s=$(i).value.replace(/[^0-9.]/g,'');return s===''?null:+s}
function man(v){return Math.round(v/1e4).toLocaleString('ko-KR')}
['f-inc','f-ast','f-re','f-car'].forEach(function(i){$(i).addEventListener('input',function(){var s=$(i).value.replace(/[^0-9]/g,'');$(i).value=s?(+s).toLocaleString('ko-KR'):''})});
function judge(){
 var age=+$('f-age').value||19,mar=$('f-mar').value,size=+$('f-size').value,w=$('f-w').checked,dual=$('f-dual').checked;
 var inc=nv('f-inc'),ast=nv('f-ast'),re=nv('f-re'),car=nv('f-car');
 var youth=age>=19&&age<=39&&(mar==='single'||mar==='newly'),newly=mar==='newly',senior=age>=65,parent=mar==='parent',nb=newly||parent;
 var bonus=size===1?20:size===2?10:0;
 var u=inc==null?0:inc*1e4/(U100[size]),m=inc==null?0:inc*1e4/(M100[size]);
 var up=Math.round(u*100),mp=Math.round(m*100),t={};
 function chk(k,incOk,why,aLim,cLim,reLim){var r=[];if(!incOk)r.push(why);
  if(aLim&&ast!=null&&ast>aLim)r.push('총자산 '+aLim.toLocaleString('ko-KR')+'만 원 초과');
  if(reLim&&re!=null&&re>reLim)r.push('부동산 '+reLim.toLocaleString('ko-KR')+'만 원 초과');
  if(cLim&&car!=null&&car>cLim)r.push('자동차 '+cLim.toLocaleString('ko-KR')+'만 원 초과');t[k]=r}
 function lim(x){return '소득 '+x+'% 초과'}
 var L;
 L=70+bonus;chk('영구임대',w||parent||u*100<=L,lim(L),0,0,0);
 chk('국민임대',w||u*100<=L,lim(L),34500,4542,0);
 L=(dual&&nb?120:100)+bonus;chk('행복주택',w||((youth||newly||senior||parent)&&u*100<=L),(youth||newly||senior||parent)?lim(L):'청년·신혼·고령자·한부모 등 대상이 아님',(youth&&!nb?25100:34500),4542,0);
 L=(dual&&nb?180:150)+(size===1?20:size===2?10:0);chk('통합공공임대',w||m*100<=L,'기준 중위소득 '+L+'% 초과',34500,4542,0);
 chk('매입임대',w||parent||senior||u*100<=50||(youth&&u*100<=100),'소득 기준 초과 또는 대상 아님',24500,4542,0);
 chk('전세임대',w||parent||(youth&&u*100<=100)||(newly&&u*100<=(dual?120:100)),'소득 기준 초과 또는 대상 아님',0,4542,0);
 L=130+(size===2?10:0);chk('10년임대',u*100<=L,lim(L),0,4542,21550);
 chk('50년임대',w||u*100<=L,lim(L),0,4542,21550);
 t['공공지원민간임대']=[];
 return {t:t,inc:inc,up:up,mp:mp,size:size};
}
function run(){
 var j=judge(),t=j.t,sido=$('f-sido').value,open=$('f-open').checked,shown=0,ok=[],no=[];
 for(var k in t){if(t[k].length===0)ok.push(k);else no.push(k+'('+t[k][0]+')')}
 var rows=document.querySelectorAll('tr[data-type]');
 for(var i=0;i<rows.length;i++){var r=rows[i],show=!!t[r.dataset.type]&&t[r.dataset.type].length===0&&(!sido||r.dataset.sido.indexOf('|'+sido+'|')>=0)&&(!open||r.dataset.status==='접수중');r.style.display=show?'':'none';if(show)shown++}
 $('f-inc-r').textContent=j.inc==null?'소득을 입력하면 도시근로자 월평균소득 대비 %가 자동으로 계산돼요.':'내 소득 월 '+j.inc.toLocaleString('ko-KR')+'만 원 = 도시근로자 월평균소득('+j.size+'인 가구 100% ≈ '+man(U100[j.size])+'만 원)의 약 '+j.up+'% · 기준 중위소득('+j.size+'인 100% ≈ '+man(M100[j.size])+'만 원)의 약 '+j.mp+'%';
 $('f-sum').innerHTML='<b>신청해 볼 만한 유형:</b> '+(ok.join(', ')||'없음')+' · 공고 '+shown+'건';
 $('f-why').textContent=no.length?'제외된 유형: '+no.join(', '):'';
}
$('f-go').addEventListener('click',function(){run();var r=document.querySelector('tr[data-type]:not([style*="none"])');if(r)r.closest('table').scrollIntoView({behavior:'smooth',block:'start'})});
$('f-reset').addEventListener('click',function(){['f-age','f-inc','f-ast','f-re','f-car'].forEach(function(i){$(i).value=''});$('f-sido').value='';$('f-mar').value='single';$('f-size').value='1';$('f-w').checked=false;$('f-dual').checked=false;$('f-open').checked=true;
 var rows=document.querySelectorAll('tr[data-type]');for(var i=0;i<rows.length;i++)rows[i].style.display='';$('f-inc-r').textContent='';$('f-sum').textContent='';$('f-why').textContent=''});
})();</script>`;

function detail(n, H) {
  const t = TYPE_BY_NAME[n.type], kv = (rows) => H.table(['항목', '내용'], rows.filter(([, v]) => v).map(([k, v]) => '<tr>' + H.td(k) + H.td(v) + '</tr>'));
  const q = (d, r, ttl) => new URLSearchParams({ dep: d, rent: r, ttl: ttl.slice(0, 60) }).toString().replace(/&/g, '&amp;');
  const sched = kv([['공고일', H.esc(n.notice)], ['접수 기간', n.begin || n.end ? H.esc(`${n.begin || '-'} ~ ${n.end || '-'}`) : '상시 접수'], ['당첨자 발표', H.esc(n.result)],
    ['현재 상태', `<b>${n.status}</b> ${ddayText(n)}`]]);
  const info = kv([['공급 유형', H.esc(n.type)], ['주택 종류', H.esc(n.house)], ['공급 기관', H.esc(n.org)], ['지역', H.esc(placeText(n))], ['총 공급', n.units ? H.comma(n.units) + '호' : ''], ['문의·참고', H.esc(n.contact)]]);
  const hasDep = n.places.some((p) => p.dep > 0);
  const places = H.table(hasDep ? ['단지', '지역', '공급 ', '보증금 ', '월 임대료 ', '계산'] : ['단지', '지역', '공급 '],
    n.places.slice(0, 60).map((p) => '<tr>' + H.td(H.esc(p.name || '-')) + H.td(H.esc([p.sido, p.sgg].filter(Boolean).join(' '))) + H.td(p.units ? H.comma(p.units) + '호' : '-', true) +
      (hasDep ? H.td(p.dep ? manText(p.dep, H) : '-', true) + H.td(p.rent ? H.comma(p.rent) + '만' : '-', true) +
        H.td(p.dep ? `<a href="${H.CALC}/jeonse-loan/?${q(p.dep, p.rent, n.title)}">월 납입액 계산</a>` : '-') : '') + '</tr>'));
  const body = `<p class="hint"><a href="/">홈</a> › <a href="/rental/">임대주택 알리미</a> › <a href="/rental/t/${t ? t[1] : ''}/">${H.esc(n.type)}</a></p>
<h1>${H.esc(n.title)}</h1>
<p class="lead">${H.esc(placeText(n))} · 접수 ${period(n, H)} · 당첨 발표 ${H.esc(n.result ? H.md(n.result) : '-')}</p>
<p>${n.url ? H.link(n.url, '👉 모집공고 원문 보기') : ''}${n.myUrl && n.myUrl !== n.url ? ' · ' + H.link(n.myUrl, '마이홈포털에서 보기') : ''}</p>
<h2>접수 일정</h2>${sched}
<h2>공고 정보</h2>${info}
<h2>단지별 공급${n.places.length > 60 ? ' (60곳까지)' : ''}</h2>${places}
${hasDep ? '<p class="hint">보증금만큼 전세대출을 받는다고 가정하고, 월 임대료와 대출 이자를 합친 월 부담을 계산해 볼 수 있어요. 대출 가능 여부와 금리는 은행·기금 심사로 정해져요.</p>' : ''}
${t ? `<div class="card"><h2 style="margin-top:0">${t[0]}, 누가 신청할 수 있나요?</h2><p>${t[3]}</p><h3>소득·자산 기준</h3><p>${t[4]}</p><h3>임대 조건</h3><p>${t[5]}</p>
<p class="hint">일반적인 안내예요. 이 공고의 자격·소득·자산 기준과 순위는 원문 공고문이 기준이에요.</p></div>` : ''}
<p>내 나이·소득으로 신청 가능한 공고만 보려면 <a href="/rental/">내 조건으로 찾기</a>, 월세·전세 전환은 <a href="${H.CALC}/rent/">전월세 전환 계산기</a>, 청년·신혼부부 지원은 <a href="${H.GRANT}/t/청년/">청년 지원금</a>·<a href="${H.GRANT}/t/신혼부부/">신혼부부 지원금</a>을 함께 보세요.</p>
${notes(H)}`;
  return { p: detailPath(n), crumbs: [['부동산 알리미', '/'], ['임대주택 알리미', '/rental/'], [n.type, t ? `/rental/t/${t[1]}/` : '/rental/'], [n.title, detailPath(n)]],
    title: `${n.title} 접수 일정·자격 | ${n.type} 모집공고`, body,
    desc: `${n.title} (${n.type}, ${placeText(n)}) 접수 ${n.begin || '-'}~${n.end || '-'}, 당첨자 발표 ${n.result || '-'}. 단지별 공급 호수·보증금·월 임대료와 신청 자격 요약.` };
}

function pages(ns, H) {
  const open = ns.filter((n) => n.status === '접수중'), soon = ns.length - open.length;
  const byType = countBy(ns, (n) => n.type), bySido = countBy(ns, (n) => n.sidos);
  const chipT = TYPES.map((t) => `<li><a href="/rental/t/${t[1]}/">${t[0]} <span class="c">${byType[t[0]] || 0}건</span></a></li>`).join('');
  const chipS = SIDOS.map((s) => `<li><a href="/rental/r/${s[1]}/">${s[0]} <span class="c">${bySido[s[0]] || 0}건</span></a></li>`).join('');
  const crumb = (...l) => [['부동산 알리미', '/'], ['임대주택 알리미', '/rental/'], ...l];
  const out = [];
  out.push({ p: '/rental/', crumbs: crumb().slice(0, 2), title: `임대주택 알리미 | 행복주택·국민임대·매입임대·전세임대 모집공고 총정리`,
    desc: `LH·지자체 공공임대 모집공고 ${ns.length}건(접수 중 ${open.length}건)을 지역·유형별로 모아 보고, 내 나이·소득으로 신청해 볼 만한 공고만 걸러 보세요. 매일 갱신.`,
    body: `<h1>임대주택 알리미</h1>
<p class="lead">행복주택·국민임대·영구임대·통합공공임대·매입임대·전세임대 등 <b>공공임대 모집공고</b>를 마이홈포털·청약홈에서 매일 모아 보여줘요. 지금 접수 중 <b>${open.length}건</b>, 접수 예정 ${soon}건이에요.</p>
${FILTER(SIDOS.map((s) => s[0]))}
<p class="hint" style="margin:8px 0">💡 인천·서울의 <b>천원주택</b>(전세임대) 등 지자체 공사 공고는 이 목록에 없어요. <a href="https://www.ih.co.kr" rel="nofollow noopener" target="_blank">iH 인천도시공사</a>·<a href="https://www.i-sh.co.kr" rel="nofollow noopener" target="_blank">SH 서울주택도시공사</a>에서 확인하세요.</p>
<h2>유형별 보기</h2><ul class="chips">${chipT}</ul>
<h2>지역별 보기</h2><ul class="chips">${chipS}</ul>
${list(ns, H)}
${notes(H)}` });
  for (const t of TYPES) {
    const sub = ns.filter((n) => n.type === t[0]), o = sub.filter((n) => n.status === '접수중').length;
    out.push({ p: `/rental/t/${t[1]}/`, crumbs: crumb([t[0], `/rental/t/${t[1]}/`]), noindex: !sub.length, title: `${t[0]} 모집공고 ${H.year}년 | 신청 자격·소득 기준·접수 중 ${o}건`,
      desc: `${t[0]} 신청 자격, 소득·자산 기준, 임대 조건과 지금 접수 중인 ${t[0]} 모집공고 ${o}건(전체 ${sub.length}건)을 지역별로 정리했어요.`,
      body: `<h1>${t[0]} 모집공고 (${sub.length}건)</h1>
<p class="lead">${t[2]}</p>
<div class="card"><h2 style="margin-top:0">${t[0]}, 누가 신청할 수 있나요?</h2><p>${t[3]}</p><h3>소득·자산 기준</h3><p>${t[4]}</p><h3>임대 조건</h3><p>${t[5]}</p>
<p class="hint">일반적인 안내예요. 소득·자산 기준 금액과 순위는 공고마다 달라서 반드시 공고문을 확인하세요.</p></div>
<ul class="chips">${TYPES.filter((x) => x !== t).map((x) => `<li><a href="/rental/t/${x[1]}/">${x[0]}</a></li>`).join('')}</ul>
${list(sub, H)}
${notes(H)}` });
  }
  for (const s of SIDOS) {
    const sub = ns.filter((n) => n.sidos.includes(s[0])), o = sub.filter((n) => n.status === '접수중').length;
    out.push({ p: `/rental/r/${s[1]}/`, crumbs: crumb([s[0], `/rental/r/${s[1]}/`]), noindex: !sub.length, title: `${s[0]} 임대주택 모집공고 ${H.year}년 | 행복주택·국민임대·매입임대 접수 중 ${o}건`,
      desc: `${s[0]} 지역 공공임대 모집공고 ${sub.length}건(접수 중 ${o}건). 행복주택·국민임대·매입임대·전세임대 접수 기간과 당첨자 발표일을 한눈에 보세요.`,
      body: `<h1>${s[0]} 임대주택 모집공고 (${sub.length}건)</h1>
<p class="lead">${s[0]}에서 지금 접수 중이거나 곧 접수하는 공공임대 공고예요. 유형별 자격은 <a href="/rental/">임대주택 알리미</a>에서 내 조건으로 걸러 볼 수 있어요.</p>
<ul class="chips">${TYPES.map((x) => `<li><a href="/rental/t/${x[1]}/">${x[0]}</a></li>`).join('')}</ul>
${list(sub, H)}
${notes(H)}` });
  }
  for (const n of ns) out.push(detail(n, H));
  return out;
}

const notes = (H) => `<div class="card"><b>📌 신청 전에 확인하세요</b>
<ul><li>접수 기간과 자격은 공고 원문이 기준이에요. 공고명을 누르면 요약 페이지로, '원문'을 누르면 LH청약플러스·청약홈·마이홈포털 공고문으로 가요.</li>
<li>보증금·월세가 걱정이라면 <a href="${H.CALC}/rent/">전월세 전환 계산기</a>, 청년·신혼부부 지원은 <a href="${H.GRANT}/t/청년/">청년 지원금</a>·<a href="${H.GRANT}/t/신혼부부/">신혼부부 지원금</a> 모음도 함께 보세요.</li>
<li>인천·서울의 천원주택(전세임대) 등 지자체 공사 공고는 이 목록에 없어요. <a href="https://www.ih.co.kr" rel="nofollow noopener" target="_blank">iH 인천도시공사</a>·<a href="https://www.i-sh.co.kr" rel="nofollow noopener" target="_blank">SH 서울주택도시공사</a> 사이트에서 확인하세요.</li>
<li>자격 여부는 마이홈포털에서 로그인하면 <a href="https://www.myhome.go.kr" rel="nofollow noopener" target="_blank">모의진단</a>으로 미리 확인할 수 있어요.</li></ul></div>`;

module.exports = { HEAD, row, normalize, fromMyhome, fromApplyhome, pages, sidoShort, SIDOS, TYPES, TYPE_BY_NAME, list };
