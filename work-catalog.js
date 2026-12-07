const quantityRules={
 count:{label:'개수',unit:'개',fields:['개수']},
 length:{label:'길이',unit:'m',fields:['길이 (m)']},
 area:{label:'면적',unit:'㎡',fields:['가로 (m)','세로 (m)']},
 volume:{label:'부피',unit:'㎥',fields:['가로 (m)','세로 (m)','깊이·두께 (m)']},
 time:{label:'시간',unit:'시간',fields:['시간']},
 visits:{label:'횟수',unit:'회',fields:['횟수']},
 mass:{label:'중량',unit:'kg',fields:['중량 (kg)']},
 direct:{label:'실측 수량 직접 입력',unit:'개',fields:['실측 수량']}
};
const workCatalog={
 paving:{group:'토목·외부 시설',name:'포장·보도 보수',rows:[['포장 복구','area'],['기존 포장 철거','area']],hint:'복구 면적, 기존 포장 구성과 통행 동선을 확인하세요.'},
 concrete:{group:'토목·외부 시설',name:'콘크리트 타설·보수',rows:[['콘크리트 시공','volume']],hint:'보수 범위, 단면과 바탕 상태를 실측하세요.'},
 fence:{group:'토목·외부 시설',name:'울타리·안전난간',rows:[['울타리·난간 설치','length'],['기초·지주','count']],hint:'설치 연장, 끝단 체결부 및 기존 지주 상태를 확인하세요.'},
 demolition:{group:'토목·외부 시설',name:'철거·폐기물 처리',rows:[['철거','area'],['폐기물 처리','mass']],hint:'철거 대상, 작업 구역 분리, 폐기물 종류·반출 범위를 확인하세요.'},
 opening:{group:'건축·실내 시설',name:'창호·출입문 교체',rows:[['창호·출입문 교체','count']],hint:'개소별 실측 규격, 문틀 포함 여부와 기존 부속을 확인하세요.'},
 ceiling:{group:'건축·실내 시설',name:'천장·칸막이 보수',rows:[['마감 또는 칸막이 시공','area']],hint:'천장 내부 설비, 문·개구부 공제와 폐기물 반출 범위를 확인하세요.'},
 sign:{group:'건축·실내 시설',name:'표지판·안내 시설',rows:[['표지판 설치','count']],hint:'설치 위치, 표기 내용과 고정 방식의 적용 조건을 확인하세요.'},
 lighting:{group:'전기·통신·기계 설비',name:'조명·전기 개보수',rows:[['기구 교체','count'],['배선 교체','length']],hint:'기구 사양, 기존 회로 및 정전 가능 시간을 확인하세요.'},
 network:{group:'전기·통신·기계 설비',name:'통신 배선·단말 설치',rows:[['통신 배선','length'],['단말 설치','count']],hint:'배선 경로, 단말 위치와 검수 항목을 확인하세요.'},
 plumbing:{group:'전기·통신·기계 설비',name:'급수·위생 설비 보수',rows:[['배관 교체','length'],['위생기구·밸브 교체','count']],hint:'연결 규격, 단수 가능 시간과 시공 후 검사 범위를 확인하세요.'},
 hvac:{group:'전기·통신·기계 설비',name:'냉난방·환기 설비',rows:[['설비 교체·정비','count']],hint:'장비 사양, 전원·배관 연결, 반입 경로와 검수 범위를 확인하세요.'},
 maintenance:{group:'유지관리 용역',name:'점검·청소·정기 유지관리',rows:[['현장 작업','visits'],['별도 투입 시간','time']],hint:'작업 주기와 1회 작업 범위를 정하고 중복 계상을 확인하세요.'}
};
function makeMeasuredRow(name,rule='count'){
 return {...row(uid(),name,'',quantityRules[rule].unit,'measured','노무비'),measurement:{rule,values:[]}};
}
function measuredQuantity(measurement){
 const rule=quantityRules[measurement?.rule];
 if(!rule)return [null,null,'산출 방식 선택'];
 const values=rule.fields.map((_,i)=>num(measurement.values?.[i]));
 const result=values.includes(null)?null:values.reduce((a,b)=>a*b,1);
 return [result,result,values.map(fmt).join(' × ')+' · '+rule.label];
}
function workFromCatalog(key,templateStore,reusableWorks=[]){
 if(Object.hasOwn(trades,key)){
  const work=newWork(key,templateStore);
  if(key==='custom')work.template.rows=[makeMeasuredRow('주 작업')];
  return work;
 }
 const saved=reusableWorks.find(item=>item.id===key);
 const preset=Object.hasOwn(workCatalog,key)?workCatalog[key]:null;
 if(!saved&&!preset)return null;
 const work=newWork('custom',templateStore);
 if(saved)work.template=clone(saved.template);
 else{
  work.template.rows=preset.rows.map(([name,rule])=>makeMeasuredRow(name,rule));
  Object.assign(work.template.methods[0],{
   name:'작업 범위 검토',condition:preset.hint,scope:preset.name,check:preset.hint
  });
 }
 work.values.service=saved?.name||preset.name;
 return work;
}
function reusableTemplate(work){
 const template=clone(work.template);
 template.rows=template.rows.map(item=>{
  const edit=work.edits[item.id]||{};
  const fields=Object.fromEntries(['name','spec','unit','includes'].filter(key=>Object.hasOwn(edit,key)).map(key=>[key,edit[key]]));
  if(item.measurement)item.measurement.values=[];
  return {...item,...fields};
 });
 return {id:'saved-'+uid(),name:work.values.service.trim(),template};
}
