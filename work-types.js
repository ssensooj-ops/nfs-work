const extraTrades={
 pipe:'관거 교체 공사',
 landscape:'조경 유지관리 용역',
 custom:'기타 공사·용역'
};
const extraFields={
 pipe:{
  length:'전체 교체 길이 (m)', partial:'부분 교체 길이 (m)', width:'굴착 폭 (m)',
  height:'평균 굴착 깊이 (m)', restoration:'포장 복구 폭 (m)', fittings:'부속·접속부 수량 (개)',
  waste:'관 자재 할증률 (%)', wasteSource:'할증 근거', pack:'관 제품 길이 (m/본)',
  service:'관거 용도', diameter:'설계 관경 (mm)', slope:'현장 또는 설계 구배 (%)',
  utility:'매설물 간섭 확인', diversion:'임시 배수·통수 계획', access:'장비 진입·굴착 안전 조건'
 },
 landscape:{
  service:'과업 종류', areaMeasured:'실측 관리 면적 (㎡)', trees:'관리 대상 수목 (주)',
  mowingFrequency:'예초·제초 횟수', pruningFrequency:'수목 전정 횟수',
  frequency:'잔재 수거·처리 횟수', season:'작업 시기·과업 기간',
  access:'이용자 통제·장비 접근', disposal:'잔재 반출·처리 조건'
 },
 custom:{
  service:'세부 작업 유형', areaMeasured:'실측 시공 면적 (㎡)', length:'실측 시공 길이 (m)',
  width:'단면 폭 (m)', height:'단면 높이·깊이 (m)', count:'대상 개수 (개)',
  access:'장비 접근·작업 조건'
 }
};
const makeMethod=(name,condition,order,materials,scope,impact,check,flags={})=>({name,condition,order,materials,scope,impact,check,...flags});
Object.assign(methods,{
 pipe:[
  makeMethod('개착 후 구간 교체','교체 경로와 개착 공간이 확보되는 구간','탐사·측량 → 굴착 → 기존 관 철거 → 관 부설 → 검사 → 되메우기·복구','설계 관경·재질의 관, 이음재, 기초재','지정 구간 교체 및 포장 복구','통행 통제와 임시 배수 검토','관저고·구배, 지장물, 굴착 안전과 복구 폭',{excavation:true,removal:true}),
  makeMethod('국부 개착 교체','손상이 한정되고 양쪽 기존 관 접속이 가능한 구간','손상 범위 확인 → 국부 굴착 → 접속 → 검사·복구','기존 관과 호환되는 관 및 이음재','실측 손상 구간과 접속부','통제 구간은 줄어들 수 있으며 임시 배수 검토 필요','손상 연장, 접속 상태, 잔존 관 상태',{partial:true,excavation:true,removal:true}),
  makeMethod('비개착 교체 검토','기존 관의 경로와 양단 작업 공간을 활용할 수 있는 경우','내부 조사 → 장비 및 방법 검토 → 시공 → 검사','현장 조건과 시방으로 정할 관 및 접속 부속','지정 구간 및 장비 작업구','노면 개착 범위는 작업구 계획으로 확인','기존 관 재질, 접속부, 작업구 굴착·복구, 장비 적용성',{trenchless:true})
 ],
 landscape:[
  makeMethod('예초·제초 중심 관리','면적과 관리 횟수가 정해진 경우','관리 범위 표시 → 예초·제초 → 수거 → 검수','작업 장비, 보호 및 수거 용품','관리 면적과 작업 횟수','작업 시간대 보행자 동선 관리 필요','면적 공제, 작업 높이, 부산물 처리',{mowing:true}),
  makeMethod('수목 전정 중심 관리','관리 대상 수목과 전정 범위가 정해진 경우','수목 조사 → 안전구역 확보 → 전정 → 수거·검수','전정 장비, 작업 높이별 접근 장비','수목 수와 작업 횟수','구간 통제와 낙하물 관리 필요','수종·수고, 작업 시기, 반출 범위',{pruning:true}),
  makeMethod('예초·전정 통합 관리','면적 작업과 수목 작업을 함께 발주하는 경우','구역별 작업 순서 지정 → 예초·전정 → 수거·검수','예초·전정 장비 및 수거 용품','면적과 수목 수를 각각 산출','작업별 통제 기간 확인','중복 인력·수거 비용과 작업 일정',{mowing:true,pruning:true})
 ],
 custom:[
  makeMethod('담당자 지정 공법','작업 시방서와 현장 여건으로 적용 조건 입력','작업 순서 편집','자재 및 규격 편집','작업 범위 편집','운영 영향 편집','공법 비교용 근거와 현장 확인 사항 등록'),
  makeMethod('부분 보수 검토','국부 손상 범위와 기존 부재의 상태 확인','현장 확인 → 부분 보수 → 검수','부착·접속 규격 검토','손상 구역 실측','부분 통제 검토','보수 범위와 기존 부재 호환성'),
  makeMethod('구역 교체 검토','지정 범위의 교체 필요성과 작업 공간 확인','기존 항목 제거 → 시공 → 복구·검수','교체 부재의 설계 규격 검토','선택 구역 교체','반입·반출과 운영 중단 검토','철거 및 폐기물 적용 여부',{removal:true})
 ]
});
function extraRows(){
 return {
  pipe:[
   row('material','교체관','설계 관경·재질','m','pipeOrder','재료비'),
   row('labor','관 부설','부설·접속 작업','m','run','노무비'),
   row('fittings','관 부속·접속재','이음관 및 접속부','개','fittings','재료비'),
   row('excavation','굴착','평균 단면 기준','㎥','trench','경비','excavation'),
   row('removal','기존 관 철거','기존 관 해체','m','run','노무비','removal'),
   row('backfill','되메우기·다짐','기초층·관체 공제 후 작업량','㎥','direct','경비','excavation'),
   row('restore','포장 복구','복구 폭 기준','㎡','restoration','경비','excavation'),
   row('pits','작업구 굴착·복구','작업구 내역별 산출','식','direct','경비','trenchless'),
   row('inspection','관거 검사','교체 구간 기준','m','run','경비')
  ],
  landscape:[
   row('mowing','예초·제초','과업 구역 기준','㎡·회','landArea','노무비','mowing'),
   row('pruning','수목 전정','수목별 작업 조건 확인','주·회','landTrees','노무비','pruning'),
   row('debris','잔재 수거·처리','용역별 물량·단위 확인','회','frequency','경비')
  ],
  custom:[row('custom','작업 항목','규격 입력','식','direct','노무비')]
 };
}
const extraFormulas={
 run:'관거 교체 연장',pipeOrder:'관 발주 연장과 포장 올림',fittings:'부속 실측 수량',
 trench:'굴착 연장 × 폭 × 깊이',restoration:'복구 연장 × 폭',landArea:'관리 면적 × 작업 횟수',
 landTrees:'수목 수 × 작업 횟수',frequency:'작업 횟수',measuredArea:'실측 면적',
 measuredLength:'실측 길이',crossVolume:'실측 길이 × 폭 × 깊이',count:'대상 개수'
};

const criteriaTypes={field:'현장 입력값',pure:'산출 순수량',order:'적용 발주량'};
const criteriaOperators={eq:'일치',min:'이상',max:'이하',text:'텍스트 일치'};
function evaluateCriteria(work,methodIndex=work.method){
 const values=work.values;
 const rows=quantities({...work,method:methodIndex});
 return (work.checks||[]).filter(check=>check.method===''||check.method==null||Number(check.method)===methodIndex).map(check=>{
  const row=rows.find(row=>row.id===check.target);
  const actual=check.kind==='field'?values[check.target]:row?.[check.kind];
  const raw=String(actual??'').trim();
  const expected=String(check.expected??'').trim();
  const actualNumber=raw!==''&&Number.isFinite(Number(raw))?Number(raw):null;
  const targetNumber=expected!==''&&Number.isFinite(Number(expected))?Number(expected):null;
  const missing=!raw||!expected||!check.target;
  const fieldUnit=check.kind==='field'&&numeric.has(check.target)?work.template.fields[check.target]?.match(/\(([^()]+)\)$/)?.[1]:null;
  const unitMismatch=Boolean((row||fieldUnit)&&(!check.unit||(row?.unit||fieldUnit)!==check.unit));
  const validNumbers=actualNumber!=null&&targetNumber!=null;
  const evidence=check.source;
  const explicitSource=!evidence||evidence.type!=='technical'||['publisher','date','name','page','condition'].some(key=>!String(evidence[key]??'').trim());
  let status='기준과 일치';
  if(missing)status='실측·입력 필요';
  else if(unitMismatch)status='비교 단위 확인';
  else if(check.operator!=='text'&&!validNumbers)status='비교 값 확인';
  else if(explicitSource)status='근거 미확인';
  else{
   const tolerance=validNumbers?Math.max(1,Math.abs(actualNumber),Math.abs(targetNumber))*1e-10:0;
   const match=check.operator==='text'?raw.toLowerCase()===expected.toLowerCase():
    check.operator==='min'?actualNumber>=targetNumber-tolerance:
    check.operator==='max'?actualNumber<=targetNumber+tolerance:
    Math.abs(actualNumber-targetNumber)<=tolerance;
   if(!match)status='기준 차이 확인';
  }
  const target=check.kind==='field'?work.template.fields[check.target]:row?.name;
  return {...check,actual,actualUnit:row?.unit||fieldUnit||'',targetLabel:target||check.target, expectedUnit:check.unit||'',status,sourceText:sourceLabel(evidence)};
 });
}
function addWorkExamples(templates,paint){
 const pipeSource={id:'example-pipe-drawing',type:'technical',example:true,publisher:'시연용 시설관리팀',date:'예시 개정 1',name:'예시 배수관 교체 평면·단면도',page:'예시 D-01',condition:'교체 연장 30 m, 관경 200 mm, 통수 계획 수립, 포장 복구 36 ㎡'};
 const landscapeSource={id:'example-landscape-spec',type:'technical',example:true,publisher:'시연용 시설관리팀',date:'예시 개정 1',name:'예시 청사 녹지 과업지시서',page:'예시 2쪽',condition:'예초·제초 1,200㎡ × 4회, 수목 24주 × 2회'};
 const check=(name,kind,target,expected,unit,source,method='',operator='eq')=>({name,kind,target,expected,unit,source:clone(source),method,operator});
 const pipe={...newProject('청사 주차장 우수관 30m 교체'),id:'example-pipe',example:true,region:'서울특별시',use:'청사 부설 주차장',purpose:'손상된 우수관 구간 교체',budget:15000000,vat:10};
 const pw=newWork('pipe',templates);
 Object.assign(pw,{
  reason:'예시 도면의 30m 교체 구간을 개착으로 검토하고 통수 계획과 복구 범위를 확인',
  values:{zone:'주차장 우수관',condition:'예시 · 관 내부 점검에서 손상 구간 확인',length:30,width:0.8,height:1.2,restoration:1.2,fittings:4,waste:5,wasteSource:'예시 · 담당자 검토 입력',pack:6,service:'우수',diameter:200,utility:'미확인',diversion:'검토 중'},
  rates:Object.fromEntries(Object.entries({material:55000,labor:70000,fittings:35000,excavation:45000,removal:25000,backfill:40000,restore:48000,inspection:22000}).map(([id,price])=>[id,{price,example:true}])),
  edits:{material:{spec:'우수관 DN200'},backfill:{order:21}},
  checks:[
   check('교체 연장','pure','material','30','m',pipeSource,'0'),
   check('설계 관경','field','diameter','200','mm',pipeSource),
   check('포장 복구 범위','pure','restore','36','㎡',pipeSource,'0'),
   check('임시 배수 계획','field','diversion','수립','',pipeSource,'0','text')
  ]
 });
 pipe.works.push(pw);
 pipe.quotes.push({kind:'pipe',zone:'주차장 우수관',name:'포장 복구',spec:'복구 폭 기준',unit:'㎡',quantity:30,price:49000,vat:'별도',includes:'',example:true});
 const landscape={...newProject('청사 녹지 예초·수목 전정'),id:'example-landscape',example:true,use:'청사 외부 녹지',purpose:'녹지 및 수목 유지관리',vat:10};
 const lw=newWork('landscape',templates);
 Object.assign(lw,{
  method:2,reason:'예시 연간 과업에서 예초와 전정을 별도 물량으로 산출',
  values:{zone:'청사 녹지',service:'예초·제초 및 전정',areaMeasured:1200,trees:24,mowingFrequency:4,pruningFrequency:2,frequency:4,season:'예시 · 봄~가을',disposal:'과업 범위 확인 중'},
  rates:{mowing:{price:480,example:true},pruning:{price:42000,example:true},debris:{price:180000,example:true}},
  checks:[check('예초 과업량','pure','mowing','4800','㎡·회',landscapeSource),check('전정 과업량','pure','pruning','48','주·회',landscapeSource)]
 });
 landscape.works.push(lw);
 const multiple={...newProject('청사 출입구 조명·출입문 교체'),id:'example-mixed',example:true,use:'청사 출입구',purpose:'노후 조명과 출입문 교체'};
 const lights=workFromCatalog('lighting',templates);
 lights.values.zone='1층 출입구';
 lights.template.rows[0].measurement.values=[8];
 lights.template.rows[1].measurement.values=[24];
 const door=workFromCatalog('opening',templates);
 door.values.zone='1층 출입구';
 door.template.rows[0].measurement.values=[2];
 door.template.rows[0].unit='개소';
 multiple.works.push(lights,door);
 const pricing={...newProject('청사 보행로 부분 포장 · 자동 산출'),id:'example-auto-cost',example:true,region:'서울특별시',use:'청사 외부',purpose:'보행로 부분 포장',date:'2026-12-07',vat:10};
 const pavement=workFromCatalog('paving',templates);
 pavement.values={...pavement.values,zone:'보행로',condition:'예시 · 평탄한 바탕'};
 const material=makeMeasuredRow('포장 재료','volume');
 Object.assign(material,{spec:'시연용 포장재 A',category:'재료비'});
 material.measurement.values=[6,2,0.08];
 const paving=makeMeasuredRow('포장 시공','area');
 paving.spec='시연용 보행로 부분 포장';
 paving.measurement.values=[6,2];
 pavement.template.rows=[material,paving];
 Object.assign(pavement.template.methods[0],{name:'부분 포장',scope:'보행로 부분 포장 12㎡'});
 pricing.works.push(pavement);
 const pricingSources=[
  {id:'auto-example-price',type:'material',example:true,publisher:'예시 가격자료',date:'2026-11',name:material.name,spec:material.spec,unit:material.unit,price:140000,page:'예시 1쪽',vat:'별도',shipping:'별도'},
  {id:'auto-example-input',type:'productivity',example:true,date:'2026',chapter:'예시 A-1',name:paving.name,unit:'인·일',input:0.06,condition:'시연용 조건',trade:pavement.values.service,method:'부분 포장',workSpec:paving.spec,workUnit:paving.unit,resource:'예시 포장공',costCategory:'노무비',siteCondition:pavement.values.condition},
  {id:'auto-example-wage',type:'labor',example:true,publisher:'예시 노임단가',date:'2026-09',name:'예시 포장공',unit:'인·일',price:210000},
  {id:'auto-example-case',type:'case',example:true,number:'예시-C1',region:'서울특별시',date:'2026-08',name:'예시 보행로 부분 포장 사례',trade:pavement.values.service,scope:pavement.template.methods[0].scope,quantity:'12㎡',condition:pavement.values.condition,priceType:'계약금액',price:330000,vat:'포함',quantityItem:paving.name,quantityUnit:paving.unit,quantityValue:12}
 ];
 return {typeVersion:3,projects:[paint,pipe,landscape,multiple,pricing],sources:[pipeSource,landscapeSource,...pricingSources]};
}
