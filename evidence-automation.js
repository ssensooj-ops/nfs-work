const evidenceText=value=>String(value??'').normalize('NFKC').trim().replace(/\s+/g,'').toLowerCase();
const sameEvidence=(a,b)=>evidenceText(a)===evidenceText(b);
const evidenceRequired={
 material:['publisher','date','name','spec','unit','price','page','vat','shipping'],
 productivity:['date','chapter','name','unit','input','condition'],
 labor:['publisher','date','name','unit','price'],
 case:['number','region','date','name','trade','scope','quantity','condition','priceType','price','vat','url'],
 technical:['publisher','date','name','page','condition']
};
const evidenceComplete=s=>(evidenceRequired[s?.type]||[]).every(key=>evidenceText(s[key])!=='');
const estimateTarget=(w,row)=>[row.kind,row.trade,row.name,row.spec,row.unit,row.category,row.includes,w.template.methods[w.method].name,w.template.methods[w.method].scope,w.values.condition,w.values.operation,w.values.night,w.values.access,w.values.route].map(evidenceText).join('|');
function evidencePeriod(value,precision='month'){
 const match=String(value??'').trim().match(/^(\d{4})(?:\s*[-./]\s*(\d{1,2})(?:\s*[-./]\s*(\d{1,2}))?)?$/);
 if(!match)return null;
 const year=Number(match[1]), month=Number(match[2]||1), day=Number(match[3]||1);
 if(year<1900||month<1||month>12||day<1||day>31||precision==='month'&&!match[2])return null;
 const date=new Date(Date.UTC(year,month-1,day));
 return date.getUTCDate()===day?{year,month,day,order:year*10000+month*100+day}:null;
}
function latestEvidence(items,projectDate,precision='month'){
 const date=evidencePeriod(projectDate);
 const ranked=date?items.map(item=>({item,period:evidencePeriod(item.date,precision)})).filter(({period})=>period&&period.order<=date.order).sort((a,b)=>b.period.order-a.period.order):[];
 const top=ranked[0]?.period.order;
 const tied=ranked.filter(item=>item.period.order===top);
 return tied.length===1?{item:tied[0].item}:{tied:tied.length};
}
const regionMatches=(source,project)=>!source.priceRegion||sameEvidence(source.priceRegion,'전국')||sameEvidence(source.priceRegion,project.region);
function automaticRates(project,sources){
 const scope= sources.filter(source=>Boolean(source.example)===Boolean(project.example)&&evidenceComplete(source)&&regionMatches(source,project));
 return project.works.flatMap(work=>{
  const rows=quantities(work,project), method=work.template.methods[work.method];
  return rows.map(row=>{
   const result={row,work,status:'근거 미확인',note:''};
   if(row.price!=null)return {...result,status:'적용 단가 유지',note:row.source};
   if(!row.name||!row.spec||!row.unit)return {...result,status:'항목·규격·단위 입력 필요'};
   if(!evidencePeriod(project.date))return {...result,status:'검토일 입력 필요'};
   const target=estimateTarget(work,row);
   const snapshot=(price,source,note)=>({...result,status:'자동 연결 가능',note,rate:{price,source:clone(source),example:Boolean(source.example),automatic:true,target,date:project.date,region:project.region}});
   if(row.category==='재료비'){
    const {item,tied}=latestEvidence(scope.filter(s=>s.type==='material'&&sameEvidence(s.targetName||s.name,row.name)&&sameEvidence(s.spec,row.spec)&&sameEvidence(s.unit,row.unit)&&num(s.price)>0),project.date);
    if(!item)return {...result,status:tied?'동일 시점 후보 여러 건':'자재 단가 근거 미확인'};
    const includesShipment=String(row.includes||'').includes('운반');
    const separateShipment=rows.some(other=>other.id!==row.id&&(other.id==='transport'||other.name.includes('운반')));
    if(!sameEvidence(item.vat,'별도')||!['포함','별도'].includes(String(item.shipping).trim()))return {...result,status:'부가세·운반 조건 확인'};
    if((item.shipping==='포함'&&(separateShipment||!includesShipment))||(item.shipping==='별도'&&includesShipment))return {...result,status:'운반 포함 범위 확인'};
    return snapshot(num(item.price),item,'동일 자재명·규격·단위 · '+item.date+' 단가 적용');
   }
   const {item:input,tied}=latestEvidence(scope.filter(s=>s.type==='productivity'&&sameEvidence(s.targetName||s.name,row.name)&&sameEvidence(s.workSpec,row.spec)&&sameEvidence(s.workUnit,row.unit)&&
    (sameEvidence(s.trade,row.kind)||sameEvidence(s.trade,row.trade))&&sameEvidence(s.method,method.name)&&
    (sameEvidence(s.siteCondition,'공통')||sameEvidence(s.siteCondition,work.values.condition))&&evidenceText(s.siteCondition)&&
    sameEvidence(s.includesWork,row.includes)&&sameEvidence(s.costCategory,row.category)&&evidenceText(s.resource)&&num(s.input)>0),project.date,'year');
   if(!input)return {...result,status:tied?'동일 품셈 후보 여러 건':'품셈 투입 근거 미확인'};
   const {item:rate,tied:rateTied}=latestEvidence(scope.filter(s=>s.type==='labor'&&sameEvidence(s.name,input.resource)&&sameEvidence(s.resourceSpec,input.resourceSpec)&&sameEvidence(s.unit,input.unit)&&num(s.price)>0),project.date);
   if(!rate)return {...result,status:rateTied?'동일 시점 노임·장비 후보 여러 건':'노임·장비 단가 근거 미확인'};
   const note=fmt(num(input.input))+' '+input.unit+'/'+row.unit+' × '+money(num(rate.price))+'/'+rate.unit;
   return snapshot(num(input.input)*num(rate.price),{...rate,productivity:input,autoFormula:note},note);
  });
 });
}
function rankReferenceCases(project,sources){
 const date=evidencePeriod(project.date);
 if(!date)return [];
 return sources.filter(s=>s.type==='case'&&Boolean(s.example)===Boolean(project.example)).flatMap(source=>{
  const work=project.works.find(work=>sameEvidence(source.trade,work.kind)||sameEvidence(source.trade,work.values.service||trades[work.kind]));
  const time=evidencePeriod(source.date,'year');
  if(!work||!time||time.order>date.order)return [];
  const age=(date.year-time.year)*12+date.month-time.month;
  const scope=sameEvidence(source.scope,work.template.methods[work.method].scope)&&evidenceText(source.scope)!=='';
  const region=sameEvidence(source.region,project.region)&&evidenceText(source.region)!=='';
  const condition=sameEvidence(source.condition,work.values.condition)&&evidenceText(source.condition)!=='';
  const size=quantities(work).find(row=>sameEvidence(row.name,source.quantityItem)&&sameEvidence(row.unit,source.quantityUnit));
  const currentQty=num(size?.pure);
  const referenceQty=num(source.quantityValue);
  const quantityRatio=currentQty>0&&referenceQty>0?Math.min(currentQty,referenceQty)/Math.max(currentQty,referenceQty):null;
  const score=4+Number(scope)*2+Number(region)+Number(condition)+(quantityRatio??0)+1/(1+age);
  return [{...source,score,aligned:scope&&quantityRatio===1&&project.works.length===1,assessment:'공종 일치 · 지역 '+(region?'일치':'확인')+' · 검토일 기준 '+age+'개월 전 · 범위 '+(scope?'일치':'확인')+' · 현장 조건 '+(condition?'일치':'확인')+
   ' · 수량 '+(quantityRatio==null?'비교 기준 부족':fmt(currentQty)+' / '+fmt(referenceQty)+' '+source.quantityUnit)}];
 }).sort((a,b)=>b.score-a.score);
}
function evidenceEstimate(project,sources){
 const proposals=automaticRates(project,sources);
 const rates=new Map(project.works.map(work=>[work.id,{...work.rates}]));
 for(const proposal of proposals)if(proposal.rate)rates.get(proposal.work.id)[proposal.row.id]=proposal.rate;
 const estimate=cost({...project,works:project.works.map(work=>({...work,rates:rates.get(work.id)}))});
 return {proposals,estimate,cases:rankReferenceCases(project,sources)};
}
