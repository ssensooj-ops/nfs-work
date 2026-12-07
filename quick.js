const quickStep=8;
const quickFields={
 paint:['length','height','count','openings','coats','coverage','pack','waste'],
 floor:['length','width','count','pack','waste'],
 waterproof:['length','width','count','coats','coverage','pack','waste'],
 pipe:['length','width','height','restoration','diameter','pack','waste','fittings','diversion'],
 landscape:['areaMeasured','mowingFrequency','trees','pruningFrequency','frequency'],
 custom:['service','areaMeasured','length','width','height','count']
};
const secondaryFields=new Set(['coats','coverage','pack','waste','fittings','diversion','diameter','frequency']);
const quickRowIds={
 paint:['material','labor'],floor:['material','labor'],waterproof:['material','labor'],
 pipe:['material','excavation','restore'],landscape:['mowing','pruning'],custom:['custom']
};
const quickHints={
 paint:['개구부 면적과 기존 도막의 들뜸을 확인하세요.','도료 제품을 정한 뒤 1회 도포율과 포장 단위를 확인하세요.'],
 floor:['교체 범위와 바탕 바닥의 습기·들뜸을 확인하세요.','기존 바닥재 철거와 폐기물 비용이 견적에 포함되는지 확인하세요.'],
 waterproof:['방수 면적과 배수 상태를 실측하고 누수 원인을 현장에서 확인하세요.','방수층의 접합부·단부와 제품별 시공 조건을 확인하세요.'],
 pipe:['매설물과 교체 구간의 관경·구배를 확인하세요.','굴착 작업 조건, 임시 배수와 포장 복구 범위를 확인하세요.'],
 landscape:['예초 구역과 전정 대상 수목을 각각 확인하세요.','작업별 횟수와 잔재 반출 범위를 과업에 명시하세요.'],
 custom:['작업 범위와 수량 단위를 시방서나 현장 기록과 대조하세요.','별도 철거·운반·복구가 필요한지 확인하세요.']
};
function quickValueFields(work){
 const method=work.template.methods[work.method];
 const keys=[...quickFields[work.kind]];
 if(method.partial){
  if(work.kind==='pipe')keys[keys.indexOf('length')]='partial';
  else if(['paint','floor','waterproof'].includes(work.kind)){
   keys.splice(0,3,'partial');
   if(work.kind==='paint')keys.splice(keys.indexOf('openings'),1);
  }
 }
 if(work.kind==='pipe'&&!method.excavation)
  return keys.filter(k=>!['width','height','restoration'].includes(k));
 if(work.kind==='landscape')
  return keys.filter(k=>(method.mowing||!['areaMeasured','mowingFrequency'].includes(k))&&(method.pruning||!['trees','pruningFrequency'].includes(k)));
 return keys;
}
function workPicker(label,path){
 const groups=[
  ['공종 직접 구성',[['custom','직접 구성 · 작업명과 산식 지정']]],
  ['기본 제공 공종',Object.entries(trades).filter(([id])=>id!=='custom')],
  ...[...new Set(Object.values(workCatalog).map(item=>item.group))].map(group=>[
   group,Object.entries(workCatalog).filter(([,item])=>item.group===group).map(([id,item])=>[id,item.name])
  ]),
  ['이 브라우저에 저장한 유형',(db.workPresets||[]).map(item=>[item.id,item.name])]
 ];
 return '<label class="field">'+x(label)+'<select data-path="'+path+'"><option value="">선택</option>'+
  groups.filter(([,items])=>items.length).map(([group,items])=>'<optgroup label="'+x(group)+'">'+items.map(([id,name])=>'<option value="'+x(id)+'">'+x(name)+'</option>').join('')+'</optgroup>').join('')+
  '</select></label>';
}
function customQuantityFields(work){
 const rows=work.template.rows.filter(row=>row.formula==='measured'&&row.measurement);
 const choices=Object.fromEntries(Object.entries(quantityRules).map(([key,rule])=>[key,rule.label]));
 const blocks=rows.map((row,i)=>{
  const index=work.template.rows.indexOf(row);
  const path='w.template.rows.'+index+'.';
  const rule=quantityRules[row.measurement.rule];
  return '<fieldset class="quick-line"><legend>'+x(row.name||'산출 항목 '+(i+1))+'</legend><div class="quick-fields">'+
   field('작업 항목명',path+'name',row.name)+select('물량 산식','quick.rule.'+index,row.measurement.rule,choices)+
   rule.fields.map((label,j)=>field(label,path+'measurement.values.'+j,row.measurement.values[j],'number')).join('')+
   (['direct','count'].includes(row.measurement.rule)?field('표시 단위',path+'unit',row.unit):'')+'</div>'+
   action('이 항목 삭제','quickRowDelete','',row.id)+'</fieldset>';
 }).join('');
 return '<div class="custom-quantities"><h3>수량 산출 항목</h3>'+blocks+'<div class="toolbar">'+
  action('산출 항목 추가','quickRowAdd')+action('작업 구성 저장','quickPresetSave')+'</div></div>';
}
function quickControls(work){
 const methodOptions=Object.fromEntries(work.template.methods.map((m,i)=>[i,m.name]));
 const hasMeasured=work.kind==='custom'&&work.template.rows.some(row=>row.formula==='measured');
 const keys=hasMeasured?['service']:quickValueFields(work);
 const fields=items=>items.map(k=>field(work.template.fields[k]||k,'w.values.'+k,work.values[k],numeric.has(k)?'number':'text')).join('');
 const dimensionHint=work.kind==='paint'&&!work.template.methods[work.method].partial
  ?'<p class="quick-help">칠하지 않는 개구부의 합계를 입력하세요. 개구부가 없으면 0을 입력하세요.</p>':'';
 const secondary=keys.filter(k=>secondaryFields.has(k));
 return '<div class="quick-fields">'+select('검토할 공법','quick.method',work.method,methodOptions)+
 field('작업 위치·구역','w.values.zone',work.values.zone)+'</div>'+
 '<div class="quick-fields">'+fields(keys.filter(k=>!secondaryFields.has(k)))+'</div>'+dimensionHint+
 (work.kind==='custom'?customQuantityFields(work):'')+
 (secondary.length?'<details class="quick-details" id="quick-options"><summary>자재·부속 등 추가 입력</summary><div class="quick-fields">'+fields(secondary)+'</div></details>':'')+
 '<details class="quick-details"><summary>현장 메모·사진</summary>'+
 area('현장에서 확인한 내용','w.observed',work.observed)+
 '<label class="field">사진 추가<input type="file" accept="image/*" multiple data-upload="photo"></label>'+
 '<div class="photos">'+work.photos.map((src,i)=>'<figure><img alt="현장 사진 '+(i+1)+'" src="'+x(src)+'">'+action('사진 '+(i+1)+' 삭제','deletePhoto','',i)+'</figure>').join('')+'</div></details>';
}
function quickSummary(){
 const project=p(),work=w();
 if(!work)return '<p class="quick-empty">작업 유형을 고르면 이곳에서 물량과 착공 전 확인 사항을 볼 수 있습니다.</p>';
 const method=work.template.methods[work.method];
 const rows=quantities(work);
 const primaryRows=rows.filter(r=>quickRowIds[work.kind].includes(r.id));
 const visible=work.kind==='custom'?rows:primaryRows.length?primaryRows:rows.slice(0,3);
 const metrics=visible.map(r=>{
  const hasOrder=r.order!=null, value=hasOrder?r.order:r.pure;
  return '<div class="quick-metric"><dt>'+x(r.name)+'</dt><dd>'+x(value==null?'입력 필요':fmt(value)+' '+r.unit)+'</dd>'+
   (!hasOrder&&r.pure!=null?'<small>순수량 · 발주 조건 입력 필요</small>':'')+'</div>';
 }).join('');
 const automation=evidenceEstimate(project,db.sources);
 const all=estimateSheet(project,db.sources,automation);
 const suggested=automation.proposals.filter(item=>item.rate).length;
 const baseArea=work.kind==='paint'?rows.find(r=>r.id==='prep')?.pure:null;
 const criteria=evaluateCriteria(work);
 const unresolved=criteria.filter(r=>r.status!=='기준과 일치');
 const missing=rows.some(r=>r.order==null);
 const list=[
  ...(work.kind==='custom'&&method.check&&method.check!==methods.custom[0].check?[method.check]:quickHints[work.kind]),
  ...unresolved.map(r=>r.name+' · '+r.status+(r.source?.example?' (예시)':'')),
  ...(missing?['일부 작업량에 필요한 실측 또는 발주 조건을 입력하세요.']:[])
 ];
 return '<p class="quick-print-context"><strong>'+x(project.name||'이름 미입력')+'</strong>'+example(project)+' · '+x(work.values.zone||workLabel(work))+' · '+x(project.date)+'</p>'+
 '<p class="quick-method"><strong>'+x(method.name)+'</strong> <span>'+x(method.scope)+'</span></p>'+
 (baseArea==null?'':'<p>도장 면적 <strong>'+fmt(baseArea)+' ㎡</strong></p>')+
 (metrics?'<dl class="quick-metrics">'+metrics+'</dl>':'<p>산출 항목을 상세 검토에서 추가할 수 있습니다.</p>')+
 '<div class="quick-cost"><span>프로젝트 예상 공사비 · 부가세 포함</span><strong>'+money(all.total)+'</strong>'+
 (estimateLabel(all)?'<small>'+x(estimateLabel(all))+'</small>':'')+
 (suggested?'<small>자동 연결 '+suggested+'건 · 저장 전 미리보기</small>':'')+
 (automation.cases.length?'<small>나라장터 비교 사례 '+automation.cases.length+'건'+(project.example?' · 예시':'')+'</small>':'')+'</div>'+
 '<h3>착공 전에 확인할 사항</h3><ul class="quick-checks">'+list.map(item=>'<li>'+x(item)+'</li>').join('')+'</ul>'+
 (work.observed?'<p class="quick-memo"><strong>현장 메모</strong> '+x(work.observed)+'</p>':'');
}
function quickView(){
 const project=p(),work=w();
 const saved=db.projects.filter(item=>!item.example||item.id===project.id);
 const examples=db.projects.filter(item=>item.example);
 const projectChoices=Object.fromEntries(saved.map(item=>[item.id,item.name||'이름 없는 검토']));
 const projectPicker=saved.length?select('저장된 검토 열기','quick.project',project.id,{'':'선택',...projectChoices}):'';
 const shop=examples.map(item=>action(item.name,'quickOpen','',item.id)).join('');
 const types=workPicker(work?'작업 유형 추가':'작업 유형','quick.kind');
 const activeWork=project.works.length>1?select('검토 중인 작업','quick.work',work.id,Object.fromEntries(project.works.map(item=>[item.id,(item.values.zone||workLabel(item))+' · '+workLabel(item)]))):'';
 return '<a class="skip-link" href="#quick-main">본문으로 건너뛰기</a>'+
 '<header class="review-hero"><div class="review-hero-inner"><h1 tabindex="-1">소규모 시설공사 검토 도우미</h1></div></header>'+
 '<main class="quick-main" id="quick-main" tabindex="-1"><nav class="review-paths" aria-label="검토 방식">'+
 '<section class="review-path review-path-quick" aria-labelledby="quick-path-title"><h2 id="quick-path-title">공사 전 간편 검토</h2>'+
 '<p>작업 유형과 치수를 입력해 예상 공사비와 착공 전 확인 사항을 빠르게 정리합니다.</p>'+
 '<a class="btn review-start" href="#quick-input-title">간편 검토 시작</a></section>'+
 '<section class="review-path review-path-detail" aria-labelledby="detail-path-title"><h2 id="detail-path-title">소규모 시설공사 상세 검토</h2>'+
 '<p>공법과 산출 근거를 검토하고, 업체 견적을 비교해 결재용 검토서를 작성합니다.</p>'+
 action('상세 검토 열기','step','',work?1:0)+'</section></nav>'+
 '<div class="quick-workspace-tools"><p id="status" class="quick-status" role="status">'+x(message)+'</p>'+action('새 검토','quickNew')+'</div>'+
 '<details class="quick-details quick-projects"><summary>저장된 검토와 예시 열기</summary>'+
 projectPicker+'<div class="toolbar" aria-label="예시 프로젝트">'+shop+'</div></details>'+
 '<div class="quick-layout"><section class="card quick-input" aria-labelledby="quick-input-title"><h2 id="quick-input-title" tabindex="-1">간편 검토 작업 입력'+example(project)+'</h2>'+
 field('공사명','p.name',project.name)+types+activeWork+(work?quickControls(work)+'<a class="quick-jump" href="#quick-result-title">검토 결과 보기</a>':'')+'</section>'+
 '<section class="card quick-result" aria-labelledby="quick-result-title"><h2 id="quick-result-title" tabindex="-1">사전 검토 결과</h2>'+
 '<div id="quick-summary">'+quickSummary()+'</div>'+
 (work?'<div class="toolbar quick-print">'+action('예상 견적서 보기','step','primary',estimateStep)+action('등록 근거 확인','automatic')+action('사전 검토 인쇄','quickPrint')+'</div>':'')+
 '<p id="quick-announcement" class="sr-only" role="status"></p></section></div></main>';
}
