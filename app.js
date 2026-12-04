const state = {
  step: 0,
  project: '업무시설 복도 벽면 재도장',
  region: '서울특별시',
  use: '업무시설',
  purpose: '벽면 오염 및 부분 박리 보수',
  areaName: '복도 벽면',
  wallLength: 20,
  wallHeight: 2.5,
  openings: 8,
  quantity: 1,
  purposeDetail: '부분 보수 후 전면 도장 여부 검토',
  operation: '운영 중 시공',
  night: '미사용',
  protection: '필요',
  height: '사다리 작업',
  route: '보행동선과 분리 필요',
  selectedMethod: '부분 보수 후 전면 도장',
  coats: 2,
  coverage: 8,
  surplus: 10,
  canSize: 18,
  vat: true,
  budget: 16000000,
  quoteProtection: '미확인',
  quoteDemo: 0,
  quoteWaste: 0,
  quotePaint: 0,
  quoteBase: 0,
  quoteMargin: 0,
  quoteOpening: '세부내역 요청'
};

const methods = {
  paint: [
    {name:'부분 보수 후 전면 도장', condition:'박리 범위가 소량이고 기존 도막 상태 양호', order:'오염 제거 → 균열 보수 → 사포질 → 프라이머 → 도장 2회', materials:'수성 에멀전 페인트 18L / 아크릴 퍼티 / 프라이머', scope:'복도 벽면 전면 및 오염부 보수', impact:'야간 또는 구간 분리 시공 권장', check:'박리 면적, 곰팡이 원인, 개구부 실측'},
    {name:'전면 철거 후 재도장', condition:'박리·도막 불량이 넓고 기초 바탕 상태 불량', order:'철거 → 바탕 보수 → 프라이머 → 도장 2회', materials:'수성 에멀전 페인트 18L / 퍼티 / 메쉬테이프', scope:'기존 도막 전면 철거 및 재도장', impact:'분진 및 냄새 발생 가능, 구간 통제 필요', check:'석면 포함 여부, 철거 범위, 폐기물 처리'},
    {name:'부분 도장 보수', condition:'손상 위치가 명확하고 칠반 차이가 허용 가능', order:'오염 제거 → 퍼티 보수 → 프라이머 → 부분 도장', materials:'수성 에멀전 페인트 4L / 퍼티', scope:'손상부만 보수 및 도장', impact:'작업 구역만 단시간 통제', check:'도막 색상 일치도, 보수 범위 실측'}
  ],
  floor: [
    {name:'부분 보수 및 갱신', condition:'하부층은 안정적이고 손상이 국부적', order:'철거 → 바탕 보수 → 접착 → 마감재 시공', materials:'장판 또는 타일 규격에 따라 산정', scope:'손상 구역 및 노후 구간', impact:'부분 통제 및 청소 필요', check:'하부 바닥 평탄도, 마감재 재고'},
    {name:'전면 교체', condition:'전면 들뜸·파손 또는 노후화', order:'철거 → 바탕 처리 → 접착 → 마감재 시공', materials:'기존 면적에 맞는 장판/타일 및 접착제', scope:'작업 구역 전면 교체', impact:'임시 동선 및 소음 발생', check:'습기 유무, 문틀 간섭, 폐기물량'},
    {name:'보수 패치', condition:'작은 구멍 또는 일부 들뜸', order:'부분 철거 → 바탕 보수 → 패치 시공', materials:'동일 규격 마감재, 접착제', scope:'손상부만 보수', impact:'공사 구간 최소화', check:'재질 일치, 폐기물 구분'}
  ],
  waterproof: [
    {name:'부분 보수', condition:'누수부가 한정되고 하부 바탕 양호', order:'누수부 확인 → 방수층 제거 → 보수 → 상도', materials:'우레탄 또는 시트 방수재', scope:'누수 의심부만 보수', impact:'부분 방수면 사용 제한', check:'누수 원인, 균열 폭, 배수 상태'},
    {name:'부분 면 전면 재시공', condition:'노후 도막이 넓고 균열 반복', order:'기존 방수 제거 → 바탕 보수 → 중도/상도 시공', materials:'방수도료 또는 시트재', scope:'선정 면적 전면 재시공', impact:'방수면 장시간 사용 제한', check:'잔류 수분, 기초 슬라브 상태'},
    {name:'배수 정비 포함 보수', condition:'배수 불량이 누수 원인으로 의심', order:'배수 점검 → 바탕 정리 → 방수 보강', materials:'방수재 및 배수구 부속', scope:'방수면과 배수구 연계 보수', impact:'집수구 주변 시공 및 임시 방수 필요', check:'배수구 위치, 경사도, 우수 유입'}
  ]
};

function wallArea(){ return state.wallLength * state.wallHeight * state.quantity; }
function openingArea(){ return Number(state.openings || 0); }
function paintArea(){ return Math.max(0, wallArea() - openingArea()); }
function purePaint(){ return paintArea() * state.coats / state.coverage; }
function buyPaint(){ return Math.ceil(purePaint() * (1 + state.surplus/100) / state.canSize) * state.canSize; }
function canCount(){ return Math.ceil(purePaint() * (1 + state.surplus/100) / state.canSize); }

function materialCost(){
  const paintUnit = 180000; // 예시: 근거 미확인, 데모 단가
  const base = buyPaint() * paintUnit / state.canSize;
  const labor = paintArea() * 6500 * state.coats;
  const prep = paintArea() * 2500;
  const protect = state.protection === '필요' ? paintArea() * 800 : 0;
  const transport = 350000;
  return {base,labor,prep,protect,transport};
}
function supplyTotal(){ const c=materialCost(); return c.base+c.labor+c.prep+c.protect+c.transport; }
function vatAmount(){ return state.vat ? supplyTotal()*0.1 : 0; }
function total(){ return supplyTotal()+vatAmount(); }

const fmt = n => new Intl.NumberFormat('ko-KR').format(Math.round(n));
const won = n => `${fmt(n)}원`;

function renderSidebar(){
  const steps=['프로젝트','현장 입력','공법 비교','물량·공사비','견적 비교','검토서'];
  return `<aside class="sidebar"><div class="brand"><span class="mark">F</span><div><strong>소규모 시설공사</strong><small>검토 도우미</small></div></div>
  <nav>${steps.map((s,i)=>`<button class="step ${state.step===i?'active':''}" data-step="${i}"><span>${i+1}</span>${s}</button>`).join('')}</nav>
  <div class="sidebar-foot"><span class="status-dot"></span> 임시 저장됨</div></aside>`;
}

function header(title,sub){
  return `<header class="topbar"><div><h1>${title}</h1><p>${sub}</p></div><div class="top-actions"><span class="budget-pill">검토 대상 기본값 2천만원 미만</span><button class="btn ghost" id="exportBtn">내보내기</button></div></header>`;
}

function projectView(){
  return `<div class="project-grid"><div><h2>진행 중인 검토</h2><p class="muted">프로젝트를 선택하거나 새 검토를 시작하세요.</p>
    <article class="project-card"><div class="project-icon">벽</div><div class="project-info"><span class="tag example">예시 프로젝트</span><h3>${state.project}</h3><p>${state.region} · 업무시설 · 복도 벽면</p><div class="project-meta"><span>예상 ${won(total())}</span><span>3개 공종 템플릿 사용 가능</span></div></div><button class="btn primary" data-step="1">검토 이어가기</button></article>
    <button class="btn add-project">＋ 새 프로젝트</button></div>
    <aside class="notice"><b>비용 검토 기준</b><p>부가세 포함 여부와 기관 계약 절차는 별도 확인 항목입니다. 모든 예시 단가는 출처 미확인으로 표시됩니다.</p></aside></div>`;
}

function inputView(){
  const field=(label,key,type='text',suffix='')=>`<label>${label}<div class="field-line"><input type="${type}" data-key="${key}" value="${state[key]}" ${type==='number'?'step="0.1"':''}>${suffix?`<span>${suffix}</span>`:''}</div></label>`;
  return `<div class="form-layout"><section class="form-main"><div class="card"><h2>공사 기본 정보</h2><div class="grid2">${field('공사명','project')}${field('지역','region')}${field('시설 용도','use')}${field('보수 목적','purpose')}${field('작업 구역','areaName')}${field('예산','budget','number','원')}</div></div>
  <div class="card"><h2>현장 치수 및 상태</h2><div class="grid3">${field('가로','wallLength','number','m')}${field('세로','wallHeight','number','m')}${field('개구부 면적','openings','number','m²')}${field('수량','quantity','number','개소')}</div><label>기존 마감 상태<select id="purposeDetail"><option ${state.purposeDetail.includes('부분')?'selected':''}>부분 박리 및 오염 존재</option><option ${state.purposeDetail.includes('전면')?'selected':''}>전면 도장 필요</option></select></label>
  <div class="photo-box"><span>사진 추가</span><small>현장 사진은 관찰 사실로만 기록됩니다.</small></div></div>
  <div class="card"><h2>운영 및 시공 조건</h2><div class="grid2"><label>시설 운영 중 시공<select data-key="operation"><option ${state.operation==='운영 중 시공'?'selected':''}>운영 중 시공</option><option>시공 중 시설 폐쇄</option></select></label><label>야간 작업<select data-key="night"><option>미사용</option><option>필요</option></select></label><label>보양<select data-key="protection"><option ${state.protection==='필요'?'selected':''}>필요</option><option>불필요</option></select></label><label>작업 높이<select data-key="height"><option>사다리 작업</option><option>비계 작업 필요</option><option>지상 작업</option></select></label></div>${field('반입·반출 동선','route')}</div></section>
  <aside class="photo-panel"><h3>사진 분석 구분</h3><div class="legend"><div><span class="dot observed"></span><b>관찰 사실</b><p>벽면 박리 흔적이 사진에 보임</p></div><div><span class="dot assumed"></span><b>AI 추정</b><p>습기 영향 가능성 — 현장 확인 필요</p></div><div><span class="dot measure"></span><b>실측 필요</b><p>개구부와 박리 면적은 현장에서 확인</p></div></div></aside></div>`;
}

function methodView(){
  return `<div class="cards-compare">${methods.paint.map((m,i)=>`<article class="method-card ${state.selectedMethod===m.name?'selected':''}"><div class="method-head"><label><input type="radio" name="method" value="${m.name}" ${state.selectedMethod===m.name?'checked':''}> 대안 ${i+1}</label><span>${state.selectedMethod===m.name?'선택됨':'검토 후보'}</span></div><h3>${m.name}</h3><table><tr><th>적용 조건</th><td>${m.condition}</td></tr><tr><th>작업 순서</th><td>${m.order}</td></tr><tr><th>주요 자재 규격</th><td>${m.materials}</td></tr><tr><th>공사 범위</th><td>${m.scope}</td></tr><tr><th>운영 영향</th><td>${m.impact}</td></tr><tr><th>추가 현장 확인</th><td>${m.check}</td></tr></table></article>`).join('')}</div>`;
}

function quantityView(){
  const c=materialCost();
  return `<div class="calculation-layout"><section><div class="card table-card"><div class="card-title"><div><h2>물량 산출서</h2><p>작업 구역·자재·산식·출처를 확인합니다.</p></div><button class="btn ghost" id="excelQty">엑셀 내보내기</button></div>
  <table class="data-table"><thead><tr><th>작업 구역</th><th>작업 항목</th><th>자재·규격</th><th>단위</th><th>산식</th><th>순수량</th><th>할증률</th><th>발주량</th><th>산출 근거</th></tr></thead><tbody>
  <tr><td>복도 벽면</td><td>면적 산출</td><td>도장 면적</td><td>m²</td><td>(${fmt(wallArea())} − <span class="editable" id="openingsInline" contenteditable="true">${fmt(openingArea())}</span>)</td><td>${fmt(paintArea())} m²</td><td>-</td><td>${fmt(paintArea())} m²</td><td>벽면 실측값 × 수량 − 개구부 실측값</td></tr>
  <tr><td>복도 벽면</td><td>도료 도포</td><td>수성 에멀전·18L 포장</td><td>L</td><td>${fmt(paintArea())}×${state.coats}÷${state.coverage}</td><td>${purePaint().toFixed(1)} L</td><td><input class="inline-number" id="surplusInput" type="number" value="${state.surplus}">%</td><td>${buyPaint()} L (${canCount()}캔)</td><td>도포율 출처 미확인 · 사용자가 입력한 할증률</td></tr>
  <tr><td>복도 벽면</td><td>바탕 정리</td><td>사포·퍼티 보수</td><td>m²</td><td>도장 면적 × 작업단가</td><td>${fmt(paintArea())} m²</td><td>-</td><td><b>실측 필요</b></td><td>예시 산식 · 현장 바탕 상태 확인 필요</td></tr>
  <tr><td>복도 벽면</td><td>보양</td><td>바닥·설비 보호</td><td>m²</td><td>도장 면적 × 보양단가</td><td>${fmt(paintArea())} m²</td><td>-</td><td>${state.protection==='필요'?fmt(paintArea())+' m²':'미적용'}</td><td>${state.protection==='필요'?'예시 단가':'사용자 조건에 따라 미적용'}</td></tr>
  </tbody></table></div></section>
  <aside class="cost-panel"><h3>예상 공사비</h3><div class="total-main">${won(total())}<small>부가세 포함</small></div>
  ${[['재료비',c.base],['노무비',c.labor],['바탕 정리',c.prep],['보양비',c.protect],['운반비',c.transport]].map(([n,v])=>`<div class="cost-row"><span>${n}</span><b>${won(v)}</b></div>`).join('')}<hr><div class="cost-row"><span>공급가액</span><b>${won(supplyTotal())}</b></div><div class="cost-row"><span>부가세</span><b>${won(vatAmount())}</b></div>
  <button class="btn full ghost" id="sourceBtn">산식·출처 자세히 보기</button><p class="source-warning">예시 단가: 근거 미확인 표시 중</p></aside></div>`;
}

function quoteView(){
  const c=materialCost();
  const quoteProtection = state.quoteProtection==='확인'?1:0;
  const quoteItems=[
    ['도료 및 도장','도료',buyPaint(),buyPaint(),c.base,c.base+c.base*0.08,0.08],
    ['노무·도장','도장',paintArea(),paintArea(),c.labor,c.labor*1.12,0.12],
    ['바탕 정리','바탕 정리',paintArea(),paintArea(),c.prep,c.prep*1.15,0.15],
    ['보양','보양비',paintArea(),quoteProtection,c.protect,state.quoteProtection==='확인'?c.protect*1.1:0,state.quoteProtection==='확인'?0.1:null],
  ];
  const quoteTotal=quoteItems.reduce((a,r)=>a+(r[5]||0),0);
  return `<div class="quote-layout"><div class="card table-card"><div class="card-title"><div><h2>업체 견적 비교</h2><p>추정액과 견적액을 항목별로 대조합니다.</p></div><button class="btn ghost" id="importQuote">엑셀 업로드</button></div>
  <table class="data-table"><thead><tr><th>항목</th><th>규격</th><th>예상수량</th><th>견적수량</th><th>추정액</th><th>견적액</th><th>차이</th><th>차이율</th></tr></thead><tbody>${quoteItems.map(r=>{const diff=(r[5]||0)-r[4];const rate=r[6]==null?null:r[6]*100; return `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${fmt(r[2])}</td><td>${r[3]===0?'미확인':fmt(r[3])}</td><td>${won(r[4])}</td><td>${r[5]===0?'미산출':won(r[5])}</td><td class="${diff>0?'red':''}">${diff?won(diff):'-'}</td><td>${rate===null?'비교 조건 확인':fmt(rate)+'%'}</td></tr>`}).join('')}</tbody></table></div>
  <aside class="check-panel"><h3>업체 확인 필요 항목</h3><div class="check-item"><span class="icon warn">!</span><div><b>보양 범위 미확인</b><p>견적서에 바닥·설비 보양 항목이 별도로 표기되지 않았습니다.</p><button class="question-btn" id="copyQuestion">확인 질문 초안 복사</button></div></div><div class="check-item"><span class="icon info">i</span><div><b>부가세 포함 범위 확인</b><p>대시보드 추정액은 부가세 포함 기준입니다.</p></div></div></aside>
  <div class="quote-input card"><h3>견적 입력</h3><label>보양 항목<select id="quoteProtection"><option>미확인</option><option ${state.quoteProtection==='확인'?'selected':''}>확인됨</option></select></label><label>일식 항목 메모<textarea id="quoteOpening">${state.quoteOpening}</textarea></label></div></div>`;
}

function reportView(){
  return `<div class="report-page"><div class="report-actions"><button class="btn ghost" id="printBtn">A4 인쇄</button><button class="btn primary" id="excelFinal">엑셀 내보내기</button></div>
  <article class="a4"><header><div><span class="agency">기관 내부 검토용</span><h1>소규모 시설공사 검토서</h1></div><div class="approval"><b>검토일</b><span>2026-12-04</span></div></header>
  <section class="summary-strip"><div><small>공사 범위</small><b>${state.areaName}</b></div><div><small>선택 공법</small><b>${state.selectedMethod}</b></div><div><small>예상 공사비</small><b>${won(total())}</b></div><div><small>견적 차이</small><b>확인 필요 항목 2건</b></div></section>
  <section><h2>1. 현장 조건</h2><table class="report-table"><tr><th>공사명</th><td>${state.project}</td><th>지역</th><td>${state.region}</td></tr><tr><th>시설 용도</th><td>${state.use}</td><th>작업 구역</th><td>${state.areaName}</td></tr><tr><th>가로 × 세로</th><td>${state.wallLength}m × ${state.wallHeight}m</td><th>개구부 면적</th><td>${state.openings}m²</td></tr><tr><th>운영 조건</th><td>${state.operation}</td><th>보양·작업 높이</th><td>${state.protection} · ${state.height}</td></tr></table></section>
  <section><h2>2. 선택 공법 및 사유</h2><p>${methods.paint.find(m=>m.name===state.selectedMethod)?.scope || ''}</p><p class="muted">선택 사유: 적용 범위와 운영 영향을 검토한 후보 중 현장 확인이 가능한 대안입니다.</p></section>
  <section><h2>3. 산출 근거</h2><p>도장 면적 ${fmt(paintArea())}m² = 벽체 면적 ${fmt(wallArea())}m² − 개구부 ${fmt(openingArea())}m²</p><p>도료 소요량 ${purePaint().toFixed(1)}L = 면적 × 도장횟수(${state.coats}) ÷ 도포율(${state.coverage}m²/L)</p><p>발주량 ${buyPaint()}L = 소요량 × (1+${state.surplus}%) ÷ 18L 올림</p><p class="warning-text">※ 시연용 예시 단가이며 출처 미확인입니다.</p></section>
  <section><h2>4. 업체 견적 차이 및 확인 사항</h2><ul><li>보양 비용이 견적서에 별도 확인되지 않아 확인 질문이 필요합니다.</li><li>일식 항목은 세부 내역 요청 또는 비교 조건 확인이 필요합니다.</li><li>부가세 포함 범위를 계약 견적서에서 확인해야 합니다.</li></ul></section>
  <section><h2>5. 검토자 의견</h2><div class="signature-box">검토자 의견 입력란</div><div class="signatures"><div>담당자</div><div>검토자</div><div>결재자</div></div></section>
  </article></div>`;
}

function sourceModal(){
  return `<div class="modal-backdrop" id="modal"><div class="modal"><div class="modal-head"><h2>산식·출처 상세</h2><button id="closeModal">×</button></div><table class="data-table"><tr><th>항목</th><th>값</th><th>산식·출처</th></tr><tr><td>도장 면적</td><td>${fmt(paintArea())}m²</td><td>벽체 면적 ${fmt(wallArea())}m² − 개구부 ${fmt(openingArea())}m² · 사용자 입력값</td></tr><tr><td>도포율</td><td>${state.coverage}m²/L</td><td>근거 미확인 · 예시값 (사용자 변경 가능)</td></tr><tr><td>할증률</td><td>${state.surplus}%</td><td>사용자 입력값 · 출처 미확인</td></tr><tr><td>도료 단가</td><td>예시 단가</td><td>출처 미확인 · 실제 검토 시 물가정보지 등록 필요</td></tr></table></div></div>`;
}

function render(){
  document.body.className='';
  const app=document.getElementById('app');
  app.innerHTML=`${renderSidebar()}<main class="main">${header(['프로젝트 목록','현장 입력','공법 비교','물량·공사비 산출','업체 견적 비교','검토서 출력'][state.step],['등록된 검토 프로젝트','현장 사진과 치수 입력','적용 가능한 공법 후보 검토','자재 물량과 예상 비용 계산','업체 견적 항목 대조','기관 내부 검토 및 결재용'][state.step])}<div class="content">${[projectView,inputView,methodView,quantityView,quoteView,reportView][state.step]()}</div></main>`;
  bind();
}

function bind(){
  document.querySelectorAll('[data-step]').forEach(el=>el.addEventListener('click',()=>{state.step=Number(el.dataset.step);render();}));
  document.querySelectorAll('[data-key]').forEach(el=>el.addEventListener('input',()=>{state[el.dataset.key]=el.type==='number'?Number(el.value):el.value;}));
  document.querySelectorAll('input[name="method"]').forEach(el=>el.addEventListener('change',()=>{state.selectedMethod=el.value;render();}));
  document.querySelectorAll('select[data-key]').forEach(el=>el.addEventListener('change',()=>{state[el.dataset.key]=el.value;}));
  const openingsInline=document.getElementById('openingsInline'); openingsInline?.addEventListener('input',()=>{state.openings=Number(openingsInline.textContent)||0;render();});
  const surplus=document.getElementById('surplusInput'); surplus?.addEventListener('change',()=>{state.surplus=Number(surplus.value)||0;render();});
  const quoteProtection=document.getElementById('quoteProtection'); quoteProtection?.addEventListener('change',()=>{state.quoteProtection=quoteProtection.value;render();});
  document.getElementById('sourceBtn')?.addEventListener('click',()=>{document.body.insertAdjacentHTML('beforeend',sourceModal());document.getElementById('closeModal').onclick=()=>document.getElementById('modal').remove();});
  document.getElementById('printBtn')?.addEventListener('click',()=>window.print());
  document.getElementById('copyQuestion')?.addEventListener('click',async()=>{await navigator.clipboard?.writeText('바닥 철거 단가에 폐기물 상차·운반·처리비가 모두 포함되어 있습니까? 보양 범위도 확인해 주세요.');const b=document.getElementById('copyQuestion');b.textContent='복사됨';});
  document.getElementById('excelQty')?.addEventListener('click',()=>exportCSV('물량산출서.csv',['작업구역,작업항목,자재규격,단위,순수량,발주량,근거','복도 벽면,도장 면적,수성 에멀전,㎡,'+paintArea()+','+buyPaint()+',예시 산식']));
  document.getElementById('excelFinal')?.addEventListener('click',()=>exportCSV('검토서.csv',['항목,값','공사명,'+state.project,'선택공법,'+state.selectedMethod,'예상공사비,'+total()]));
  document.getElementById('exportBtn')?.addEventListener('click',()=>exportCSV('검토결과.csv',['항목,값','공사명,'+state.project,'예상공사비,'+total()]));
}
function exportCSV(name,rows){const blob=new Blob(['\ufeff'+rows.join('\n')],{type:'text/csv;charset=utf-8'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href);}
render();
