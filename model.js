const trades = {paint:'실내 도장', floor:'바닥 마감재 교체', waterproof:'옥상·외벽 부분 방수',...extraTrades};
const commonFields = {zone:'작업 구역', condition:'기존 마감 상태', length:'가로 (m)', width:'세로 (m)', height:'높이 (m)', count:'동일 구역 수', operation:'운영 중 시공', night:'야간 작업', protection:'보양', access:'작업 높이·접근 장비', route:'반입·반출 동선'};
const specificFields = {
 paint:{openings:'공제할 전체 개구부 (㎡)', partial:'부분 보수 실측 면적 (㎡)', coats:'도장 횟수', coverage:'제품 1회 도포율 (㎡/L)', coverageSource:'도포율 자료', pack:'제품 포장량 (L)', waste:'할증률 (%)', wasteSource:'할증 근거', protectionArea:'보양 면적 (㎡)'},
 floor:{partial:'부분 시공 실측 면적 (㎡)', moisture:'바탕 습기·평탄도', pack:'포장당 면적 (㎡)', waste:'할증률 (%)', wasteSource:'할증 근거', protectionArea:'보양 면적 (㎡)'},
 waterproof:{partial:'부분 방수 실측 면적 (㎡)', drainage:'배수·균열·누수 확인 사항', coverage:'제품 1회 사용량 (kg/㎡)', coverageSource:'제품 사용량 자료', coats:'시공 횟수', pack:'제품 포장량 (kg)', waste:'할증률 (%)', wasteSource:'할증 근거', protectionArea:'보양 면적 (㎡)', drains:'정비할 배수구 (개)'}
};
const numeric = new Set('length width height count openings partial coats coverage pack waste protectionArea drains restoration fittings diameter slope areaMeasured trees frequency mowingFrequency pruningFrequency'.split(' '));
const row = (id,name,spec,unit,formula,category,when='always')=>({id,name,spec,unit,formula,category,when,includes:''});
const logistics = [
 row('protection','보양','바닥·설비 보호','㎡','protection','경비','protection'),
 row('waste','폐기물 처리','철거 폐기물','㎡','area','경비','removal'),
 row('transport','운반','현장 반입·반출','회','one','경비')
];
const setup = {
 paint:[row('material','도료','수성 에멀전','L','pack','재료비'),row('labor','도장','롤러 도장','㎡·회','passes','노무비'),row('prep','바탕 정리','퍼티·연마','㎡','area','노무비'),row('removal','철거','기존 도막 제거','㎡','area','노무비','removal'),...logistics],
 floor:[row('material','바닥 마감재','바닥재·접착제','㎡','pack','재료비'),row('labor','설치','마감재 부착','㎡','area','노무비'),row('prep','바탕 정리','바닥 평탄화','㎡','area','노무비'),row('removal','철거','기존 바닥재 철거','㎡','area','노무비','removal'),...logistics],
 waterproof:[row('material','방수재','도막 방수재','kg','pack','재료비'),row('labor','방수 시공','방수층 도포','㎡·회','passes','노무비'),row('prep','바탕 정리','균열·바탕 보수','㎡','area','노무비'),row('removal','철거','노후 방수층 제거','㎡','area','노무비','removal'),row('drain','배수구 정비','배수구 부속','개','drains','경비','drains'),...logistics]
};
const clone = data=>JSON.parse(JSON.stringify(data));
const uid = ()=>globalThis.crypto?.randomUUID?.() || Math.random().toString(36).slice(2);
const template = kind=>({
 fields:kind in extraFields?{zone:'작업 구역',condition:'기존 상태·보수 목적',operation:'운영 중 작업',night:'야간 작업',route:'반입·반출 동선',...extraFields[kind]}:{...commonFields,...specificFields[kind]},
 methods:methods[kind].map((m,i)=>kind in extraTrades?{...m}:{...m,partial:kind==='paint'?i===2:kind==='floor'?i!==1:i===0,removal:kind==='paint'?i===1:true,drain:kind==='waterproof'&&i===2}),
 rows:clone((kind in extraTrades?extraRows():setup)[kind])
});
function newWork(kind,templates){
 return {id:uid(),kind, template:clone(templates[kind]), values:kind==='custom'?{}:{count:1}, method:0, reason:'', observed:'', photos:[], rates:{}, edits:{}, checks:[]};
}
function newProject(name='새 프로젝트'){
 return {id:uid(),name,region:'',use:'',purpose:'',hours:'',budget:null,limit:20000000,works:[],quotes:[],extras:[],vat:null,contract:'',opinion:'',date:new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})};
}
function initialData(){
 const templates=Object.fromEntries(Object.keys(trades).map(kind=>[kind,template(kind)]));
 const p={...newProject('업무시설 복도 벽면 재도장'),id:'example',example:true,region:'서울특별시',use:'업무시설',purpose:'복도 벽면 오염 및 부분 박리 보수',hours:'평일 18시 이후',budget:16000000,vat:10};
 const w=newWork('paint',templates);
 Object.assign(w,{reason:'박리부를 먼저 보수하고 구역별로 전면 도장하여 색상 차이를 줄임',values:{zone:'복도 벽면',condition:'부분 박리 및 오염',length:20,height:2.5,count:1,openings:8,coats:2,coverage:8,pack:18,waste:10,operation:'운영 중 시공',night:'필요',protection:'필요',access:'사다리 작업 검토',route:'보행 동선과 분리',protectionArea:16}});
 const exampleRates={material:10000,labor:6500,prep:2500,protection:800,transport:350000};
 w.rates=Object.fromEntries(Object.entries(exampleRates).map(([id,price])=>[id,{price,example:true}]));
 p.works.push(w);
 p.quotes.push({kind:'paint',zone:'복도 벽면',name:'도장',spec:'롤러 도장',unit:'㎡·회',quantity:84,price:7400,vat:'별도',includes:'',example:true});
 return {templates,...addWorkExamples(templates,p)};
}
function restoreData(saved,fresh){
 if(!saved?.projects||!saved.templates||!saved.sources)return fresh;
 if(saved.typeVersion===fresh.typeVersion)return saved;
 return {...saved,typeVersion:fresh.typeVersion,templates:{...fresh.templates,...saved.templates},
  projects:[...saved.projects,...fresh.projects.filter(p=>!saved.projects.some(old=>old.id===p.id))],
  sources:[...saved.sources,...fresh.sources.filter(s=>!saved.sources.some(old=>old.id===s.id))]};
}
const num = value=>value!==null && value!==undefined && String(value).trim()!=='' && Number.isFinite(Number(value)) && Number(value)>=0 ? Number(value):null;
const fmt = value=>value==null?'—':Number(value).toLocaleString('ko-KR',{maximumFractionDigits:4});
const money = value=>value==null?'미산출':fmt(value)+'원';
function quantities(w,project){
 const v=w.values, m=w.template.methods[w.method];
 const n=key=>num(v[key]);
 const opening=w.kind==='paint'?n('openings'):0;
 const side=w.kind==='paint'?n('height'):n('width');
 const dims=[n('length'),side,n('count'),opening];
 const gross=dims.slice(0,3).reduce((a,b)=>a*b,1);
 const area=m.partial?n('partial'):dims.includes(null)||opening>gross?null:gross-opening;
 const areaText=m.partial?'부분 시공 실측 면적':dims.slice(0,3).map(fmt).join(' × ')+(w.kind==='paint'?' − '+fmt(opening):'');
 const coats=n('coats');
 const coverage=n('coverage');
 const pure=w.kind==='floor'?area:area==null||!coats||!coverage?null:w.kind==='paint'?area*coats/coverage:area*coats*coverage;
 const waste=n('waste'), pack=n('pack');
 const adjusted=pure==null||waste==null?null:pure*(1+waste/100);
 const purchase=adjusted==null||!pack?null:Math.ceil(adjusted/pack-1e-10)*pack;
 const run=n(m.partial?'partial':'length');
 const pipeAdjusted=run==null||waste==null?null:run*(1+waste/100);
 const pipeOrder=pipeAdjusted==null||!pack?null:Math.ceil(pipeAdjusted/pack-1e-10)*pack;
 const product=(...values)=>[values.includes(null)?null:values.reduce((a,b)=>a*b,1),values.map(fmt).join(' × ')];
 const quantity=value=>[value,value,fmt(value)+' · 담당자 입력'];
 const multiplied=(...values)=>{const [value,text]=product(...values);return [value,value,text];};
 const formulas={
  area:[area,area,areaText],
  pack:[pure,purchase,(w.kind==='floor'?areaText:fmt(area)+' × '+fmt(coats)+(w.kind==='paint'?' ÷ ':' × ')+fmt(coverage))+' / '+fmt(pure)+' × (1 + '+fmt(waste)+'%) = '+fmt(adjusted)+' / '+fmt(adjusted)+' ÷ '+fmt(pack)+' 올림 × '+fmt(pack)],
  passes:[area==null||!coats?null:area*coats,area==null||!coats?null:area*coats,fmt(area)+' × '+fmt(coats)],
  protection:[n('protectionArea'),n('protectionArea'),'보양 면적 실측'],
  drains:[n('drains'),n('drains'),'배수구 실측 수량'],
  one:[1,1,'프로젝트 작업 구역당 1회'],
  direct:[null,null,'직접 입력'],
  run:[run,run,(m.partial?'부분':'전체')+' 교체 연장 '+fmt(run)+' m'],
  pipeOrder:[run,pipeOrder,fmt(run)+' × (1 + '+fmt(waste)+'%) = '+fmt(pipeAdjusted)+' / '+fmt(pipeAdjusted)+' ÷ '+fmt(pack)+' 올림 × '+fmt(pack)],
  fittings:quantity(n('fittings')),
  trench:multiplied(run,n('width'),n('height')),
  restoration:multiplied(run,n('restoration')),
  landArea:multiplied(n('areaMeasured'),n('mowingFrequency')),
  landTrees:multiplied(n('trees'),n('pruningFrequency')),
  frequency:quantity(n('frequency')),
  measuredArea:quantity(n('areaMeasured')),
  measuredLength:quantity(n('length')),
  crossVolume:multiplied(n('length'),n('width'),n('height')),
  count:quantity(n('count'))
 };
 const active={always:true,removal:m.removal,protection:v.protection!=='불필요',drains:m.drain,excavation:m.excavation,trenchless:m.trenchless,mowing:m.mowing,pruning:m.pruning};
 return w.template.rows.filter(r=>active[r.when]).map(r=>{
  const edit=w.edits[r.id]||{};
  const [pure,calculated,formula]=r.formula==='measured'?
   measuredQuantity(r.measurement):formulas[r.formula]||formulas.direct;
  const order=num(edit.order)??calculated;
  const savedRate=w.rates[r.id]||{};
  const changed=savedRate.automatic&&(estimateTarget(w,{...r,...edit,kind:w.kind,trade:w.kind==='custom'&&v.service?v.service:trades[w.kind]})!==savedRate.target||
   (project&&(project.date!==savedRate.date||project.region!==savedRate.region)));
  const rate=changed?{}:savedRate;
  const price=num(rate.price);
  return {...r,...edit,kind:w.kind,trade:w.kind==='custom'&&v.service?v.service:trades[w.kind],work:w.id,zone:v.zone||'미입력',pure,order,formula:formula+(num(edit.order)!=null?' · 발주량 직접 입력':''),waste:['pack','pipeOrder'].includes(r.formula)?waste:null,
   basis:(r.formula==='pack'?[...(w.kind==='floor'?[]:['제품 기준 '+(v.coverageSource||'근거 미확인')]),'할증 '+(v.wasteSource||'근거 미확인'),'입력값 '+(w.exampleInputEdited?'담당자 수정':rate.example?'예시':'담당자 입력')].join(' · '):r.formula==='pipeOrder'?'실측 연장 · 제품 길이 입력 · 할증 '+(v.wasteSource||'근거 미확인'):'현장 입력값 및 선택 공법'),
   rate,price,amount:order==null||price==null?null:Math.round(order*price),
   source:rate.source?sourceLabel(rate.source):rate.example?'예시 · 근거 미확인':'근거 미확인'};
 });
}
function cost(p){
 const rows=p.works.flatMap(work=>quantities(work,p));
 const categories=['재료비','노무비','경비'];
 const grouped=Object.fromEntries(categories.map(c=>[c,rows.filter(r=>r.category===c).reduce((a,r)=>a+(r.amount??0),0)]));
 const base=Object.values(grouped).reduce((a,b)=>a+b,0);
 const extras=p.extras.map(e=>({...e,amount:e.name&&num(e.rate)!=null?Math.round(base*num(e.rate)/100):null}));
 const supply=base+extras.reduce((a,e)=>a+(e.amount??0),0);
 const vat=num(p.vat)==null?null:Math.round(supply*num(p.vat)/100);
 return {rows,grouped,base,extras,supply,vat,total:vat==null?null:supply+vat,incomplete:!rows.length||rows.some(r=>r.amount==null)||extras.some(e=>e.amount==null),vatLabel:vat==null?'부가세 기준 미입력':num(p.vat)===0?'부가세 0% 입력':'부가세 '+p.vat+'% 포함'};
}
const sourceTypes={material:'물가정보지', productivity:'표준품셈', labor:'노임·장비 단가', case:'나라장터 사례', technical:'설계·시방·현장 근거'};
const sourceFields={
 material:{publisher:'발행처',date:'발행월',name:'품명',spec:'규격',unit:'단위',price:'가격',page:'페이지',vat:'부가세',shipping:'운반 포함',priceRegion:'단가 적용 지역 (선택)',targetName:'연결할 산출서 항목명 (선택)'},
 productivity:{date:'적용 연도',chapter:'편·장·항목',name:'작업명',unit:'투입 단위',input:'단위 작업당 투입량',condition:'적용 조건·보정 근거',trade:'적용 공종',method:'적용 공법명',workSpec:'작업 규격',workUnit:'작업 단위',resource:'연결할 직종·장비',resourceSpec:'직종·장비 규격 (선택)',costCategory:'비용 구분',siteCondition:'자동 적용 현장 상태 또는 공통',includesWork:'포함 작업 (선택)',targetName:'연결할 산출서 항목명 (선택)'},
 labor:{publisher:'자료명',date:'기준 시점',name:'직종·장비',unit:'단위',price:'단가',resourceSpec:'직종·장비 규격 (선택)',priceRegion:'단가 적용 지역 (선택)'},
 case:{number:'공고번호',region:'지역',date:'시점',name:'공사명',trade:'공종',scope:'범위·규모',quantity:'수량·단위',condition:'현장 조건',priceType:'금액 종류',price:'금액',vat:'부가세',url:'원문 링크',detail:'공개 세부 내역 (항목·규격·단위·단가)',quantityItem:'비교 수량 항목 (선택)',quantityUnit:'비교 단위 (선택)',quantityValue:'비교 수량 (선택)'},
 technical:{publisher:'발행처·작성 주체',date:'기준 시점·개정일',name:'문서·기록명',page:'도면 번호·쪽·조항',condition:'인용 기준·적용 조건',url:'원문 링크 (선택)'}
};
function sourceLabel(s){
 if(!s)return '근거 미확인';
 const missing=!evidenceComplete(s);
 return [s.example?'예시':'등록 자료',...Object.keys(sourceFields[s.type]||{}).filter(k=>s[k]!=null&&s[k]!=='').map(k=>sourceFields[s.type][k]+' '+s[k]),s.productivity?'투입 근거 '+sourceLabel(s.productivity):'',s.autoFormula?'자동 단가 산식 '+s.autoFormula:'',s.adjustment?'보정 '+s.adjustment:'',missing?'근거 미확인 · 필수 정보 누락':''].filter(Boolean).join(' · ');
}
const quoteFields={kind:'공종',zone:'작업 구역',name:'항목',spec:'규격',unit:'단위',quantity:'수량',price:'단가',vat:'부가세',includes:'포함 작업'};
function compare(p,c=cost(p)){
 const clean=x=>String(x??'').trim().replace(/\s/g,'').toLowerCase();
 const equal=(a,b)=>clean(a)===clean(b);
 const used=new Set();
 const result=c.rows.map(r=>{
  const candidates=p.quotes.map((q,i)=>({q,i})).filter(({q})=>(equal(q.kind,r.kind)||equal(q.kind,trades[r.kind])||equal(q.kind,r.trade))&&equal(q.zone,r.zone)&&equal(q.name,r.name));
  const match=candidates.length===1?candidates[0]:null;
  const {q,i}=match||{};
  if(match)used.add(i);
  const price=num(q?.price), qty=num(q?.quantity);
  const amount=price==null||qty==null?null:Math.round(price*qty);
  const subtotal=q?.vat==='별도'?amount:q?.vat==='포함'&&amount!=null&&num(p.quoteVat)!=null?Math.round(amount/(1+num(p.quoteVat)/100)):null;
  const lump=q?.unit==='일식';
  const aligned=q&&!lump&&q.spec&&equal(q.spec,r.spec)&&equal(q.unit,r.unit)&&equal(q.includes,r.includes)&&qty===r.order&&subtotal!=null&&r.amount!=null;
  const diff=aligned?subtotal-r.amount:null;
  const rate=diff==null||!r.amount?null:diff/r.amount*100;
  const large=rate!=null&&Math.abs(rate)>=10;
  const status=lump?'세부 내역 요청':!aligned?'비교 조건 확인':large?'차이 확인':'비교 완료';
  const question=r.id==='protection'&&!q?'보양 비용과 바닥·설비 보양 범위가 어느 견적 항목에 포함되어 있습니까?':r.id==='removal'&&(!aligned||large)?'철거 단가에 폐기물 상차·운반·처리비가 모두 포함되어 있습니까?':status==='비교 완료'?'':r.name+'의 규격, 수량, 포함 작업과 부가세 기준을 확인해 주시겠습니까?';
  return {r,q,amount,subtotal,diff,rate,status,question};
 });
 p.quotes.forEach((q,i)=>{
  if(used.has(i))return;
  const lump=q.unit==='일식', price=num(q.price), qty=num(q.quantity);
  result.push({q,amount:price==null||qty==null?null:Math.round(price*qty),status:lump?'세부 내역 요청':'비교 조건 확인',question:(q.name||'해당 견적 항목')+'의 작업 구역, 세부 작업과 수량을 확인해 주시겠습니까?'});
 });
 return result;
}
