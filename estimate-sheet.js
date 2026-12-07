// Planning inputs for an initial calculation. These are illustrative assumptions,
// including when an item resembles a supported template.
const planningRates={
 재료비:{m:20000,'㎡':20000,'㎥':140000,L:10000,kg:12000,개:40000,개소:100000,식:150000},
 노무비:{m:35000,'㎡':15000,'㎥':65000,'㎡·회':6000,'주·회':40000,개:35000,개소:45000,시간:35000,회:150000,식:180000},
 경비:{m:15000,'㎡':9000,'㎥':45000,kg:400,회:130000,식:180000},
};
const fallbackRate={재료비:150000,노무비:180000,경비:130000};
const estimateStep=9;
const estimateHead=['공종·작업 구역','공사 항목','규격·범위','단위','수량','단가 (원)','공급 금액 (원)','산출 근거·가정'];
function estimateSheet(project,sources,automation=evidenceEstimate(project,sources)){
 const computed=automation.estimate;
 const rows=project.works.flatMap(work=>{
  const workRows=computed.rows.filter(row=>row.work===work.id);
  return workRows.length?workRows:[{
   id:'unscoped',work:work.id,trade:work.values.service||trades[work.kind],zone:work.values.zone||'미입력',
   name:'범위 미정 작업',spec:'작업 범위 확정 필요',unit:'식',order:null,pure:null,price:null,category:'노무비'
  }];
 }).map(row=>{
  const stored=project.estimateOverrides?.[row.work]?.[row.id];
  const override=stored?.unit===row.unit?stored:{};
  const enteredQuantity=num(override.quantity);
  const enteredRate=num(override.rate);
  const quantity=row.order??enteredQuantity??row.pure??1;
  const rate=row.price??enteredRate??planningRates[row.category]?.[row.unit]??fallbackRate[row.category]??150000;
  const quantityProvisional=row.order==null;
  const rateProvisional=row.price==null;
  const exampleRate=Boolean(row.rate?.example);
  const quantityBasis=!quantityProvisional?'산출 수량 '+row.formula:enteredQuantity!=null?'검토자 가정 수량':row.pure!=null?
   '순수량을 잠정 적용 · 발주량 확인 필요':'미입력 · 1 '+row.unit+' 임시 적용';
  const rateBasis=!rateProvisional?row.source:enteredRate!=null?'검토자 가정 단가':'시연용 기본 가정 단가 · 시장 단가 확인 필요';
  return {...row,quantity,rateValue:rate,amount:Math.round(quantity*rate),quantityProvisional,rateProvisional,exampleRate,quantityBasis,rateBasis};
 });
 const grouped=Object.fromEntries(Object.keys(planningRates).map(category=>[category,0]));
 for(const row of rows)grouped[row.category]=(grouped[row.category]??0)+row.amount;
 const base=Object.values(grouped).reduce((sum,value)=>sum+value,0);
 const extras=computed.extras.map(extra=>({...extra,amount:extra.amount==null?null:Math.round(base*num(extra.rate)/100)}));
 const supply=base+extras.reduce((sum,extra)=>sum+(extra.amount??0),0);
 const vatProvisional=num(project.vat)==null;
 const vatRate=num(project.vat)??num(project.estimateVat)??10;
 const vat=rows.length?Math.round(supply*vatRate/100):0;
 const total=rows.length?supply+vat:null;
 const provisionalRows=rows.filter(row=>row.quantityProvisional||row.rateProvisional).length;
 const unverifiedRates=rows.filter(row=>!row.rateProvisional&&row.rateBasis.includes('근거 미확인')).length;
 return {rows,grouped,extras,supply,vatRate,vatProvisional,vat,total,provisionalRows,
  unpricedExtras:extras.filter(extra=>extra.amount==null).length,unverifiedRates,example:project.example||rows.some(row=>row.exampleRate)};
}
function estimateLabel(estimate){
 const notes=[];
 if(estimate.provisionalRows)notes.push('가정 적용 '+estimate.provisionalRows+'개 항목');
 if(estimate.vatProvisional)notes.push('부가세 '+fmt(estimate.vatRate)+'% 가정');
 if(estimate.unverifiedRates)notes.push('단가 근거 미확인 '+estimate.unverifiedRates+'건');
 if(estimate.unpricedExtras)notes.push('기준 미입력 기타 비용 '+estimate.unpricedExtras+'건 제외');
 if(estimate.example)notes.push('예시');
 return notes.join(' · ');
}
const estimateCells=row=>[row.trade+' · '+row.zone,row.name,row.spec,row.unit,row.quantity,row.rateValue,row.amount,row.quantityBasis+' / '+row.rateBasis];
function estimateTotals(estimate){
 return [
  ...Object.entries(estimate.grouped),
  ...estimate.extras.map(extra=>[extra.name||'기타 적용 비용',extra.amount]),
  ['공급가액',estimate.supply],
  ['부가세 '+fmt(estimate.vatRate)+'%'+(estimate.vatProvisional?' (가정)':''),estimate.vat],
  ['예상 공사비 합계',estimate.total]
 ];
}
function estimateWorkbookRows(project,estimate){
 return [
  ['예상 견적서','내부 사전 검토용'],['공사명',project.name],['산출 기준일',project.date],
  ['지역',project.region],['산출 조건',estimateLabel(estimate)],
  [],estimateHead,...estimate.rows.map(estimateCells),[],...estimateTotals(estimate)
 ];
}
