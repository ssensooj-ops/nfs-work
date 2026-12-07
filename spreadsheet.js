const xmlEscape = value=>String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const bytes = new TextEncoder();
const utf8 = new TextDecoder();
function parseCSV(text){
 const rows=[];let row=[], field='', quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){
   if(quoted&&text[i+1]==='"'){field+='"';i++;}
   else if(quoted||!field)quoted=!quoted;
   else field+=c;
  }else if(!quoted&&(c===','||c==='\n'||c==='\r')){
   row.push(field);field='';
   if(c!==','){rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++;}
  }else field+=c;
 }
 if(quoted)throw Error('CSV의 따옴표를 확인해 주세요.');
 if(field||row.length)rows.push([...row,field]);
 return rows;
}
async function readSpreadsheet(file){
 if(/\.csv$/i.test(file.name)){
  const data=await file.arrayBuffer();
  const text=utf8.decode(data);
  return parseCSV(text.includes('\ufffd')?new TextDecoder('euc-kr').decode(data):text);
 }
 if(!/\.xlsx$/i.test(file.name))throw Error('CSV 또는 .xlsx 파일을 선택해 주세요.');
 const buffer=await file.arrayBuffer(), view=new DataView(buffer);
 const entries=new Map();
 let end=buffer.byteLength-22;
 while(end>=Math.max(0,buffer.byteLength-65557)&&view.getUint32(end,true)!==0x06054b50)end--;
 if(end<Math.max(0,buffer.byteLength-65557))throw Error('엑셀 파일 구조를 확인해 주세요.');
 let offset=view.getUint32(end+16,true);
 const count=view.getUint16(end+10,true);
 for(let i=0;i<count;i++){
  if(view.getUint32(offset,true)!==0x02014b50)throw Error('엑셀 ZIP 구조를 확인해 주세요.');
  const length=view.getUint16(offset+28,true);
  const name=utf8.decode(new Uint8Array(buffer,offset+46,length));
  entries.set(name,{mode:view.getUint16(offset+10,true),size:view.getUint32(offset+20,true),expanded:view.getUint32(offset+24,true),start:view.getUint32(offset+42,true)});
  offset+=46+length+view.getUint16(offset+30,true)+view.getUint16(offset+32,true);
 }
 async function read(name){
  const entry=entries.get(name);
  if(!entry)return null;
  if(entry.expanded>15_000_000)throw Error('엑셀 시트가 너무 큽니다.');
  const pos=entry.start+30+view.getUint16(entry.start+26,true)+view.getUint16(entry.start+28,true);
  const data=new Uint8Array(buffer,pos,entry.size);
  if(entry.mode===0)return utf8.decode(data);
  if(entry.mode!==8)throw Error('지원되지 않는 엑셀 압축 형식입니다.');
  const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
 }
 const parse=text=>new DOMParser().parseFromString(text,'application/xml');
 const tags=(doc,name)=>[...doc.getElementsByTagNameNS('*',name)];
 const book=parse(await read('xl/workbook.xml'));
 const first=tags(book,'sheet')[0];
 const rels=parse(await read('xl/_rels/workbook.xml.rels'));
 const rid=first?.getAttribute('r:id')||first?.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
 const target=tags(rels,'Relationship').find(x=>x.getAttribute('Id')===rid)?.getAttribute('Target');
 if(!target)throw Error('첫 번째 시트를 찾을 수 없습니다.');
 const resolved=new URL(target,'https://xlsx.invalid/xl/workbook.xml').pathname.slice(1);
 const worksheet=parse(await read(resolved));
 const strings=tags(parse(await read('xl/sharedStrings.xml')||'<root/>'),'si').map(si=>tags(si,'t').map(t=>t.textContent).join(''));
 return tags(worksheet,'row').map(r=>{
  const cells=[];
  tags(r,'c').forEach(cell=>{
   const col=(cell.getAttribute('r')||'').match(/^[A-Z]+/)?.[0]||'A';
   const index=[...col].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
   const type=cell.getAttribute('t'), val=tags(cell,'v')[0]?.textContent??'';
   cells[index]=type==='s'?strings[Number(val)]??'':type==='inlineStr'?tags(cell,'t').map(t=>t.textContent).join(''):val;
  });
  return cells;
 });
}
function zipStore(files){
 const chunks=[], directory=[];
 let position=0;
 const record=(size,signature)=>{const buffer=new Uint8Array(size);const view=new DataView(buffer.buffer);view.setUint32(0,signature,true);return [buffer,view];};
 for(const [name,value] of Object.entries(files)){
  const label=bytes.encode(name), data=bytes.encode(value);
  let crc=-1;
  for(const byte of data){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^(crc&1?0xedb88320:0);}
  crc^=-1;
  const [local,l]=record(30,0x04034b50),[central,c]=record(46,0x02014b50);
  l.setUint16(4,20,true);c.setUint16(4,20,true);c.setUint16(6,20,true);
  l.setUint32(14,crc,true);c.setUint32(16,crc,true);
  l.setUint32(18,data.length,true);l.setUint32(22,data.length,true);
  c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);
  l.setUint16(26,label.length,true);c.setUint16(28,label.length,true);
  c.setUint32(42,position,true);
  chunks.push(local,label,data);directory.push(central,label);
  position+=local.length+label.length+data.length;
 }
 const [end,e]=record(22,0x06054b50);
 e.setUint16(8,directory.length/2,true);e.setUint16(10,directory.length/2,true);
 e.setUint32(12,directory.reduce((sum,part)=>sum+part.length,0),true);e.setUint32(16,position,true);
 return new Blob([...chunks,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
function workbook(sheets){
 const main='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
 const packageRel='http://schemas.openxmlformats.org/package/2006/relationships';
 const content='application/vnd.openxmlformats-officedocument.spreadsheetml';
 const entries=Object.entries(sheets);
 const files={
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="'+content+'.sheet.main+xml"/>'+entries.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="'+content+'.worksheet+xml"/>').join('')+'</Types>',
 '_rels/.rels':'<Relationships xmlns="'+packageRel+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+main+'" xmlns:r="'+rel+'"><sheets>'+entries.map(([name],i)=>'<sheet name="'+xmlEscape(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+packageRel+'">'+entries.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>'
 };
 const column=i=>i<26?String.fromCharCode(65+i):column(Math.floor(i/26)-1)+column(i%26);
 entries.forEach(([,rows],i)=>{
  files['xl/worksheets/sheet'+(i+1)+'.xml']='<worksheet xmlns="'+main+'"><sheetData>'+rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((value,c)=>{
   const ref=column(c)+(r+1);
   return typeof value==='number'&&Number.isFinite(value)?'<c r="'+ref+'"><v>'+value+'</v></c>':'<c r="'+ref+'" t="inlineStr"><is><t xml:space="preserve">'+xmlEscape(value)+'</t></is></c>';
  }).join('')+'</row>').join('')+'</sheetData></worksheet>';
 });
 return zipStore(files);
}
