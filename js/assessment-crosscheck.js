/* 한마음 주간보호센터 - 평가서류 교차 검증 v4 - 욕구사정·급여계획서 낙상교차검증
 * 브라우저 내부에서만 처리. 검증 사유는 각 평가표 바로 아래에 표시.
 * 빨강: 근거 있는 불일치 / 파랑: 확인 또는 수정 필요 / 초록: 실제 확인한 선택.
 */
(()=>{'use strict';
const TYPE=[['plan','장기요양급여 제공계획서'],['fall','낙상위험도 평가지'],['sore','욕창위험도 평가지'],['cog','인지선별검사'],['needs','욕구사정 평가지']];
const STEPS=['서류 업로드','낙상위험도','욕창위험도','인지기능(CIST) 자료 확인','욕구사정','급여제공계획서','종합 결과'];
const FALL=[
 {id:'age',name:'연령',values:[null,'80세 이상','70~79세','60~69세','해당없음']},
 {id:'mental',name:'정신상태',values:['혼란스러움/방향감각장애',null,'때때로 혼란스러움/방향감각장애',null,'해당없음']},
 {id:'toilet',name:'배변',values:['소변, 대변실금','조절능력 있지만 도움 필요',null,'유치도뇨관/인공항루','해당없음']},
 {id:'history',name:'낙상경험',values:['이미 세 번 이상 넘어짐',null,'이미 한 번 또는 두 번 넘어짐',null,'해당없음']},
 {id:'activity',name:'활동',values:['전적으로 도움을 받음','자리에서 일어나 앉기 도움',null,'자립/체위변경·화장실이용',null]},
 {id:'gait',name:'걸음걸이 및 균형',values:['불규칙/불안정, 서 있을 때와 걸을 때 균형을 거의 유지 못함','일어서기/걸을 때 기립성 빈혈·혈액순환 문제','보행장애/보조도구나 도움으로 걷기',null,'해당없음']},
 {id:'meds',name:'지난 7일간 약복용이나 계획된 약물',values:['3개 또는 그 이상의 약 복용','두 가지 약 복용','한 가지 약 복용',null,'해당없음']}
];
const SORE=[
 {id:'sensory',name:'감각인지 정도',values:[
 ['감각 완전 제한됨 (완전히 못 느낌)','의식수준이 떨어지거나 진정·안정제 복용 등으로 통증 자극에 반응이 없으며 신체 대부분에서 통증을 느끼지 못함.'],
 ['감각 매우 제한됨','통증 자극에만 반응하며 신체 일부에서만 통증을 느끼거나 표현함.'],
 ['감각 약간 제한됨','말로 지시하면 반응하지만 체위 변경의 불편감이나 통증을 충분히 표현하기 어려움.'],
 ['감각 손상 없음','말로 지시하면 반응을 보이며 통증이나 불편감을 느끼고 표현할 수 있음.']]},
 {id:'moisture',name:'습기여부',values:[
 ['항상 젖어 있음','피부가 땀, 소변으로 항상 축축함.'],['자주 젖어 있음','피부가 자주 축축하여 하루에도 여러 번 린넨을 교환해야 함.'],['가끔 젖어 있음','가끔 축축하며 하루 한 번 정도 린넨 교환이 필요함.'],['거의 젖어있지 않음','피부는 보통 건조하며 린넨은 평상시대로 교환함.']]},
 {id:'activity',name:'활동상태',values:[
 ['항상 침대에만 누워 있음','도움 없이는 몸을 움직일 수 없음.'],['의자에 앉아 있을 수 있음','걸을 수 없거나 걷는 능력이 제한되어 의자 또는 휠체어 이용 시 도움이 필요함.'],['가끔 걸을 수 있음','도움 없이 또는 도움을 받아 매우 짧은 거리를 걸을 수 있음.'],['자주 걸을 수 있음','적어도 하루에 두 번 방 밖을 걷고 방 안에서 자주 걸음.']]},
 {id:'mobility',name:'움직임',values:[
 ['완전히 못 움직임 (스스로 움직일 수 없음)','도움 없이는 신체나 사지 움직임 없음.'],['매우 제한됨','신체나 사지의 체위를 가끔 조금 바꾸지만 자주하거나 많이 바꾸지 못함.'],['약간 제한됨','조금이기는 하지만 혼자서 신체나 사지의 체위를 자주 변경함.'],['제한 없음','도움 없이도 체위를 자주 변경함.']]},
 {id:'nutrition',name:'영양상태',values:[
 ['매우 나쁨','제공된 음식의 1/3 이하를 섭취하거나 영양 공급이 부족함.'],['부족함','제공된 음식의 1/2 정도를 섭취함.'],['적당함','식사의 반 이상을 섭취하거나 적절한 영양 공급을 받음.'],['양호함','대부분의 식사를 섭취하며 영양상태가 양호함.']]},
 {id:'friction',name:'마찰력과 응전력',values:[
 ['문제 있음','움직이는 데 상당한 도움이 필요하고 마찰력이 발생할 위험이 있음.'],['잠정적으로 문제있음','자유로이 움직이나 약간의 도움이 필요하며 마찰이 발생할 수 있음.'],['문제없음','자유로이 움직이며 자세를 유지함.'],null]}
];
const COG=[
 {id:'orient',name:'지남력',max:5,items:[['시간','년 · 월 · 일 · 요일'],['장소','현재 장소']]},
 {id:'attention',name:'주의력',max:3,items:[['숫자 바로 따라 말하기','(1)번 숫자 · (2)번 숫자'],['거꾸로 말하기','불러준 단어']]},
 {id:'spatial',name:'시공간기능',max:2,items:[['도형모사','그림 1']]},
 {id:'executive',name:'집행기능',max:6,items:[['시각추론 1','그림 2'],['시각추론 2','그림 3'],['언어추론','그림 4 - 첫 번째 빈칸 · 두 번째 빈칸'],['유창성','과일·채소 이름 말하기']]},
 {id:'memory',name:'기억력',max:10,items:[['기억등록','1차 시행 · 2차 시행 (점수 없음)'],['기억회상/재인','사람 이름 · 교통수단 · 장소 · 시간 · 한 것']]},
 {id:'language',name:'언어기능',max:4,items:[['이름대기','첫 번째 그림 · 두 번째 그림 · 세 번째 그림'],['이해력','예문']]}
];
const COG_DETAILS=[
  {id:'year',domain:'orient',category:'시간',question:'년',max:1,side:'left'},
  {id:'month',domain:'orient',category:'시간',question:'월',max:1,side:'left'},
  {id:'day',domain:'orient',category:'시간',question:'일',max:1,side:'left'},
  {id:'weekday',domain:'orient',category:'시간',question:'요일',max:1,side:'left'},
  {id:'place',domain:'orient',category:'장소',question:'장소',max:1,side:'left'},
  {id:'reg1',domain:'memory',category:'기억등록',question:'1차 시행 — 사람 이름·교통수단·장소·시간·한 것',max:0,side:'left'},
  {id:'reg2',domain:'memory',category:'기억등록',question:'2차 시행 — 사람 이름·교통수단·장소·시간·한 것',max:0,side:'left'},
  {id:'digit1',domain:'attention',category:'숫자 바로 따라 말하기',question:'(1)번 숫자',max:1,side:'left'},
  {id:'digit2',domain:'attention',category:'숫자 바로 따라 말하기',question:'(2)번 숫자',max:1,side:'left'},
  {id:'reverse',domain:'attention',category:'거꾸로 말하기',question:'불러준 단어',max:1,side:'left'},
  {id:'drawing1',domain:'spatial',category:'도형 모사',question:'그림 1',max:2,side:'left'},
  {id:'drawing2',domain:'executive',category:'시각추론 1',question:'그림 2',max:1,side:'left'},
  {id:'drawing3',domain:'executive',category:'시각추론 2',question:'그림 3',max:1,side:'left'},
  {id:'langreason1',domain:'executive',category:'언어추론',question:'그림 4 - 첫 번째 빈칸',max:1,side:'left'},
  {id:'langreason2',domain:'executive',category:'언어추론',question:'그림 4 - 두 번째 빈칸',max:1,side:'left'},
  {id:'fluency',domain:'executive',category:'유창성',question:'과일·채소 이름 말하기',max:2,side:'left'},
  {id:'recallname',domain:'memory',category:'기억회상/재인',question:'사람 이름',max:2,side:'right'},
  {id:'recalltransport',domain:'memory',category:'기억회상/재인',question:'교통수단',max:2,side:'right'},
  {id:'recallplace',domain:'memory',category:'기억회상/재인',question:'장소',max:2,side:'right'},
  {id:'recalltime',domain:'memory',category:'기억회상/재인',question:'시간',max:2,side:'right'},
  {id:'recallaction',domain:'memory',category:'기억회상/재인',question:'한 것',max:2,side:'right'},
  {id:'naming1',domain:'language',category:'이름대기',question:'첫 번째 그림 - 대상자 반응',max:1,side:'right'},
  {id:'naming2',domain:'language',category:'이름대기',question:'두 번째 그림 - 대상자 반응',max:1,side:'right'},
  {id:'naming3',domain:'language',category:'이름대기',question:'세 번째 그림 - 대상자 반응',max:1,side:'right'},
  {id:'understand',domain:'language',category:'이해력',question:'예문',max:1,side:'right'}
];
const state={step:0,docs:{},chosen:{fall:{},sore:{},cog:{}},cogDetail:{},notes:{fall:'',sore:'',cog:'',needs:'',plan:''},errors:{},rowCandidates:{},scoreCandidates:{},wheelchairChecked:false};
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').replace(/\s+/g,'').replace(/[()[\]·:：/]/g,'').toLowerCase();
const tagText=x=>x==='red'?'불일치':x==='green'?'확인 완료':'수정·확인 필요';
const dateNorm=x=>{const m=String(x).match(/(20\d{2})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:'';};
const fileNamePerson=x=>{const m=String(x).match(/_(.+?)_\d{8}(?:\.|_)/);return m?m[1].trim():'';};
/* Excel의 실제 행번호·셀주소를 보존. blankrows:false 인덱스를 원본 행으로 사용하면 잘못된 근거가 생성된다. */
function textRows(wb){
 const out=[];
 for(const sn of wb.SheetNames){
  const ws=wb.Sheets[sn];if(!ws||!ws['!ref'])continue;
  const range=XLSX.utils.decode_range(ws['!ref']);
  for(let row=range.s.r;row<=range.e.r;row++){
   const cells=[];
   for(let col=range.s.c;col<=range.e.c;col++){
    const addr=XLSX.utils.encode_cell({r:row,c:col}),cell=ws[addr];
    if(!cell||cell.t==='z')continue;
    const value=cell.w!=null?cell.w:cell.v;
    const txt=String(value??'').trim();if(!txt)continue;
    cells.push({col,text:txt,addr,raw:cell.v,formula:cell.f||''});
   }
   if(cells.length)out.push({sheet:sn,row:row+1,cells,text:cells.map(c=>c.text).join(' | ')});
  }
 }
 return out;
}

async function importFile(type,f){if(!f){delete state.docs[type];delete state.errors[type];return;}if(!/\.xlsx?$/i.test(f.name))throw Error('xls 또는 xlsx 형식만 올릴 수 있습니다.');if(!window.XLSX)throw Error('엑셀 분석 라이브러리를 불러오지 못했습니다. 인터넷 연결을 확인하세요.');const buf=await f.arrayBuffer();const wb=XLSX.read(buf,{type:'array',cellDates:false,cellStyles:true});const rows=textRows(wb);if(!rows.length)throw Error('읽을 수 있는 데이터가 없습니다.');state.docs[type]={type,name:TYPE.find(x=>x[0]===type)[1],fileName:f.name,person:fileNamePerson(f.name),rows,sheets:wb.SheetNames,content:rows.map(r=>r.text).join('\n')};delete state.errors[type];state.chosen[type]&&(state.chosen[type]={});if(type==='cog')state.cogDetail={};if(type==='needs'||type==='fall')state.wheelchairChecked=false;}
/* 작성일/평가일 바로 다음 셀만 읽음. 급여개시일을 평가일로 오인하던 문제 방지. */
function dateLabeled(doc,pattern){
 if(!doc)return null;
 for(const row of doc.rows){
  for(let i=0;i<row.cells.length;i++){
   const cell=row.cells[i],text=cell.text;
   if(!pattern.test(text))continue;
   const direct=dateNorm(text);
   if(direct)return {value:direct,evidence:sourceCellLabel(row,cell)};
   const next=row.cells[i+1];
   if(next){const found=dateNorm(next.text);if(found)return {value:found,evidence:sourceCellLabel(row,next)};}
  }
 }
 return null;
}
function showDate(doc){
 if(!doc)return '';
 const found=dateLabeled(doc,/^(?:작성일자|작성일|검사일(?:\s*\(작성일\))?|평가일)(?:\s|:|：|\(|$)/);
 if(found)return found.value;
 const fn=String(doc.fileName).match(/_(20\d{2})(\d{2})(\d{2})\.xlsx?$/i);
 return fn?`${fn[1]}-${fn[2]}-${fn[3]}`:dateNorm(doc.fileName)||'';
}
function ageVerification(doc){
 if(!doc)return null;
 let born=null;
 for(const row of doc.rows){
  for(let i=0;i<row.cells.length;i++){
   if(!/생년월일|생년|생일/.test(row.cells[i].text))continue;
   const cells=[row.cells[i],row.cells[i+1]].filter(Boolean);
   for(const c of cells){
    const birthMatch=String(c.text).match(/((?:18|19|20)\d{2})[.\-/년\s]+(\d{1,2})[.\-/월\s]+(\d{1,2})/);const d=birthMatch?`${birthMatch[1]}-${birthMatch[2].padStart(2,'0')}-${birthMatch[3].padStart(2,'0')}`:'';if(d&&Number(d.slice(0,4))<2005){born={date:d,evidence:sourceCellLabel(row,c)};break;}
   }
   if(born)break;
  }
  if(born)break;
 }
 const date=showDate(doc);if(!born||!date)return null;
 const b=new Date(born.date+'T12:00:00Z'),e=new Date(date+'T12:00:00Z');
 if(isNaN(+b)||isNaN(+e)||b>e)return null;
 let age=e.getUTCFullYear()-b.getUTCFullYear();
 if(e.getUTCMonth()<b.getUTCMonth()||(e.getUTCMonth()===b.getUTCMonth()&&e.getUTCDate()<b.getUTCDate()))age--;
 const expected=age>=80?3:age>=70?2:age>=60?1:0;
 return {age,expected,birth:born.date,date,birthEvidence:born.evidence,dateEvidence:dateLabeled(doc,/^(작성일|검사일|평가일|작성일자)/)?.evidence||'파일명 평가일'};
}
/* 확실한 표 셀값만 점수 후보로 사용. 기준 문구나 표 머릿행의 숫자는 점수로 확정하지 않음. */
function pointValue(text,max){
 const m=String(text??'').trim().match(/^(\d{1,2})(?:\s*점)?$/);
 return m&&Number(m[1])<=max?Number(m[1]):null;
}
function totalValue(text,max){const m=String(text??'').trim().match(/^(\d{1,2})\s*점(?:\s|$)/);return m&&+m[1]<=max?+m[1]:pointValue(text,max);}
function cellRef(r,c){return c?`${r.sheet}!${c.addr}`:`${r.sheet}!${r.row}행`;}
function sourceCellLabel(r,c){return c?`${cellRef(r,c)} = “${c.text.slice(0,70)}”`:`${r.sheet} ${r.row}행`;}
function rowAnchor(doc,name){
 if(!doc)return null;
 const needle=norm(name);
 return doc.rows.find(r=>r.cells.some(c=>norm(c.text)===needle)) ||
 doc.rows.find(r=>r.cells.some(c=>norm(c.text).includes(needle)&&needle.length>=4)) || null;
}
function rowScoreCandidates(doc,kind,rowDef){
 if(!doc)return null;
 const needle=norm(rowDef.name),max=kind==='fall'?4:rowDef.id==='friction'?3:4;
 const rows=doc.rows.filter(r=>r.cells.some(c=>norm(c.text)===needle));
 const candidates=[];
 for(const r of rows){
  const label=r.cells.find(c=>norm(c.text)===needle);
  /* 가장 오른쪽의 점수 셀을 검사하되, 라벨과 동일 열/왼쪽 값은 배제 */
  const numeric=r.cells.filter(c=>c.col>label.col&&pointValue(c.text,max)!=null);
  if(!numeric.length)continue;
  const cell=numeric[numeric.length-1];
  candidates.push({score:pointValue(cell.text,max),evidence:sourceCellLabel(r,cell),cell:cell.addr,sheet:r.sheet,row:r.row,raw:cell.text,labelCell:label.addr,excerpt:r.text.slice(0,180),confidence:'candidate'});
 }
 /* 점수가 여러 개이거나 서로 다른 원본 행에서 추출됐다면 하나를 택해 확정하지 않음 */
 if(candidates.length!==1)return null;
 return candidates[0];
}
function cistScoreCandidates(doc,def){
 if(!doc)return null;
 const name={orient:'지남력',attention:'주의력',spatial:'시공간기능',executive:'집행기능',memory:'기억력',language:'언어기능'}[def.id];
 if(!name)return null;
 // Carefor CIST: 한 행의 '인지영역 + 지남력 ...', 바로 아래 '점수 + 2/5 ...'.
 for(let i=0;i<doc.rows.length;i++){
  const hdr=doc.rows[i];
  if(!hdr.cells.some(c=>c.text==='인지영역')||!hdr.cells.some(c=>norm(c.text)===norm(name)))continue;
  const h=hdr.cells.find(c=>norm(c.text)===norm(name));
  const scoreRow=doc.rows.find(r=>r.sheet===hdr.sheet&&r.row>hdr.row&&r.row<=hdr.row+3&&r.cells.some(c=>/^(?:점수|평가점수)$/.test(c.text)));
  const exact=scoreRow?.cells.find(c=>c.col===h.col);
  const m=String(exact?.text||'').match(/^\s*(\d{1,2})\s*[/／]\s*(\d{1,2})\s*$/);
  if(m&&+m[2]===def.max&&+m[1]<=def.max)return {score:+m[1],sheet:scoreRow.sheet,row:scoreRow.row,cell:exact.addr,raw:exact.text,evidence:sourceCellLabel(scoreRow,exact),confidence:'summary'};
 }
 // 다른 서식의 경우 동일 셀에 '지남력 2/5' 형태로 들어있는지 확인.
 const candidates=[];
 for(const r of doc.rows)for(const c of r.cells){
  const m=c.text.match(new RegExp(name+'\\s*[:：]?\\s*(\\d{1,2})\\s*[/／]\\s*'+def.max+'(?:\\D|$)'));
  if(m&&+m[1]<=def.max)candidates.push({score:+m[1],sheet:r.sheet,row:r.row,cell:c.addr,raw:c.text,evidence:sourceCellLabel(r,c),confidence:'candidate'});
 }
 return candidates.length===1?candidates[0]:null;
}
function scoreCand(doc,kind){
 if(!doc)return null;
 const kw={fall:/합계점수|낙상위험도\s*총점|낙상.*합계/,sore:/합계점수|욕창위험도\s*총점|욕창.*합계/,cog:/총점|총\s*점|합계점수/}[kind];
 const max=kind==='fall'?28:kind==='sore'?23:30;
 const list=[];
 for(const r of doc.rows){
  const label=r.cells.find(c=>kw.test(c.text));if(!label)continue;
  const after=r.cells.filter(c=>c.col>label.col&&totalValue(c.text,max)!=null);
  if(!after.length)continue;
  const cell=after[after.length-1];
  list.push({value:totalValue(cell.text,max),sheet:r.sheet,row:r.row,cell:cell.addr,raw:cell.text,evidence:sourceCellLabel(r,cell)});
 }
 return list.length===1?list[0]:null;
}
function scoreDescription(kind,row,score){
 if(score==null)return '선택 미확인';
 if(kind==='fall')return row.values[4-score]||'기준 선택지 없음';
 if(kind==='sore')return row.values[score-1]?.[0]||'기준 선택지 없음';
 return `${score}/${row.max}점 (CIST 영역 점수)`;
}
function rowSourceLabel(doc,row){
 const r=rowAnchor(doc,row.name);if(!r)return '원본에서 항목명 셀을 찾지 못함';
 const c=r.cells.find(x=>norm(x.text)===norm(row.name))||r.cells[0];
 return `항목명: ${sourceCellLabel(r,c)}`;
}

/*
 * 낙상위험도 원본 점수와 욕구사정 판단근거·급여제공계획서를 교차검증.
 * 환자의 상태를 임의로 결정하지 않기 위해 판단근거/직접 선택 흔적이 없는 경우에는 파란색(확인 필요).
 * 원본은 수정하지 않으며 사용자 지정 검증 규칙에 의한 비교 결과만 표시한다.
 */
function needsJudgement(){
 const doc=state.docs.needs;if(!doc)return null;
 const evidence=[];
 for(const row of doc.rows){
  const label=row.cells.find(c=>/^(?:판단\s*근거|종합\s*의견|판단근거사항)$/.test(c.text.trim()));
  if(!label)continue;
  const adjacent=row.cells.filter(c=>c.col>label.col&&c.text.trim()&&c.text.trim()!==label.text);
  for(const c of adjacent)evidence.push({text:c.text,ref:cellRef(row,c)});
  if(adjacent.length===0){
   for(const r of doc.rows.filter(r=>r.sheet===row.sheet&&r.row>row.row&&r.row<=row.row+5)){
    if(r.cells.some(c=>/^\s*(기타|평가|작성|판정|수급자명)\s*$/.test(c.text))&&r.row>row.row+1)break;
    for(const c of r.cells)if(c.text.length>12)evidence.push({text:c.text,ref:cellRef(r,c)});
   }
  }
 }
 const uniq=new Map(evidence.map(e=>[e.ref,e]));
 return uniq.size?{entries:[...uniq.values()],text:[...uniq.values()].map(e=>e.text).join('\n')}:null;
}
function textProof(evidence,re){
 if(!evidence)return null;
 const src=evidence.entries.find(e=>re.test(e.text));
 if(!src)return null;
 const sentences=src.text.split(/\n|(?=\s*[-*]\s+)/).map(x=>x.trim()).filter(Boolean);
 const relevant=sentences.find(x=>re.test(x))||src.text;
 return {text:relevant.slice(0,180),ref:src.ref};
}
function positiveMention(text,re){
 const lines=String(text||'').split(/\n|(?=\s*[-*]\s+)/).map(v=>v.trim()).filter(Boolean);
 return lines.some(line=>re.test(line)&&!/(?:없으심|없음|해당\s*없음|미사용|사용하지\s*않|착용하지\s*않|진단\s*없음|과거력\s*없음)/.test(line));
}
function checkedHint(cell){return /[☑✅✔✓☒]/.test(String(cell?.text||''));}
function needsActivityScore(){
 const doc=state.docs.needs;if(!doc)return null;
 const matched=[];
 for(const row of doc.rows){
  const label=row.cells.find(c=>/^(?:일어나\s*앉기|옮겨\s*앉기)$/.test(c.text.replace(/\s+/g,'')));
  if(!label)continue;
  const after=row.cells.filter(c=>c.col>label.col);
  for(let i=0;i<after.length;i++){
   const c=after[i],text=c.text.replace(/\s+/g,'');
   if(!/(완전도움|부분도움)/.test(text))continue;
   const checked=checkedHint(c)||checkedHint(after[i+1])&&after[i+1].col===c.col+1;
   if(!checked)continue;
   matched.push({score:text.includes('완전도움')?4:3,ref:cellRef(row,c),label:label.text,kind:text.includes('완전도움')?'완전도움':'부분도움'});
  }
 }
 if(!matched.length)return null;
 const top=matched.sort((a,b)=>b.score-a.score)[0];
 return {score:top.score,reason:`욕구사정의 ${matched.map(m=>`${m.label} ${m.kind}`).join(', ')} 선택 표시를 확인했습니다.`,ref:matched.map(m=>m.ref).join(' · '),confidence:'high'};
}
function medCountFromJudgement(j){
 if(!j)return null;
 const text=j.text;
 /* 요약에 열거된 약의 종류가 있으면 요약을 우선 채택하여 중복 계수를 피함. */
 const summary=text.match(/(?:^|\n)\s*\*?\s*현재\s+([^\n]{2,180}?)\s*약(?:을|을\s*계속)?\s*(?:복용|드시|먹고)/m);
 if(summary){
  const list=summary[1].replace(/(?:계속|지속적(?:으로)?|현재|관련|처방받은)/g,'').split(/[,，、]|\s+및\s+|\s+와\s+|\s+과\s+/).map(x=>x.trim()).filter(x=>x.length>1);
  if(list.length>=1){const src=textProof(j,/(?:현재\s+).{2,180}?약(?:을)?\s*(?:복용|드시|먹고)/);return {count:list.length,ref:src?.ref||'판단근거',text:summary[0].trim(),confidence:'high'};}
 }
 /* 각 질병별 복약 문장이 구분되어 있으면 서로 다른 줄만 셈. */
 const lines=text.split(/\n|(?=\s*[-*]\s+)/).map(x=>x.trim()).filter(Boolean);
 const used=lines.filter(x=>/(?:약을?\s*(?:복용|드시)|약으로\s*(?:조절|수치)|약물(?:치료|복용)|약을\s*통해)/.test(x));
 if(used.length>0){
  const unique=[...new Set(used.map(x=>x.replace(/^[-*]\s*/,'').slice(0,22)))];
  const src=textProof(j,/(?:약을?\s*(?:복용|드시)|약으로\s*(?:조절|수치)|약물(?:치료|복용))/);
  return {count:unique.length,ref:src?.ref||'판단근거',text:`복약 관련 판단근거 ${unique.length}개 항목: ${unique.join(' / ').slice(0,140)}`,confidence:'medium'};
 }
 return null;
}
function fallCrossRule(row){
 if(row.id==='gait'&&state.wheelchairChecked)return {score:4,reason:'담당자가 실제 휠체어 이용 상태를 직접 확인했습니다. 걸음걸이 및 균형 4점 기준을 적용합니다.',ref:'화면 직접 확인: 휠체어 이용',confidence:'high',description:scoreDescription('fall',row,4)};
 const needs=state.docs.needs,plan=state.docs.plan,judgement=needsJudgement();
 const mk=(score,reason,ref,confidence='high')=>({score,reason,ref,confidence,description:scoreDescription('fall',row,score)});
 if(row.id==='history')return null; // 낙상경험은 욕구사정/계획서에서 강제 추정하지 않음.
 if(row.id==='age'){
  const a=ageVerification(state.docs.fall);
  return a?mk(a.expected,`생년월일 ${a.birth}, 평가일 ${a.date} 기준 만 ${a.age}세`,`${a.birthEvidence} / ${a.dateEvidence}`):null;
 }
 if(row.id==='mental'){
  const dementia=/(?:치매가\s*있|치매로\s*인|치매를\s*앓|치매\s*진단|알츠하이머\s*치매|치매\s*증상)/;
  const proof=textProof(judgement,dementia);
  if(proof&&positiveMention(proof.text,dementia))return mk(2,`욕구사정 판단근거에 치매가 기재되어 있어 2점(때때로 혼란스러움/방향감각장애)으로 비교합니다. 원본에서 실제 정신상태가 더 심하면 직접 확인해 주세요. 인용: ${proof.text}`,proof.ref);
 }
 if(row.id==='toilet'){
  const re=/요실금|소변\s*실금|대변\s*실금|배변\s*실금|변비|빈뇨/;
  const proof=textProof(judgement,re);
  if(proof&&positiveMention(proof.text,re))return mk(3,`욕구사정 판단근거에 배뇨·배변 관련 상태가 있어 3점(조절능력 있지만 도움 필요)으로 비교합니다. 인용: ${proof.text}`,proof.ref);
 }
 if(row.id==='activity'){
  const chosen=needsActivityScore();if(chosen)return mk(chosen.score,chosen.reason,chosen.ref,chosen.confidence);
  const full=textProof(judgement,/일어나\s*앉|옮겨\s*앉|전적으로\s*도움/);
  if(full&&/전적으로\s*도움|완전\s*도움/.test(full.text))return mk(4,`욕구사정 판단근거에 완전도움이 기재되어 있습니다. ${full.text}`,full.ref,'medium');
  if(full&&/부분\s*도움|일어나\s*앉기\s*도움|옮겨\s*앉기\s*도움/.test(full.text))return mk(3,`욕구사정 판단근거에 일어나 앉기 또는 옮겨 앉기 부분도움이 기재되어 있습니다. ${full.text}`,full.ref,'medium');
 }
 if(row.id==='gait'){
  const wheelchair=textProof(judgement,/휠\s*체어/);
  if(wheelchair&&positiveMention(wheelchair.text,/휠\s*체어/))return mk(4,`휠체어 이용이 기재되어 4점(불규칙/불안정, 서 있을 때와 걸을 때 균형을 거의 유지 못함)으로 비교합니다. 보행능력과 무관하게 휠체어 선택을 우선 적용하는 사용자 지정 규칙입니다. 인용: ${wheelchair.text}`,wheelchair.ref);
  const support=plan?plan.rows.flatMap(r=>r.cells.filter(c=>/이동\s*시\s*적절한\s*보조기구\s*사용\s*도움/.test(c.text)).map(c=>({text:c.text,ref:cellRef(r,c)}))):[];
  if(support.length){
   const p=support[0];
   return mk(2,`급여제공계획서에서 “이동 시 적절한 보조기구 사용 도움” 문구를 확인했습니다. 실제 제공 급여로 선택된 경우 2점(보행장애/보조도구나 도움으로 걷기)입니다. 원본에 단순 급여 목록만 있을 수 있어 선택 여부를 확인해 주세요.`,p.ref,'medium');
  }
 }
 if(row.id==='meds'){
  const med=medCountFromJudgement(judgement);
  if(med){const score=med.count>=3?4:med.count===2?3:med.count===1?2:0;
   return mk(score,`욕구사정 판단근거에서 복용 약물 ${med.count}개 항목을 확인했습니다. ${med.text} (약물 종류 수와 서술 건수가 다른 경우 실제 약물 수를 확인해 주세요.)`,med.ref,med.confidence);
  }
 }
 return null;
}

function getSelection(kind,row){const v=state.chosen[kind]?.[row.id];if(v!=null)return v;const doc=state.docs[kind];const source=kind==='cog'?cistScoreCandidates(doc,row):rowScoreCandidates(doc,kind,row);return source?{score:source.score,confirmed:false,source:true}:null;}
function actualRowState(kind,row){
 const current=getSelection(kind,row);
 const origin=kind==='cog'?cistScoreCandidates(state.docs[kind],row):rowScoreCandidates(state.docs[kind],kind,row);
 const inferred=kind==='fall'?fallCrossRule(row):null;
 // 교차검증 추론이 있는 항목은 원본 평가 점수와 독립 근거를 대조한다.
 if(inferred){
  if(!origin)return 'blue';
  if(inferred.confidence!=='high')return 'blue';
  if(current?.confirmed&&current.score!==origin.score)return 'red';
  return inferred.score===origin.score?'green':'red';
 }
 if(!origin)return 'blue';
 if(!current?.confirmed)return 'blue';
 return origin.score===current.score?'green':'red';
}
function assessmentReasons(kind){
 const doc=state.docs[kind],rows=kind==='fall'?FALL:kind==='sore'?SORE:COG;
 const res=[];
 if(!doc)res.push({status:'blue',key:'file',title:'평가서류 업로드',original:'원본 없음',current:'비교 불가',reason:'1단계에서 원본 엑셀 파일을 업로드해야 점수와 선택지를 비교할 수 있습니다.',ref:'업로드 전'});
 for(const row of rows){
  const origin=kind==='cog'?cistScoreCandidates(doc,row):rowScoreCandidates(doc,kind,row);
  const chosen=getSelection(kind,row),status=actualRowState(kind,row);
  const standard=origin?scoreDescription(kind,row,origin.score):'';
  const original=origin?`${origin.score}점 · ${standard}`:'원본 점수 미확정';
  const current=chosen?`${chosen.score}점 · ${scoreDescription(kind,row,chosen.score)}${chosen.confirmed?' (직접 선택)':' (자동 후보)'}`:'미선택';
  let reason='';
  if(!doc)reason='원본 미업로드로 비교할 수 없습니다.';
  else if(!origin&&chosen?.confirmed)reason='화면에서 점수를 직접 선택했지만 원본 점수 셀을 특정하지 못했습니다. 원본의 해당 항목 체크 표시와 점수를 대조해야 합니다.';
  else if(!origin)reason='원본에서 이 항목의 점수 셀을 단일하게 식별하지 못했습니다. 원본의 선택 표시를 확인하고 평가표에서 점수를 선택해 주세요.';
  else if(!chosen?.confirmed)reason=`원본 점수 셀에는 ${origin.score}점으로 표시됩니다. 기준 선택지는 “${standard}”입니다. 원본의 체크 표시와 일치하는지 확인한 뒤 해당 칸을 클릭해 주세요.`;
  else if(origin.score!==chosen.score)reason=`원본 점수 셀 ${origin.score}점(“${standard}”)과 화면 선택 ${chosen.score}점(“${scoreDescription(kind,row,chosen.score)}”)이 다릅니다. 원본 체크 여부를 다시 확인하고 올바른 칸을 선택해 주세요.`;
  else reason=`원본 점수 셀 ${origin.score}점과 담당자가 선택한 ${chosen.score}점이 일치합니다. 기준 선택지: “${standard}”.`;
  const inferred=kind==='fall'?fallCrossRule(row):null;
  const ref=origin?origin.evidence:rowSourceLabel(doc,row);
  let detailRef=ref;
  if(inferred){
   const expectedText=`${inferred.score}점 · ${inferred.description}`;
   if(!origin){reason=`[교차검증 권장: ${expectedText}] ${inferred.reason} 다만 원본 낙상평가 점수 셀을 특정하지 못해 판정을 보류합니다.`;}
   else if(inferred.confidence!=='high'){reason=`[교차검증 참고: ${expectedText}] ${inferred.reason} 원본은 ${origin.score}점이며, 선택 여부/복약 개수를 담당자가 확인해야 합니다.`;}
   else if(origin.score!==inferred.score){reason=`[교차검증 불일치] 원본 낙상평가 ${origin.score}점(“${standard}”) ↔ 다른 서류 기준 ${expectedText}. ${inferred.reason} 낙상평가 원본의 선택칸을 확인해 수정해 주세요.`;}
   else{reason=`[교차검증 일치] 원본 낙상평가 ${origin.score}점과 다른 서류 기준 ${expectedText}이 일치합니다. ${inferred.reason}`;}
   if(chosen?.confirmed&&origin&&chosen.score!==origin.score)reason+=' 담당자가 선택한 화면 점수도 원본과 다릅니다.';
   detailRef=`낙상 원본: ${ref} / 비교 서류: ${inferred.ref}`;
  }else if(kind==='fall'&&row.id==='history')reason+=' 낙상경험 항목은 다른 서류 내용으로 자동 변경하지 않습니다.';
  else if(kind==='fall'&&state.docs.needs)reason+=' 욕구사정 판단근거에서 이 항목에 대응하는 확정 근거가 없어 자동 점수 비교를 보류했습니다.';
  res.push({status,key:row.id,title:row.name,original,current,reason,ref:detailRef});
 }
 const orig=scoreCand(doc,kind),confirmed=rows.every(r=>getSelection(kind,r)?.confirmed),any=rows.every(r=>getSelection(kind,r)!=null);
 const total=rows.reduce((sum,r)=>sum+(getSelection(kind,r)?.score??0),0);
 if(orig&&any){
  const mismatch=orig.value!==total;
  res.push({status:!confirmed?'blue':mismatch?'red':'green',key:'total',title:'합계점수',
   original:`${orig.value}점 (원본 합계)`,current:`${total}점 (항목별 합산)`,
   reason:mismatch?`원본 합계 ${orig.value}점과 현재 선택한 ${rows.length}개 항목 합계 ${total}점이 ${Math.abs(orig.value-total)}점 차이납니다. 점수 선택과 합계 셀을 확인해 주세요.`:`원본 합계 ${orig.value}점과 현재 항목 합산 ${total}점이 일치합니다.${confirmed?' 담당자가 항목별 선택을 확인했습니다.':' 항목별 점수를 직접 확인해야 합니다.'}`,
   ref:orig.evidence});
 }else if(doc)res.push({status:'blue',key:'total',title:'합계점수',original:orig?`${orig.value}점`:'원본 합계 미추출',current:any?`${total}점`:'항목 미확정',reason:orig?'원본 합계점수는 확인되지만 항목별 선택이 끝나지 않아 합계 비교를 보류합니다.':'합계점수 셀을 하나로 특정하지 못했습니다. 원본 합계와 항목별 선택을 확인해 주세요.',ref:orig?.evidence||'원본 합계 위치 미확정'});
 return res;
}
function shortOriginalProof(kind,r){
 if(kind!=='fall')return {source:'',quote:'',recommend:''};
 const judgement=needsJudgement();
 const needs=state.docs.needs,plan=state.docs.plan;
 const quote=(source,txt)=>({source,quote:String(txt||'').trim().slice(0,260)});
 let found=null;
 if(r.key==='age'){
  const a=ageVerification(state.docs.fall);
  if(a)found=quote('낙상평가 · 생년월일/평가일',`${a.birth} / ${a.date} (만 ${a.age}세)`);
 }else if(r.key==='mental'){
  const x=textProof(judgement,/치매|혼란|방향감각/);
  if(x)found=quote('욕구사정 · 판단근거',x.text);
 }else if(r.key==='toilet'){
  const x=textProof(judgement,/요실금|소변\s*실금|대변\s*실금|변비|빈뇨/);
  if(x)found=quote('욕구사정 · 판단근거',x.text);
 }else if(r.key==='activity'){
  const matches=[];
  for(const row of needs?.rows||[]){
   const c=row.cells.find(c=>/^(일어나앉기|옮겨앉기)$/.test(c.text.replace(/\s/g,'')));
   if(c){const after=row.cells.filter(x=>x.col>c.col);const hit=after.find((x,i)=>/(부분\s*도움|완전\s*도움)/.test(x.text)&& (checkedHint(x)||checkedHint(after[i+1])&&after[i+1].col===x.col+1));if(hit)matches.push(`${c.text}: ${hit.text.replace(/[☑✔✓☒]/g,'').trim()}`);}
  }
  if(matches.length)found=quote('욕구사정 · 신체기능 체크',matches.join(' / '));
  else {const x=textProof(judgement,/일어나\s*앉|옮겨\s*앉|전적으로\s*도움/);if(x)found=quote('욕구사정 · 판단근거',x.text);}
 }else if(r.key==='gait'){
  if(state.wheelchairChecked)found=quote('담당자 직접 확인','실제 휠체어 이용 확인');
  else {const x=textProof(judgement,/휠\s*체어/);if(x)found=quote('욕구사정 · 판단근거',x.text);
   else for(const row of plan?.rows||[]){const c=row.cells.find(c=>/이동\s*시\s*적절한\s*보조기구\s*사용\s*도움/.test(c.text));if(c){found=quote('급여제공계획서 · 급여내용',c.text);break;}}
  }
 }else if(r.key==='meds'){
  const med=medCountFromJudgement(judgement);
  if(med)found=quote('욕구사정 · 판단근거',med.text);
 }
 const inferred=FALL.find(x=>x.id===r.key);
 const rule=inferred?fallCrossRule(inferred):null;
 return {...(found||{source:'비교 근거',quote:'관련 문구 확인되지 않음'}),recommend:rule?`${rule.score}점 · ${rule.description}`:''};
}
function conciseReason(kind,r){
 if(r.key==='total')return r.reason.includes('차이')?'원본 합계와 항목 합산 확인':'항목별 점수 확인';
 if(r.status==='red')return '원본 점수와 비교 기준 불일치';
 if(r.status==='green')return '원본 점수와 비교 기준 일치';
 return kind==='fall'&&shortOriginalProof(kind,r).quote==='관련 문구 확인되지 않음'?'비교 근거 없음 · 직접 확인':'원본 체크 여부 확인';
}
function detailEvidenceTable(kind,arr){
 const counts={red:0,blue:0,green:0};arr.forEach(x=>counts[x.status]++);
 return `<div class="reason-panel" id="reason-${kind}"><div class="reason-title"><b>검증 사유 및 수정 안내</b><span>불일치 ${counts.red} · 확인 필요 ${counts.blue} · 확인 완료 ${counts.green}</span></div><p class="proof-info">원본 평가 선택과 비교 서류의 실제 문구를 나란히 표시합니다. 원문이 확인되지 않으면 추정하지 않습니다.</p><div style="overflow-x:auto"><table class="reason-table evidence-table"><thead><tr><th>판정</th><th>평가 항목</th><th>낙상·평가 원본 선택</th><th>다른 서류의 실제 내용</th><th>추천 선택지</th><th>확인 사항</th></tr></thead><tbody>${arr.map(r=>{const proof=shortOriginalProof(kind,r);return `<tr class="reason-${r.status}"><td>${labelStatus(r.status)}</td><td><button type="button" class="reason-link" data-focus="${esc(kind)}:${esc(r.key)}">${esc(r.title)}</button></td><td>${esc(r.original||'—')}</td><td class="source-quote"><b>${esc(proof.source||'원본 비교')}</b><div>${esc(proof.quote|| (kind==='fall'?'관련 문구 확인되지 않음':'원본 점수와 화면 선택을 비교'))}</div></td><td>${esc(proof.recommend||'—')}</td><td>${esc(conciseReason(kind,r))}<details class="evidence-details"><summary>셀 위치·상세 보기</summary><div>${esc(r.ref||'—')}</div><div>${esc(r.reason||'')}</div></details></td></tr>`;}).join('')}</tbody></table></div><div class="reason-note-wrap"><label for="note-${kind}">추가 검토 사유 / 수정 사항 메모 (직접 입력)</label><textarea id="note-${kind}" data-note="${kind}" placeholder="원본 체크 여부 확인 내용을 입력하세요.">${esc(state.notes[kind]||'')}</textarea></div></div>`;
}
function labelStatus(s){return `<span class="reason-tag">${tagText(s)}</span>`;}
function renderReasons(kind){return detailEvidenceTable(kind,assessmentReasons(kind));}

function header(kind,title){const doc=state.docs[kind];const dt=showDate(doc);return `<div class="panel-top"><div><h2>${title}</h2><p class="check-muted">${doc?`원본 파일: ${esc(doc.fileName)}`:'1단계에서 해당 파일을 올리면 원본 점수 후보를 확인할 수 있습니다.'}</p></div><div class="button-row"><button class="ghost-btn" data-step="0">파일 변경</button><span class="check-muted">원본을 보면서 항목별로 선택해 확인해 주세요.</span></div></div><div class="summary-meta"><div><b>수급자명</b><strong>${esc(doc?.person||'미확인')}</strong></div><div><b>작성·평가일</b><strong>${esc(dt||'미추출')}</strong></div><div><b>원본 합계점수</b><strong>${scoreCand(doc,kind)?.value!=null?scoreCand(doc,kind).value+'점':'확인 필요'}</strong></div><div><b>검증 기준</b><strong>${kind==='fall'?'Huhn 낙상위험도':kind==='sore'?'Braden 욕창위험도':'CIST / 30점'}</strong></div></div>`;}
function fallRisk(n){if(n==null)return '항목별 선택값 확인 필요';return n<=4?'낙상위험 낮음':n<=10?'낙상위험 높음':'낙상위험 아주 높음';}
function soreRisk(n){if(n==null)return '항목별 선택값 확인 필요';return n>=19?'위험없음':n>=15?'약간의 위험 있음':n>=13?'중간 정도의 위험 있음':n>=10?'위험이 높음':'위험이 매우 높음';}
function tableFall(){const doc=state.docs.fall,vals=FALL.map(r=>getSelection('fall',r));const done=vals.every(v=>v!=null),score=done?vals.reduce((a,v)=>a+v.score,0):null;const col=n=>`<th>${n}점</th>`;return `<section class="check-panel" id="panel-fall">${header('fall','낙상위험도 평가')}<p class="check-muted">원본 낙상 점수와 욕구사정 판단근거·급여제공계획서를 비교합니다. 휠체어는 4점, 보조기구 사용 도움은 2점으로 비교하며 휠체어가 우선입니다. 초록은 근거와 원본이 일치할 때, 빨강은 불일치, 파랑은 추가 확인 필요를 뜻합니다.</p><label class="wheelchair-check"><input type="checkbox" id="wheelchairConfirm" ${state.wheelchairChecked?'checked':''}> <span><b>실제 휠체어 이용 확인</b><small>체크하면 ‘걸음걸이 및 균형’ 4점과 원본 점수를 비교합니다. 단순 언급만 있거나 체크 여부를 읽지 못한 경우에 사용하세요.</small></span></label><div class="assessment-scroll"><table class="assessment-table"><thead><tr><th>구분</th>${[4,3,2,1,0].map(col).join('')}<th class="score-col">점수</th></tr></thead><tbody>${FALL.map((r,i)=>{const v=vals[i],status=actualRowState('fall',r);return `<tr id="row-fall-${r.id}"><th class="row-label">${r.name}</th>${r.values.map((t,j)=>{const n=4-j;const selected=v?.score===n;return `<td ${t!=null?`role="button" tabindex="0" data-choose="fall:${r.id}:${n}"`:''} class="opt ${t==null?'unavailable':''} ${selected?'selected c-'+status:''}" title="${t!=null?'눌러 선택값 확인':''}">${t==null?'×':esc(t)}</td>`;}).join('')}<td class="score-val state-${status}">${v?v.score+'점':'확인'}</td></tr>`;}).join('')}<tr id="row-fall-total" class="total-row"><th>합계점수</th><td colspan="5">4점 이하: 낙상위험 낮음 / 5~10점: 낙상위험 높음 / 11점 이상: 낙상위험 아주 높음</td><td style="text-align:center"><span class="total-number">${score==null?'—':score+'점'}</span><br><span class="result-risk">${fallRisk(score)}</span></td></tr></tbody></table></div>${renderReasons('fall')}</section>`;}
function tableSore(){const vals=SORE.map(r=>getSelection('sore',r)),done=vals.every(v=>v!=null),score=done?vals.reduce((a,v)=>a+v.score,0):null;return `<section class="check-panel" id="panel-sore">${header('sore','욕창위험도 평가')}<p class="check-muted">Braden 평가 원본의 점수 배치(1~4점)를 유지했습니다. 각 선택칸을 클릭해 원본과 일치하는지 확인해 주세요.</p><div class="assessment-scroll"><table class="assessment-table"><thead><tr><th>구분</th>${[1,2,3,4].map(n=>`<th>${n}점</th>`).join('')}<th class="score-col">점수</th></tr></thead><tbody>${SORE.map((r,i)=>{const v=vals[i],status=actualRowState('sore',r);return `<tr id="row-sore-${r.id}"><th class="row-label">${r.name}</th>${r.values.map((o,j)=>{const n=j+1,selected=v?.score===n;return `<td ${o?`role="button" tabindex="0" data-choose="sore:${r.id}:${n}"`:''} class="opt ${!o?'unavailable':''} ${selected?'selected c-'+status:''}" style="text-align:left">${o?`<em>${n}. ${esc(o[0])}</em><small>${esc(o[1])}</small>`:'×'}</td>`;}).join('')}<td class="score-val state-${status}">${v?v.score+'점':'확인'}</td></tr>`;}).join('')}<tr id="row-sore-total" class="total-row"><th>합계점수</th><td colspan="4">19~23점: 위험없음 / 15~18점: 약간의 위험 있음 / 13~14점: 중간 정도의 위험 있음 / 10~12점: 위험이 높음 / 9점 이하: 위험이 매우 높음</td><td style="text-align:center"><span class="total-number">${score==null?'—':score+'점'}</span><br><span class="result-risk">${soreRisk(score)}</span></td></tr></tbody></table></div>${renderReasons('sore')}</section>`;}
function setDetailScore(id,score){const def=COG_DETAILS.find(d=>d.id===id);if(!def||def.max===0||score<0||score>def.max)return;state.cogDetail[id]=score;const group=COG_DETAILS.filter(d=>d.domain===def.domain&&d.max>0);if(group.every(d=>state.cogDetail[d.id]!=null)){const total=group.reduce((sum,d)=>sum+state.cogDetail[d.id],0);state.chosen.cog[def.domain]={score:total,confirmed:true,detail:true};}else{delete state.chosen.cog[def.domain];}render();}
function tableCog(){const vals=COG.map(r=>getSelection('cog',r)),done=vals.every(v=>v!=null),score=done?vals.reduce((a,v)=>a+v.score,0):null;
function detailTable(side){const rows=COG_DETAILS.filter(r=>r.side===side),groupNames={orient:'지남력',attention:'주의력',spatial:'시공간기능',executive:'집행기능',memory:'기억력',language:'언어기능'};
return `<table class="cog-table cist-detail"><thead><tr><th style="width:90px">인지영역</th><th style="width:105px">구분</th><th>검사 항목</th><th style="width:102px">점수</th></tr></thead><tbody>${rows.map((r,i)=>{const first=rows.findIndex(v=>v.domain===r.domain)===i;const rowspan=rows.filter(v=>v.domain===r.domain).length;const val=state.cogDetail[r.id];const cls=val==null?'state-blue':'state-green';return `<tr id="row-cog-detail-${r.id}">${first?`<th class="domain" rowspan="${rowspan}">${esc(groupNames[r.domain])}<br><span class="cist-note">${COG.find(v=>v.id===r.domain).max}점 영역</span></th>`:''}<td class="subdomain">${esc(r.category)}</td><td>${esc(r.question)}</td><td class="value ${r.max?cls:''}">${r.max?`<select data-cog-item="${r.id}" aria-label="${esc(r.question)} 점수"><option value="">확인</option>${Array.from({length:r.max+1},(_,n)=>`<option value="${n}" ${val===n?'selected':''}>${n}점</option>`).join('')}</select>`:'점수 없음'}</td></tr>`;}).join('')}</tbody></table>`;}
return `<section class="check-panel" id="panel-cog">${header('cog','인지기능 평가 - CIST')}<p class="check-muted">원본처럼 좌·우 영역의 세부항목을 표시합니다. 항목별 점수를 선택하거나 아래에서 영역별 점수만 빠르게 확인할 수 있습니다. 기억등록 1·2차 시행은 점수를 더하지 않습니다.</p><div class="cog-grid"><div class="assessment-scroll">${detailTable('left')}</div><div class="assessment-scroll">${detailTable('right')}</div></div><h3 style="margin-top:17px">영역별 점수 확인</h3><div class="cog-summary" id="cist-area-summary">${COG.map((r,i)=>{const v=vals[i],s=actualRowState('cog',r);return `<div id="row-cog-${r.id}" class="state-${s}">${r.name}<select data-cog="${r.id}" aria-label="${esc(r.name)} 영역 점수 선택" style="margin-top:7px;width:100%;padding:6px;border:1px solid #c4d4e7;border-radius:7px"><option value="">선택</option>${Array.from({length:r.max+1},(_,n)=>`<option value="${n}" ${v?.score===n?'selected':''}>${n}점</option>`).join('')}</select><small style="display:block;margin-top:6px">${v?.confirmed?'선택값 확인':'원본 확인 필요'}</small></div>`;}).join('')}<div class="special" id="row-cog-total">총점<b>${score==null?'—':score} / 30</b></div></div>${renderReasons('cog')}</section>`;}
function docKeyIssues(kind){const doc=state.docs[kind];if(!doc)return [{status:'blue',title:'서류 미업로드',reason:'1단계에서 원본 엑셀 파일을 올려 주세요.',ref:'파일 없음'}];const other=Object.values(state.docs).filter(d=>d.type!==kind);const arr=[];const names=[...new Set([doc,...other].map(d=>norm(d.person)).filter(Boolean))];if(names.length>1)arr.push({status:'red',title:'수급자 성명 불일치',reason:'파일명에서 서로 다른 수급자명이 발견되었습니다. 서로 다른 어르신의 서류가 섞였는지 확인해 주세요.',ref:'파일명'});else if(names.length===1)arr.push({status:'green',title:'파일명 기준 수급자',reason:`업로드된 파일명에서 '${doc.person||'이름 미추출'}' 확인. 본문 성명과 추가 대조가 필요할 수 있습니다.`,ref:'파일명'});else arr.push({status:'blue',title:'수급자명 확인',reason:'파일명에서 수급자명을 추출하지 못했습니다. 원본의 성명을 확인해 주세요.',ref:'파일명'});
const groups=[['치매',/치매/],['파킨슨병',/파킨슨/],['고혈압',/고혈압/],['당뇨',/당뇨/],['보행·이동',/보행|이동/],['욕창',/욕창/],['낙상',/낙상/],['완전틀니',/완전\s*틀니/],['기저귀',/기저귀/]];const compare=other.find(d=>d.type===(kind==='plan'?'needs':'plan'));if(compare){for(const [name,re] of groups){const a=re.test(doc.content),b=re.test(compare.content);if(a!==b)arr.push({status:'blue',title:`${name} 기재 여부 차이`,reason:`${doc.name}: ${a?'표현 있음':'표현 없음'} / ${compare.name}: ${b?'표현 있음':'표현 없음'}. 서류 성격상 생략 가능하므로 오류로 단정하지 않습니다.`,ref:`${doc.name} ↔ ${compare.name}`});}}
const dat=showDate(doc);if(!dat)arr.push({status:'blue',title:'평가·작성일',reason:'원본에서 평가일 또는 작성일을 확정하지 못했습니다. 원본 서류를 확인해 주세요.',ref:'엑셀 / 파일명'});return arr;}
function renderSimpleReasons(kind,arr){return `<div class="reason-panel"><div class="reason-title"><b>검증 사유 및 수정 안내</b><span>서류 간 기재내용 확인</span></div><div style="overflow-x:auto"><table class="reason-table"><thead><tr><th>판정</th><th>항목</th><th>사유 및 수정할 내용</th><th>근거</th></tr></thead><tbody>${arr.map(x=>`<tr class="reason-${x.status}"><td>${labelStatus(x.status)}</td><td>${esc(x.title)}</td><td>${esc(x.reason)}</td><td>${esc(x.ref)}</td></tr>`).join('')}</tbody></table></div><div class="reason-note-wrap"><label for="note-${kind}">담당자 확인 사유 / 수정 메모</label><textarea id="note-${kind}" data-note="${kind}">${esc(state.notes[kind]||'')}</textarea></div></div>`;}
/* CIST는 점수 자체를 검증하지 않고 욕구사정 인지상태 판단근거의 비교자료로만 사용. */
const CIST_NAMES={orient:'지남력',attention:'주의력',spatial:'시공간기능',executive:'집행기능',memory:'기억력',language:'언어기능'};
function cistBasis(){
 const doc=state.docs.cog;
 const scores={};
 for(const d of COG){
  const picked=state.chosen.cog[d.id];
  const source=cistScoreCandidates(doc,d);
  const score=picked?.score??source?.score;
  if(Number.isInteger(score))scores[d.id]={score,max:d.max,ref:picked?.confirmed?'담당자 입력 점수':source?.evidence||'',manual:!!picked?.confirmed};
 }
 let sum=Object.values(scores).reduce((a,v)=>a+v.score,0);
 return {scores,total:Object.keys(scores).length===COG.length?sum:null,doc};
}
function sourceStatements(doc){
 if(!doc)return [];
 const sections=needsSectionsByRows(doc),found=[],seen=new Set();
 // CIST 판단근거는 오직 ⑤ 인지상태의 '판단근거' 셀에서 발췌. 독거·우울감은 그 문장의 일부만 가족·환경상태에서 대조.
 for(const row of sections[4]||[]){
  const label=row.cells.find(c=>/판단근거/.test(c.text)&&c.text.length<30);
  if(!label)continue;
  for(const cell of row.cells.filter(c=>c.col>label.col)){
   const lines=String(cell.text||'').replace(/\r/g,'\n').split(/\n/);
   for(const line of lines){
    const text=line.trim().replace(/^[-•*]\s*/,'').trim();
    if(text.length<10||text.length>400||!/(지남력|주의력|시공간|집행기능|기억력|언어기능|인지|치매|고립|우울|독거)/.test(text))continue;
    const key=norm(text);if(seen.has(key))continue;seen.add(key);
    found.push({text,ref:`${row.sheet}!${cell.addr}`,sheet:row.sheet});
   }
  }
 }
 return found;
}
function isStatementCandidate(t){return /(저하|부재|양호|정상|어려움|의심|기억|치매|우울|고립|독거|혼란|장애)/.test(t);}
function evaluateStatement(statement,basis,needs){
 const text=statement.text;
 const domains=Object.keys(CIST_NAMES).filter(k=>new RegExp(CIST_NAMES[k]).test(text));
 if(/독거|고립|우울/.test(text)){
  // 독거 여부와 우울감은 CIST에서 판단할 수 없다. 욕구사정 가족·환경 원본과만 비교한다.
  const family=needs?.rows?.filter(r=>/가족\s*및\s*환경|독거|우울|고립|주수발자|동거인/.test(r.text)).filter(r=>!r.cells.some(c=>c.addr===statement.ref.split('!').pop()&&r.sheet===statement.sheet)).slice(0,5)||[];
  const supporting=family.flatMap(r=>r.cells.filter(c=>/독거|우울|고립|동거인|혼자\s*거주/.test(c.text)).map(c=>({text:c.text,ref:`${r.sheet}!${c.addr}`}))).filter(x=>x.text!==text);
  const isAlone=/독거|혼자\s*(?:거주|생활)/.test(text);
  const contradict=isAlone&&supporting.some(x=>/배우자와\s*동거|자녀와\s*동거|동거인\s*있/.test(x.text));
  return {status:contradict?'red':'blue',source:'가족·환경상태',basis:supporting.slice(0,2).map(x=>x.text).join(' / ')||'독거·정서상태를 확인할 별도 근거 없음',message:contradict?'동거 상태가 서로 다르게 기재됨':'CIST 검증 대상 아님 · 가족·환경 및 정서 기록 확인',ref:supporting[0]?.ref||''};
 }
 if(/치매로\s*인해|치매\s*때문/.test(text)){
  const diagnosis=needs?.rows?.flatMap(r=>r.cells.filter(c=>/치매/.test(c.text)&&/진단|질병상태|신경계/.test(r.text)).map(c=>c.text))||[];
  return {status:'blue',source:'치매 진단 · CIST',basis:diagnosis[0]||'치매 진단 여부를 별도 확인',message:'CIST 점수만으로 치매 원인을 확정할 수 없음',ref:''};
 }
 if(domains.length===0){
  return {status:'blue',source:'욕구사정 원본',basis:'인지영역 구체 점수와 연결되지 않음',message:'문구 의미와 실제 관찰내용 확인',ref:''};
 }
 const parts=domains.map(k=>{const d=basis.scores[k];return {k,d};});
 if(parts.some(x=>!x.d))return {status:'blue',source:'CIST 영역별 점수',basis:parts.map(x=>`${CIST_NAMES[x.k]} ${x.d?`${x.d.score}/${x.d.max}`:'미추출'}`).join(' · '),message:'영역 점수를 확인한 후 문구 비교',ref:''};
 const evidence=parts.map(x=>`${CIST_NAMES[x.k]} ${x.d.score}/${x.d.max}`).join(' · ');
 const allFull=parts.every(x=>x.d.score===x.d.max);
 const anyZero=parts.some(x=>x.d.score===0);
 const anyPositive=parts.some(x=>x.d.score>0);
 if(/부재|전혀\s*못|완전히\s*(?:상실|소실)/.test(text)&&anyPositive)
  return {status:'red',source:'CIST 영역별 점수',basis:evidence,message:'점수가 0점이 아닌데 ‘부재·완전 상실’로 서술됨',ref:parts.map(x=>x.d.ref).filter(Boolean).join(' · ')};
 if(/(?:모두|전혀|완전)\s*양호|(?:모든|전체)\s*영역.*정상/.test(text)&&!allFull)
  return {status:'red',source:'CIST 영역별 점수',basis:evidence,message:'만점이 아닌 영역이 있어 전 영역 정상 단정 불가',ref:''};
 if(/저하|어려움|부족|감소/.test(text)&&allFull)
  return {status:'blue',source:'CIST 영역별 점수',basis:evidence,message:'해당 영역 만점 · 다른 관찰 근거 확인',ref:''};
 if(/부재/.test(text)&&anyZero&&!anyPositive)return {status:'blue',source:'CIST 영역별 점수',basis:evidence,message:'0점이어도 기능의 완전 부재는 별도 확인',ref:''};
 if(/다소\s*양호|양호|저하|어려움/.test(text))
  return {status:'blue',source:'CIST 영역별 점수',basis:evidence,message:'점수는 참고 근거 · 양호/저하 표현의 적정성 확인',ref:parts.map(x=>x.d.ref).filter(Boolean).join(' · ')};
 return {status:'blue',source:'CIST 영역별 점수',basis:evidence,message:'원본 내용 확인',ref:''};
}
function needsCistReview(){
 const needs=state.docs.needs,basis=cistBasis();
 if(!needs)return {basis,items:[],warning:'욕구사정 평가지 파일을 먼저 업로드해 주세요.'};
 const statements=sourceStatements(needs).filter(s=>isStatementCandidate(s.text));
 if(!statements.length)return {basis,items:[],warning:'욕구사정의 인지상태 판단근거 문구를 자동 추출하지 못했습니다. 원본 문구를 확인해 주세요.'};
 return {basis,items:statements.map(s=>({...s,...evaluateStatement(s,basis,needs)})),warning:''};
}
function renderNeedsCist(){
 const {basis,items,warning}=needsCistReview();
 const stats=COG.map(d=>{const s=basis.scores[d.id];return `<div class="cist-source-stat"><small>${d.name}</small><strong>${s?`${s.score}/${s.max}`:'미추출'}</strong></div>`}).join('');
 const list=items.length?items.map((item,i)=>`<tr class="needs-review-row needs-${item.status}"><td>${i+1}</td><td class="needs-statement">- ${esc(item.text)}<small>${esc(item.ref)}</small></td><td><b>${esc(item.source)}</b><br>${esc(item.basis)}</td><td>${labelStatus(item.status)}<div class="needs-review-hint">${esc(item.message)}</div></td></tr>`).join(''):`<tr><td colspan="4">${esc(warning||'관련 문구 없음')}</td></tr>`;
 return `<div class="needs-cist-review" id="needs-cist-review"><h3>⑤ 인지상태 판단근거 교차 확인</h3><p class="check-muted">④ CIST는 검증하지 않고 아래 판단근거의 비교 자료로 사용합니다. 빨간 글씨는 명확한 모순, 파란 글씨는 확인 필요를 뜻합니다.</p><div class="cist-source-stats">${stats}<div class="cist-source-stat"><small>CIST 총점</small><strong>${basis.total==null?'미확인':`${basis.total}/30`}</strong></div></div><div class="assessment-scroll"><table class="needs-review-table"><thead><tr><th>번호</th><th>욕구사정 원문</th><th>비교 자료</th><th>판정·확인 내용</th></tr></thead><tbody>${list}</tbody></table></div><p class="check-muted">독거·우울감은 인지기능 검사로 판단하지 않으며, 가족·환경상태 및 실제 관찰 기록으로 별도 확인합니다. 문구의 의학적 타당성을 자동 확진하지 않습니다.</p></div>`;
}
function cistReferenceOnly(){
 const doc=state.docs.cog,basis=cistBasis();
 const stats=COG.map(r=>{const s=basis.scores[r.id];return `<tr><th>${r.name}</th><td>${s?`${s.score}/${s.max}점`:'원본에서 미추출'}</td><td>${esc(s?.ref||'—')}</td></tr>`}).join('');
 return `<section class="check-panel"><div class="panel-top"><div><h2>인지기능(CIST) — 참고자료</h2><p class="check-muted">이 단계에서는 CIST 점수 자체를 검증하지 않습니다. 업로드된 점수는 ⑤ 욕구사정 인지상태 판단근거와 비교할 때만 사용합니다.</p></div><button class="ghost-btn" data-step="0">파일 변경</button></div><p class="check-muted">${esc(doc?.fileName||'인지선별검사 파일이 아직 등록되지 않았습니다.')}</p><div class="assessment-scroll"><table class="needs-review-table"><thead><tr><th>인지 영역</th><th>원본 점수</th><th>추출 위치</th></tr></thead><tbody>${stats}<tr><th>총점</th><td>${basis.total==null?'미확인':`${basis.total}/30점`}</td><td>${esc(scoreCand(doc,'cog')?.evidence||'원본 합계 별도 확인')}</td></tr></tbody></table></div><p class="check-muted">점수가 추출되지 않으면 ⑤ 단계에서 해당 판단근거를 파란색으로 표시합니다. ④ 단계에는 빨강·초록의 오류 판정을 적용하지 않습니다.</p><div class="button-row" style="margin-top:14px"><button class="check-btn" data-step="4">욕구사정 판단근거 확인으로 이동</button></div></section>`;
}

/* v6 욕구사정 원본 양식: 1~10 영역, 좌측 목차와 2열 항목표. 원본 엑셀 문구를 그대로 표시. */
const NEEDS_SECTIONS=[
 ['영양상태', ['영양상태','식사형태','식사시 문제점','기피식품','소변상태','대변상태','기저귀 착용여부']],
 ['구강상태',['치아상태','잇몸상태']],
 ['질병상태',['과거 병력','현 진단명','만성질환','순환기계','신경계','근골격계','정신, 행동장애','호흡기계','만성 신장질환','기타 질환','욕창']],
 ['신체상태',['수급자 상태','키','체중','옷 벗고 입기','세수하기','양치질하기','식사하기','목욕하기','체위변경 하기','일어나 앉기','옮겨 앉기','화장실 사용하기','몸단장하기']],
 ['인지상태',['인지영역','지남력','주의력','시공간기능','집행기능','기억력','언어기능','총점','망상','환각','배회','반복적인 행동','부적절한 행동','폭력적 행동','우울','불안']],
 ['의사소통',['청력상태','의사소통','발음능력']],
 ['가족 및 환경상태',['동거인','자녀수','주수발자','경제 상태','수발 부담','거주 환경']],
 ['자원이용 욕구',['진료 병원','정기진료','전화번호','종교활동','지역사회 자원']],
 ['주관적 욕구',['이용하기를 희망하는 복지용구','수급자 또는 보호자가 희망하는 욕구']],
 ['총평',['총평','수급자의 기능상태','서비스 제공방향']]
];
const NEEDS_SECTION_RE=/^\s*(?:([1-9]|10)\s*[.．]\s*)?(영양상태|구강상태|질병상태|신체상태|인지상태|의사소통|가족\s*및\s*환경상태|자원이용\s*욕구|주관적\s*욕구|총평)(?:\s*\([^)]*\))?\s*$/;
function needsSectionsByRows(doc){
 const result=NEEDS_SECTIONS.map(()=>[]);if(!doc)return result;
 const rows=doc.rows||[];
 let current=-1;
 // 엑셀에서 영역 헤더를 순서대로 읽는다. 경계가 불확실할 때도 행을 버리지 않는다.
 for(const row of rows){
   const header=row.cells.find(c=>NEEDS_SECTION_RE.test(c.text));
   if(header){const m=header.text.match(NEEDS_SECTION_RE),key=norm(m?.[2]||'');const idx=NEEDS_SECTIONS.findIndex(a=>norm(a[0])===key);if(idx>=0)current=idx;}
   if(current>=0)result[current].push(row);
 }
 // 헤더가 구조화되지 않은 엑셀은 항목명을 기준으로 행을 재배치한다.
 if(result.every(a=>!a.length))for(const row of rows){
   const label=row.cells.slice(0,4).map(c=>c.text).join(' ');
   const idx=NEEDS_SECTIONS.findIndex(([_,items])=>items.some(k=>label.includes(k)));
   if(idx>=0)result[idx].push(row);
 }
 return result;
}
function needsExtractLines(raw){return String(raw||'').split(/\r?\n/).map(t=>t.trim()).filter(Boolean);}
function needsStatementMarks(doc){
 const res=new Map();const review=needsCistReview();
 for(const item of review.items){res.set(item.text.replace(/\s/g,''),item);}
 return res;
}
function needsLineMarkup(raw,marks){
 return needsExtractLines(raw).map(line=>{
  const key=line.replace(/^[-•*]\s*/,'').replace(/\s/g,'');const hit=marks.get(key);
  const cls=hit?'need-ink-'+hit.status:'';
  const title=hit?` title="${esc(hit.message+' / '+hit.basis)}"`:'';
  return `<div class="need-raw-line ${cls}"${title}>${esc(line)}${hit?`<span class="need-tiny-mark">${hit.status==='red'?'불일치':hit.status==='green'?'확인':'확인 필요'}</span>`:''}</div>`;
 }).join('');
}
function needsIsChecked(t){return /^(?:☑|✓|✔|■|●|◉|체크|선택|Y|예)$/i.test(t.trim());}
function needsFormatValue(text,marks){
 let raw=String(text||'').trim();if(!raw)return '<span class="need-empty">—</span>';
 return needsLineMarkup(raw,marks);
}
function needsSectionRows(rows,sectionNo,marks){
 const all=[];const seen=new Set();
 for(const row of rows){
   const cells=row.cells.filter(c=>c.text&&!NEEDS_SECTION_RE.test(c.text));
   // 엑셀 표 머릿행 '구분 / 확인'은 평가 내용이 아닌 반복 헤더이므로 제외한다.
   if(cells.length===2&&norm(cells[0].text)==='구분'&&norm(cells[1].text)==='확인')continue;
   if(!cells.length)continue;
   // 입력 엑셀의 행 구성과 텍스트를 변경하지 않고 해당 행 셀에 보존.
   // 병합 셀 여부를 모를 때는 첫 유효 셀을 항목명으로 사용한다.
   const label=cells[0].text.trim();
   const rest=cells.slice(1);
   if(!label&&rest.length===0)continue;
   const unique=`${row.sheet}:${row.row}`;if(seen.has(unique))continue;seen.add(unique);
   let content='';
   if(rest.length){
    content=rest.map(c=>`<div class="need-val-cell">${needsFormatValue(c.text,marks)}<span class="need-cell-ref">${esc(row.sheet)}!${esc(c.addr)}</span></div>`).join('');
   }else if(label.includes('\n')||label.length>65){content=needsFormatValue(label,marks);}
   else content='<span class="need-empty">기재 내용 확인</span>';
   const isLong=label.includes('\n')||label.length>65;
   all.push(`<tr class="needs-source-row" id="needs-source-${sectionNo}-${row.row}"><th>${isLong?'판단근거':esc(label)}</th><td>${content}</td></tr>`);
 }
 return all.length?all.join(''):'<tr><td colspan="2" class="need-empty-row">원본에서 해당 영역의 값을 찾지 못했습니다. 엑셀 시트의 항목 구성을 확인해 주세요.</td></tr>';
}
function needsCistCallouts(secIndex,marks){
 if(secIndex!==4)return '';
 const review=needsCistReview();
 if(!review.items.length)return `<div class="needs-form-note">인지상태 판단근거 문구를 원본에서 확인하지 못했습니다. CIST 파일과 욕구사정 파일을 확인해 주세요.</div>`;
 const items=review.items.map(item=>`<div class="need-judgement ${'need-ink-'+item.status}"><span>- ${esc(item.text)}</span><small>${esc(item.basis)} · ${esc(item.message)}</small></div>`).join('');
 return `<div class="needs-original-judgement"><b>인지상태 판단근거 — CIST 교차 확인</b><div>${items}</div></div>`;
}
/* 케어포 욕구사정 원본의 실제 위치: ①·② / ③질병·③욕창+판단근거 / ④신체·⑤인지 / ⑥·⑦ / ⑧·⑨ / ⑩. */
function needsFormArticle(name,number,rows,marks,options={}){
 const side=Boolean(options.side),cls=['needs-form-area',side?'needs-form-side':'',options.wide?'needs-form-wide':''].filter(Boolean).join(' ');
 const id=side?'needs-area-2-ulcer':`needs-area-${number}`;
 const title=side?'욕창 · 질병상태 판단근거':`${number+1}. ${name}`;
 const note=rows.length?`${rows.length}개 원본 데이터 행`:'원본 항목 미추출';
 // 오른쪽 욕창 영역의 맨 첫 행 '욕창 / 단계 / 선택지'는 '단계 / 선택지'로 정돈한다.
 const displayed=side?rows.map(row=>{
   const c0=row.cells.find(c=>c.col===0);
   if(c0&&norm(c0.text)==='욕창')return {...row,cells:row.cells.filter(c=>c!==c0)};
   return row;
 }):rows;
 return `<article class="${cls}" id="${id}"><div class="needs-form-area-title"><strong>${esc(title)}</strong><span>${note}</span></div><table class="needs-source-table"><tbody>${needsSectionRows(displayed,number,marks)}</tbody></table>${side?'':needsCistCallouts(number,marks)}</article>`;
}
function needsDiseaseSplit(rows){
 // 원본 ③ 질병상태에서는 욕창 칸이 오른편에 있고, ④ 신체상태는 그다음 행의 왼쪽이다.
 const ulcer=rows.findIndex(row=>row.cells.some(c=>norm(c.text)==='욕창'));
 const judgement=rows.findIndex(row=>row.cells.some(c=>norm(c.text)==='판단근거'));
 const divider=ulcer>=0?ulcer:judgement;
 if(divider<0)return {main:rows,side:[]};
 return {main:rows.slice(0,divider),side:rows.slice(divider)};
}
function needsOriginalForm(){
 const doc=state.docs.needs,marks=needsStatementMarks(doc),sections=needsSectionsByRows(doc);
 const disease=needsDiseaseSplit(sections[2]);
 // ③ 옆의 오른쪽은 ④가 아닌 ③의 욕창/판단근거 영역으로 고정한다.
 const body=[
  needsFormArticle('영양상태',0,sections[0],marks),
  needsFormArticle('구강상태',1,sections[1],marks),
  needsFormArticle('질병상태',2,disease.main,marks),
  needsFormArticle('질병상태',2,disease.side,marks,{side:true}),
  needsFormArticle('신체상태',3,sections[3],marks),
  needsFormArticle('인지상태',4,sections[4],marks),
  needsFormArticle('의사소통',5,sections[5],marks),
  needsFormArticle('가족 및 환경상태',6,sections[6],marks),
  needsFormArticle('자원이용 욕구',7,sections[7],marks),
  needsFormArticle('주관적 욕구',8,sections[8],marks),
  needsFormArticle('총평',9,sections[9],marks,{wide:true})
 ].join('');
 const count=needsCistReview().items.reduce((a,i)=>(a[i.status]=(a[i.status]||0)+1,a),{red:0,blue:0,green:0});
 return `<section class="check-panel needs-form-panel"><div class="panel-top"><div><h2>욕구사정 평가지 · 원본 양식 보기</h2><p class="check-muted">${esc(doc?.fileName||'욕구사정 엑셀 파일을 등록해 주세요.')}</p></div><button class="ghost-btn" data-step="0">파일 변경</button></div><p class="check-muted">원본의 항목명·내용을 그대로 표에 배치합니다. <b class="need-ink-red">빨간 글씨는 모순</b>, <b class="need-ink-blue">파란 글씨는 확인 필요</b>이며 해당 문장만 강조합니다. 원본 엑셀의 체크 상태를 판독하지 못한 칸은 임의 선택하지 않습니다.</p><div class="needs-form-wrap"><nav class="needs-form-nav"><div class="needs-nav-intro">✳ 필수<br><small>작성 항목 확인</small></div>${NEEDS_SECTIONS.map(([name],i)=>`<a href="#needs-area-${i}" class="needs-nav-link">${i+1}. ${esc(name)}</a>`).join('')}<div class="needs-nav-count">인지 문구 검토<br><span class="need-ink-red">불일치 ${count.red}</span><br><span class="need-ink-blue">확인 ${count.blue}</span></div></nav><div class="needs-form-two-cols">${body}</div></div></section>`;
}

/* ⑥ 장기요양급여 제공계획서 원본 서식 + 계획-욕구사정 교차검증
   행/셀 원본을 유지하며 문구가 없는 자리에 내용을 만들어 넣지 않는다. */
const PLAN_SECTION_LABELS={
 '① 수급자':['성명','생년월일','장기요양등급','장기요양인정번호','장기요양 인정유효기간'],
 '② 동의자':['성명','수급자와의 관계','동의일'],
 '③ 장기요양기관':['장기요양기관명','장기요양기관기호'],
 '④ 급여제공 계획작성':['장기요양급여종류','계약일','계약기간','적용기간','작성일','통보일']
};
const PLAN_BENEFIT_RULES=[
 {key:'인지활동형',label:'인지활동형 프로그램 대체',trigger:/치매|인지저하/,benefits:/인지활동형\s*프로그램|인지기능\s*\(?활동\)?\s*프로그램/,source:'욕구사정 · 질병/인지상태',message:'인지 관련 급여가 있는지 확인. 인지기능프로그램을 대체하기로 한 경우 인지활동형 프로그램을 적용했는지 확인'},
 {key:'이동지원',label:'이동 시 보조기구 도움',trigger:/휠체어|워커|지팡이|보행.*도움|이동.*도움/,benefits:/이동\s*시.*보조기구|이동\s*도움|휠체어.*도움|보행.*도움/,source:'욕구사정 · 신체/주관적 욕구',message:'이동·보행 지원 관련 급여가 반영되어 있는지 확인'},
 {key:'복약지원',label:'정확한 복약도움',trigger:/약을\s*복용|복약.*도움|약물.*복용|처방.*약/,benefits:/정확한\s*복약|약복용\s*도움|투약\s*도움/,source:'욕구사정 · 질병/주관적 욕구',message:'복약 도움의 필요성과 실제 서비스 제공 여부 확인'},
 {key:'목욕지원',label:'몸씻기·목욕 도움',trigger:/목욕하기\s*[:：]?\s*(?:부분도움|완전도움)|목욕.*도움|씻.*도움/,benefits:/몸씻기\s*도움|목욕.*도움|세신.*도움/,source:'욕구사정 · 신체상태',message:'목욕 도움 필요 상태와 계획서 급여를 확인'},
 {key:'정서지원',label:'정서적 지원',trigger:/독거생활|독거|우울감|고립감/,benefits:/정서적\s*지원|말벗|위로|정서적\s*안정/,source:'욕구사정 · 가족/인지상태',message:'독거·정서상태가 계획서의 정서지원에 반영되었는지 확인'}
];
const PLAN_GOAL_CATEGORIES=[
 {benefit:/옷갈아|의복|착탈/,goal:/옷|의복|갈아입|착복/},
 {benefit:/세면|양치|치아|틀니|구강|씻기|머리감기|손발톱|외모|머리단장/,goal:/청결|세면|구강|위생|옷|몸|머리|손발톱|외모|일상생활/},
 {benefit:/이동|낙상|위험요소/,goal:/낙상|안전|이동|보행|위험/},
 {benefit:/복약|투약/,goal:/복약|약|증상|질병/},
 {benefit:/인지|작업치료|사회적응|가족대상/,goal:/인지|기능|사회|일상|가족|활동|프로그램/},
 {benefit:/송영/,goal:/송영|등하원|이동|안전/},
 {benefit:/운동|물리치료|기능훈련|동작훈련/,goal:/운동|근력|기능|관절|동작|보행|자세/}
];
function planFindRow(doc,re,from=0){return doc?.rows.find(r=>r.row>=from&&r.cells.some(c=>re.test(c.text)))||null;}
function planAt(row,col){return row?.cells.find(c=>c.col===col)?.text||'';}
function planColRange(row,lo,hi){return row?.cells.filter(c=>c.col>=lo&&c.col<=hi)||[];}
function planToModel(doc){
 const result={rows:[],opinion:'',opinionRef:'',target:'',headers:[],subject:{},person:doc?.person||'',fileName:doc?.fileName||''};
 if(!doc)return result;
 const rows=doc.rows;
 const benefitHeader=rows.find(r=>r.cells.some(c=>/장기요양\s*세부목표/.test(c.text))&&r.cells.some(c=>/장기요양\s*필요내용/.test(c.text)));
 if(!benefitHeader)return result;
 const headers=benefitHeader.cells;
 const goalCol=headers.find(c=>/세부목표/.test(c.text))?.col??2;
 const benefitCol=headers.find(c=>/필요내용/.test(c.text))?.col??7;
 const contentCol=headers.find(c=>/세부\s*제공내용/.test(c.text))?.col??9;
 const countCol=headers.find(c=>/횟수/.test(c.text))?.col??13;
 const minCol=headers.find(c=>/시간/.test(c.text))?.col??15;
 const writerCol=headers.find(c=>/작성자/.test(c.text))?.col??17;
 const headerRow=benefitHeader.row;
 const opinionRow=rows.find(r=>r.row>headerRow&&r.cells.some(c=>/^종합의견\s*$/.test(c.text)));
 const sectionEnd=opinionRow?.row??rows.length+1;
 let lastGoal='',lastArea='';
 for(const r of rows){
  if(r.row<=headerRow||r.row>=sectionEnd)continue;
  const benefit=r.cells.find(c=>c.col===benefitCol)?.text||'';
  if(!benefit||/필요내용|세부\s*제공내용/.test(benefit))continue;
  const gotGoal=planAt(r,goalCol),gotArea=planAt(r,1);
  if(gotGoal)lastGoal=gotGoal;
  if(gotArea&&!/^⑤/.test(gotArea))lastArea=gotArea.replace(/\s+/g,' ').trim();
  const content=planAt(r,contentCol),frequency=planAt(r,countCol),minutes=planAt(r,minCol),writer=planAt(r,writerCol);
  result.rows.push({id:'plan-'+r.row,sourceRow:r.row,sheet:r.sheet,area:lastArea,goal:lastGoal,newGoal:!!gotGoal,benefit,content,frequency,minutes,writer,ref:`${r.sheet}!${r.cells.find(c=>c.col===benefitCol)?.addr||r.row}`,goalRef:`${r.sheet}!${r.cells.find(c=>c.col===goalCol)?.addr||r.row}`});
 }
 const goalHeader=rows.find(r=>r.row<headerRow&&r.cells.some(c=>/^목표$/.test(c.text)));
 result.target=goalHeader?.cells.find(c=>c.col>1)?.text||'';
 if(opinionRow){
  const c=opinionRow.cells.find(c=>c.text.includes('개인별장기요양이용계획서')||c.text.length>40)||opinionRow.cells.find(c=>c.col>=1);
  result.opinion=c?.text||'';result.opinionRef=c?`${opinionRow.sheet}!${c.addr}`:'';
 }
 result.headers=rows.filter(r=>r.row<headerRow&&r.row>=5);
 result.meta=doc;
 return result;
}
function planNeedsValue(label){
 const doc=state.docs.needs;if(!doc)return [];
 const group=needsSectionsByRows(doc);
 const ix=label==='disease'?2:label==='physical'?3:label==='oral'?1:label==='cognition'?4:label==='family'?6:0;
 return (group[ix]||[]).flatMap(r=>r.cells.map(c=>({text:c.text,ref:`${r.sheet}!${c.addr}`})));
}
const PLAN_ADL_LINKS=[
 {name:'옷 벗고 입기',benefit:/옷갈아|옷\s*갈아입|착의|탈의/},
 {name:'세수하기',benefit:/세면|세수/},
 {name:'양치질하기',benefit:/양치|틀니|구강/},
 {name:'식사하기',benefit:/식사\s*도움|식사\s*보조/},
 {name:'목욕하기',benefit:/몸씻기|목욕|세신/},
 {name:'체위변경 하기',benefit:/체위변경|자세변경/},
 {name:'일어나 앉기',benefit:/일어나\s*앉기\s*도움|기본동작\s*훈련/},
 {name:'옮겨 앉기',benefit:/옮겨\s*앉기|이동\s*도움|기본동작\s*훈련/},
 {name:'화장실 사용하기',benefit:/화장실\s*이용|배설\s*도움/},
 {name:'몸단장하기',benefit:/몸단장|외모관리|머리단장/}
];
function planAdlCrosscheck(model){
 const needs=state.docs.needs;if(!needs)return [];
 const section=needsSectionsByRows(needs)[3]||[];
 return PLAN_ADL_LINKS.flatMap(link=>{
  const row=section.find(r=>r.cells.some(c=>norm(c.text)===norm(link.name)));
  if(!row)return [];
  const raw=row.cells.filter(c=>c.col>0).map(c=>c.text).join(' ');
  const selected=raw.match(/[●◉☑■✓✔]\s*(완전자립|부분도움|완전도움)/)?.[1];
  if(!selected)return [{key:'adl-'+link.name,status:'blue',title:link.name+' · 급여',reason:'원본 선택 표시 확인 필요',original:raw.slice(0,120),current:'',ref:row.sheet+'!'+row.cells[0].addr,source:'욕구사정 ↔ 급여'}];
  if(selected==='완전자립')return [];
  const matched=model.rows.filter(r=>link.benefit.test(r.benefit));
  return [{key:'adl-'+link.name,status:matched.length?'green':'blue',title:link.name+' · 급여',reason:matched.length?'도움 상태에 관련된 급여가 기재되어 있음':'도움이 필요한 상태이나 직접 대응하는 급여 항목을 찾지 못함',original:`${link.name}: ${selected}`,current:matched.length?matched.map(r=>r.benefit).slice(0,3).join(', '):'대응 급여 미검색',ref:row.sheet+'!'+row.cells.find(c=>c.col>0)?.addr,source:'욕구사정 · 신체상태'}];
 });
}
function planEvidenceLines(entry,doc,model){
 const all=[];
 if(!doc)return all;
 const ben=model.rows.map(r=>r.benefit).join('\n');
 const targets=[...planNeedsValue('disease'),...planNeedsValue('physical'),...planNeedsValue('family'),...planNeedsValue('oral'),...planNeedsValue('cognition')];
 for(const rule of PLAN_BENEFIT_RULES){
  const evidence=targets.filter(x=>rule.trigger.test(x.text)&&x.text.length<1600).slice(0,2);
  if(!evidence.length)continue;
  const present=rule.benefits.test(ben);
  all.push({key:'need-'+rule.key,status:present?'green':'blue',title:rule.label,reason:present?'관련 급여 기재 확인':'욕구사정에는 관련 내용이 있으나 계획서에서 대응 급여를 찾지 못함',original:evidence[0].text.slice(0,180),current:present?model.rows.filter(r=>rule.benefits.test(r.benefit)).map(r=>r.benefit).slice(0,2).join(', '):'계획서 대응 항목 미검색',ref:evidence[0].ref,source:'욕구사정 ↔ 급여'});
 }
 // 개인의 독립성·도움 정도를 단순 키워드로 오류 확정하지 않는다.
 const denture=planNeedsValue('oral').filter(x=>/완전\s*틀니/.test(x.text));
 if(denture.length){
  const dentureBenefit=model.rows.filter(r=>/틀니관리/.test(r.benefit));
  const unsuitable=model.rows.filter(r=>/양치(?:질)?\s*지시\s*(?:및|·|와)?\s*지켜보기/.test(r.benefit));
  if(unsuitable.length||!dentureBenefit.length)all.push({key:'dentures',status:'blue',title:'완전틀니 · 양치 급여',reason:'완전틀니인 경우 틀니관리만 적용하는 센터 기준과 실제 급여를 확인',original:denture[0].text.slice(0,160),current:model.rows.filter(r=>/양치|틀니/.test(r.benefit)).map(r=>r.benefit).join(', ')||'관련 급여 없음',ref:denture[0].ref,source:'욕구사정 · 구강상태'});
 }
 return all;
}
function planOpinionParts(opinion){
 const full=String(opinion||'').replace(/\r/g,'\n');
 const lines=full.split(/\n/).map(s=>s.trim()).filter(Boolean);
 let section='기타';
 return lines.map(line=>{
  const m=line.match(/(?:^[-*]?\s*)(추가한\s*급여|대체한\s*급여|제외한\s*급여|수급자\s*기능상태|서비스\s*제공방향|개인별장기요양이용계획서와\s*다른\s*내용)/);
  if(m&&line.length<65)section=m[1].replace(/\s/g,'');
  return {text:line,section,heading:!!m&&line.length<65};
 });
}
function planOpinionValidation(model){
 const results=[];
 if(!state.docs.plan)return results;
 if(!model.rows.length){results.push({key:'structure',status:'blue',title:'급여 세부내용 표',reason:'장기요양 세부목표 / 장기요양 필요내용 표 구조를 찾지 못함',original:'',current:'',ref:'계획서 시트',source:'원본'});return results;}
 const allBenefits=model.rows.map(r=>norm(r.benefit));
 const opinion=String(model.opinion||'');
 if(!opinion.trim()){results.push({key:'opinion-empty',status:'red',title:'종합의견 미기재',reason:'계획서에서 종합의견 문구를 확인할 수 없음',original:'',current:'미기재',ref:model.opinionRef||'계획서 ⑥ 종합의견',source:'계획서'});return results;}
 for(const r of model.rows){
  if(!r.goal.trim())results.push({key:r.id+'-goal-empty',row:r.id,status:'red',title:`${r.benefit} · 세부목표`,reason:'연결되는 세부목표가 없음',original:r.benefit,current:'세부목표 미기재',ref:r.goalRef,source:'계획서'});
  else{
   const rule=PLAN_GOAL_CATEGORIES.find(x=>x.benefit.test(r.benefit));
   if(rule&&!rule.goal.test(r.goal))results.push({key:r.id+'-goal-topic',row:r.id,status:'blue',title:`${r.benefit} · 세부목표`,reason:'급여항목과 세부목표의 관련성을 확인',original:r.benefit,current:r.goal.slice(0,200),ref:r.goalRef,source:'계획서'});
  }
  if(!r.content.trim())results.push({key:r.id+'-content',row:r.id,status:'blue',title:`${r.benefit} · 세부 제공내용`,reason:'세부 제공내용을 확인할 수 없음',original:r.benefit,current:'세부 제공내용 미기재',ref:r.ref,source:'계획서'});
 }
 const parts=planOpinionParts(opinion);
 // 추가한 급여로 서술한 행이 현재 제공급여에 있는지 확인 (문구가 애매하면 확인 필요만 표시).
 for(const l of parts){
  if(l.heading||l.section!=='추가한급여')continue;
  const m=l.text.match(/^[-•]?\s*(.{4,75}?)\s*(?:은|는)\s+.{4,}?(?:추가|급여)/);
  if(!m)continue;
  const name=m[1].trim().replace(/^[-•]\s*/,'');
  if(!allBenefits.some(x=>norm(name)===x||x.includes(norm(name))||norm(name).includes(x)))
   results.push({key:'op-added-'+results.length,status:'blue',title:'종합의견 · 추가한 급여',reason:'추가한 급여로 작성된 항목명이 현재 계획서 급여명과 일치하는지 확인',original:l.text.slice(0,220),current:model.rows.map(r=>r.benefit).slice(0,6).join(', ')+' 외',ref:model.opinionRef,source:'종합의견 ↔ 급여'});
 }
 // '대체/추가/제외' 섹션에 명시된 급여와 실제 제공급여가 충돌하는지 확인 (정규 표현식이 아닌 원문 일치).
 for(const l of parts){
  if(l.heading)continue;
  const words=[...new Set(model.rows.map(r=>r.benefit).filter(v=>v.length>=4&&l.text.includes(v)))];
  if(/제외한급여/.test(l.section)&&words.length){
   for(const w of words)results.push({key:'excluded-'+w,status:'red',title:`제외한 급여 · ${w}`,reason:'종합의견에는 제외로 기재했지만 현재 급여 항목에 존재함',original:l.text.slice(0,250),current:w,ref:model.opinionRef,source:'종합의견 ↔ 급여'});
  }
 }
 if(/인지기능프로그램/.test(model.rows.map(r=>r.benefit).join('\n'))&&/인지활동형\s*프로그램/.test(opinion)&&/대체/.test(opinion))results.push({key:'cognitive-replace',status:'blue',title:'인지기능프로그램 대체',reason:'종합의견에는 인지활동형 프로그램 대체를 기재했으나 현재 급여에 기존 명칭이 있음',original:'인지활동형 프로그램으로 대체',current:'인지기능프로그램',ref:model.opinionRef,source:'종합의견 ↔ 급여'});

 return results;
}
function planAllReasons(){
 const model=planToModel(state.docs.plan);
 return [...planOpinionValidation(model),...planAdlCrosscheck(model),...planEvidenceLines('plan',state.docs.needs,model)];
}
function planMarkStatus(row,reasons){
 const matching=reasons.filter(r=>r.row===row.id);
 return matching.some(r=>r.status==='red')?'red':matching.some(r=>r.status==='blue')?'blue':'green';
}
function planCell(text,cls='',ref=''){
 return `<td class="${cls}" ${ref?`title="${esc(ref)}"`:''}>${text?esc(text):'<span class="plan-blank">—</span>'}</td>`;
}
function planMetaTable(model,lo,hi,title){
 const source=model.headers.filter(r=>r.row>=lo&&r.row<=hi);
 const vals=[];
 for(const r of source){
  const cells=r.cells.filter(c=>c.col>0&&c.col<=17);
  for(let i=0;i<cells.length;i++){
   const c=cells[i];const label=c.text.replace(/\s+/g,' ').trim();
   const next=cells[i+1];
   if(!label||!next)continue;
   if(/^(성명|전화번호|생년월일|장기요양등급|장기요양인정번호|장기요양기관명|장기요양기관기호|인정유효기간|개인별장기요양이용계획서\s*번호|수급자와의\s*관계|동의일)$/.test(label)||/장기요양\s*인정유효기간/.test(label)){
    vals.push([label,next.text,`${r.sheet}!${next.addr}`]);i++;
   }
  }
 }
 if(lo===17){
  const hr=source.find(r=>r.row===17),vr=source.find(r=>r.row===18);
  if(hr&&vr)for(const h of hr.cells){
   if(h.col===0)continue;
   const value=vr.cells.find(c=>c.col===h.col);if(value&&h.text.trim())vals.push([h.text.replace(/\s+/g,' ').trim(),value.text,`${vr.sheet}!${value.addr}`]);
  }
 }
 if(lo===15){const row=source.find(r=>r.row===15);if(row){for(const [label,col] of [['장기요양기관명',4],['장기요양기관기호',11]]){const v=row.cells.find(c=>c.col===col);if(v&&!vals.some(x=>x[0]===label))vals.push([label,v.text,`${row.sheet}!${v.addr}`]);}}}
 const cells=vals.map(([label,value,ref])=>`<tr><th>${esc(label)}</th><td title="${esc(ref)}">${esc(value)}</td></tr>`).join('');
 return `<div class="plan-meta-block"><h4>${esc(title)}</h4><table class="plan-original-meta"><tbody>${cells||'<tr><td>원본 정보가 추출되지 않았습니다.</td></tr>'}</tbody></table></div>`;
}
function planBaseMeta(model){return [planMetaTable(model,7,10,'① 수급자'),planMetaTable(model,12,13,'② 동의자'),planMetaTable(model,15,15,'③ 장기요양기관'),planMetaTable(model,17,18,'④ 급여제공 계획작성')].join('');}

function planOriginalForm(){
 const doc=state.docs.plan,model=planToModel(doc),reasons=doc?planAllReasons():[],issues=reasons.filter(r=>r.status!=='green');
 const byId=id=>reasons.filter(r=>r.row===id);
 const rows=model.rows.map(r=>{
  const flags=byId(r.id),status=planMarkStatus(r,reasons),title=flags.map(x=>x.reason).join(' / '),gStatus=flags.some(f=>/세부목표/.test(f.title))?status:'';
  return `<tr id="${r.id}" class="plan-benefit-row ${flags.some(f=>f.status==='red')?'plan-problem':''}" title="${esc(title)}">
    <td class="plan-area">${esc(r.area)}</td><td class="plan-goal ${gStatus?'plan-ink-'+gStatus:''}">${esc(r.goal)||'—'}</td>
    <td class="plan-benefit ${status==='red'?'plan-ink-red':status==='blue'?'plan-ink-blue':''}">${esc(r.benefit)}${flags.length?`<small class="plan-issue-mark">확인 ${flags.length}</small>`:''}</td>
    <td>${esc(r.content)||'—'}</td><td class="plan-nowrap">${esc(r.frequency)||'—'}</td><td class="plan-nowrap">${esc(r.minutes)||'—'}</td><td class="plan-nowrap">${esc(r.writer)||'—'}</td></tr>`;
 }).join('');
 const opLines=planOpinionParts(model.opinion);
 const renderOpinion=opLines.length?opLines.map((l,i)=>{
  const flagged=reasons.filter(r=>r.source?.includes('종합의견')&&r.original&&l.text.includes(r.original.slice(0,30)));
  const colour=flagged.some(x=>x.status==='red')?'red':flagged.some(x=>x.status==='blue')?'blue':'';
  return `<div class="plan-opinion-line ${colour?'plan-ink-'+colour:''} ${l.heading?'plan-opinion-heading':''}" title="${esc(flagged.map(x=>x.reason).join(' / '))}">${esc(l.text)}</div>`;
 }).join(''):'<span class="plan-ink-red">종합의견 내용을 찾지 못함</span>';
 const reasonTable=reasons.length?reasons.map(x=>`<tr class="reason-${x.status}"><td>${labelStatus(x.status)}</td><td>${esc(x.title)}</td><td>${esc(x.original||'—')}</td><td>${esc(x.current||'—')}</td><td>${esc(x.reason)}</td><td class="plan-source">${esc(x.ref||'—')}</td></tr>`).join(''):'<tr><td colspan="6">자동 비교에서 확인 대상이 추출되지 않았습니다. 실제 급여 제공 적정성은 원본을 확인하세요.</td></tr>';
 return `<section class="check-panel plan-original-panel" id="panel-plan">
  <div class="panel-top"><div><h2>장기요양급여 제공계획서 · 원본 양식</h2><p class="check-muted">${esc(doc?.fileName||'장기요양급여 제공계획서 파일을 먼저 등록해 주세요.')}</p></div><button class="ghost-btn" data-step="0">파일 변경</button></div>
  <div class="plan-meta-cards"><div><small>수급자</small><b>${esc(doc?.person||'미등록')}</b></div><div><small>작성일</small><b>${esc(showDate(doc)||'미추출')}</b></div><div><small>제공 급여항목</small><b>${model.rows.length}건</b></div><div><small>검증 참고사항</small><b>${issues.length}건</b></div></div>
  <p class="check-muted">원본 급여·세부목표·종합의견 문구를 같은 영역에 표시합니다. <b class="plan-ink-red">빨간 글씨=명확한 모순</b> · <b class="plan-ink-blue">파란 글씨=확인 필요</b>. 초록색은 확인한 값에만 적용합니다.</p>
  <div class="plan-nav"><a href="#plan-general">①~④ 기본정보</a><a href="#plan-goals">⑤ 세부목표·급여</a><a href="#plan-opinion">⑥ 종합의견</a><a href="#plan-review">검증 사유 ${issues.length}건</a></div>
  <div class="plan-paper"><div class="plan-paper-banner">장기요양급여 제공 계획서 (주·야간보호)</div>
  <section id="plan-general"><div class="plan-meta-grid">${planBaseMeta(model)}</div></section>
  <section id="plan-goals"><h3>⑤ 급여 제공 계획 내용</h3><div class="plan-target"><strong>목표</strong><span>${esc(model.target||'원본 목표 미추출')}</span></div>
   <div class="plan-paper-scroll"><table class="plan-original-table"><thead><tr><th>장기요양<br>필요영역</th><th>장기요양<br>세부목표</th><th>장기요양<br>필요내용(급여항목)</th><th>세부 제공내용</th><th>횟수</th><th>시간(분)</th><th>작성자</th></tr></thead><tbody>${rows||'<tr><td colspan="7">계획서 급여 항목을 찾지 못했습니다. 1단계에서 해당 엑셀 파일을 등록했는지 확인하세요.</td></tr>'}</tbody></table></div>
  </section><section id="plan-opinion"><h3>⑥ 종합의견</h3><div class="plan-opinion-box">${renderOpinion}</div><small class="check-muted">원본 위치: ${esc(model.opinionRef||'미추출')}</small></section></div>
  <section id="plan-review" class="plan-review"><h3>급여·세부목표·종합의견 교차 검증</h3><p class="check-muted">급여 적정성은 욕구사정의 실제 상태와 비교하며, 자동 검색만으로 급여의 추가·삭제를 확정하지 않습니다. 파란 항목은 담당자 확인 후 수정 여부를 결정해 주세요.</p>
   <div class="assessment-scroll"><table class="check-result-table"><thead><tr><th>판정</th><th>평가항목</th><th>비교 서류의 원문</th><th>현재 계획서</th><th>차이·확인 사항</th><th>엑셀 위치</th></tr></thead><tbody>${reasonTable}</tbody></table></div>
   <div class="reason-note-wrap"><label for="note-plan">급여제공계획서 확인 사유 및 수정 메모</label><textarea id="note-plan" data-note="plan">${esc(state.notes.plan||'')}</textarea></div></section>
 </section>`;
}

function simpleDoc(kind,title){const doc=state.docs[kind],lines=doc?.rows||[],terms=[['낙상',/낙상/],['욕창',/욕창/],['인지',/인지|치매/],['보행',/보행|이동/],['식사',/식사/],['목욕',/목욕/],['복약',/복약|투약|약복용/],['배설',/배변|배뇨|기저귀/]];const reasons=docKeyIssues(kind);return `<section class="check-panel"><div class="panel-top"><div><h2>${title}</h2><p class="check-muted">${doc?esc(doc.fileName):'엑셀 파일이 아직 등록되지 않았습니다.'}</p></div><button class="ghost-btn" data-step="0">파일 변경</button></div><div class="summary-meta"><div><b>수급자</b><strong>${esc(doc?.person||'미확인')}</strong></div><div><b>작성일</b><strong>${esc(showDate(doc)||'미추출')}</strong></div><div><b>엑셀 시트</b><strong>${doc?.sheets.length||0}개</strong></div><div><b>읽은 데이터 행</b><strong>${lines.length}개</strong></div></div><h3>서류별 주요 기록 검색</h3><div class="doc-keywords">${terms.map(([title,re])=>{const hits=lines.filter(l=>re.test(l.text)).slice(0,2);return `<div class="keyword-item"><b>${title}</b><span class="doc-badge">${hits.length?'관련 내용 있음':'확인 필요'}</span></div>`}).join('')}</div><p class="check-muted" style="margin-top:12px">표현이 검색되지 않는 것만으로 오류로 단정하지 않습니다. 서로 다른 서류에 반드시 동일하게 기재할 필요가 없는 항목도 있습니다.</p>${kind==='needs'?renderNeedsCist():''}${renderSimpleReasons(kind,reasons)}</section>`;}
function allReasons(){return [...['fall','sore'].flatMap(kind=>assessmentReasons(kind).map(r=>({doc:TYPE.find(x=>x[0]===kind)[1],...r}))),...docKeyIssues('needs').map(r=>({doc:'욕구사정 평가지',key:'',...r})),...planAllReasons().map(r=>({doc:'장기요양급여 제공계획서',key:r.key||'',...r})),...needsCistReview().items.map((r,i)=>({doc:'욕구사정 · 인지상태',status:r.status,title:`판단근거 ${i+1}`,reason:`${r.text} / ${r.message} / ${r.basis}`,ref:r.ref,key:''}))];}
function crossMeta(){const docs=Object.values(state.docs),arr=[];const names=[...new Set(docs.map(d=>norm(d.person)).filter(Boolean))];if(names.length>1)arr.push({status:'red',doc:'공통',title:'서류의 수급자명이 서로 다름',reason:docs.map(d=>`${d.name}: ${d.person||'미확인'}`).join(' / '),ref:'각 파일명'});else if(docs.length>1&&names.length===1)arr.push({status:'green',doc:'공통',title:'파일명 수급자명 일치',reason:`${docs.length}개 업로드 파일명에서 ${docs[0]?.person||''} 확인.`,ref:'각 파일명'});
const dates=docs.map(d=>({name:d.name,date:showDate(d)})).filter(d=>d.date);if(new Set(dates.map(d=>d.date)).size>1)arr.push({status:'blue',doc:'공통',title:'작성·평가일 확인',reason:'서류별 날짜가 다릅니다. 재사정·재평가일에 따라 정상일 수 있으므로 일정과 적용기간을 확인하세요.',ref:dates.map(d=>`${d.name} ${d.date}`).join(' / ')});return arr;}
function statsHTML(all){const n={red:0,blue:0,green:0};all.forEach(x=>n[x.status]++);return `<div class="check-stats"><div><small>업로드한 서류</small><b>${Object.keys(state.docs).length} / 5</b></div><div><small>불일치</small><b style="color:#b91c1c">${n.red}</b></div><div><small>수정·확인 필요</small><b style="color:#2563eb">${n.blue}</b></div><div><small>선택값 확인</small><b style="color:#15803d">${n.green}</b></div></div>`;}
function summary(){const results=[...crossMeta(),...allReasons()];return `<section class="check-panel"><div class="panel-top"><div><h2>종합 검증 결과</h2><p class="check-muted">각 평가표 바로 아래의 사유를 모아서 보여줍니다. 수정이 필요한 원본 파일을 확인한 뒤 검토 내용을 기록하세요.</p></div><button type="button" class="check-btn" id="downloadCSV">검증 결과 CSV 다운로드</button></div>${statsHTML(results)}<div style="overflow-x:auto"><table class="check-result-table"><thead><tr><th>판정</th><th>서류</th><th>항목</th><th>원본 점수·기준 선택지</th><th>화면 선택</th><th>검증 사유</th><th>원본 셀</th></tr></thead><tbody>${results.map(r=>`<tr class="reason-${r.status}"><td>${labelStatus(r.status)}</td><td>${esc(r.doc)}</td><td>${esc(r.title)}</td><td>${esc(r.original||'—')}</td><td>${esc(r.current||'—')}</td><td>${esc(r.reason)}</td><td>${esc(r.ref)}</td></tr>`).join('')}</tbody></table></div><div class="download-line"><span class="check-muted">※ 원본과 자동 추출이 다른 경우 실제 평가기록을 우선하여 확인하세요. 파란색은 자동으로 오류 확정한 항목이 아닙니다.</span></div></section>`;}
function uploads(){return `<section class="check-panel"><div class="panel-top"><div><h2>① 평가서류 업로드</h2><p class="check-muted">서류 5종을 각각 업로드합니다. 파일 분석은 현재 브라우저에서만 이루어지며 서버에 전송하지 않습니다.</p></div><button class="ghost-btn" id="resetAll">전체 초기화</button></div><div class="upload-grid">${TYPE.map(([kind,title],i)=>{const doc=state.docs[kind],error=state.errors[kind];return `<label class="upload-card ${doc?'upload-ok':error?'upload-error':''}"><b>${i+1}. ${title}</b><input type="file" accept=".xls,.xlsx" data-upload="${kind}" aria-label="${title} 업로드"><span class="file-state">${doc?'✓ '+esc(doc.fileName):error?'⚠ '+esc(error):'파일을 선택해 주세요.'}</span></label>`;}).join('')}</div><p class="check-muted" style="margin-top:15px">.xls / .xlsx 지원 · 평가표의 점수를 자동 추출하지 못한 항목은 파란색으로 표시하고 담당자가 직접 확인하도록 했습니다.</p><div class="button-row"><button type="button" class="check-btn" data-step="1">낙상 평가표 확인</button><button type="button" class="ghost-btn" data-step="6">종합 결과 바로 보기</button></div></section>`;}
function currentBody(){switch(state.step){case 0:return uploads();case 1:return tableFall();case 2:return tableSore();case 3:return cistReferenceOnly();case 4:return needsOriginalForm();case 5:return planOriginalForm();default:return summary();}}
function render(){ $('checkSteps').innerHTML=STEPS.map((name,i)=>{const key=({1:'fall',2:'sore',3:'cog',4:'needs',5:'plan'})[i];const doc=key?state.docs[key]:null;return `<button type="button" data-step="${i}" class="check-step ${state.step===i?'active':''}" ${state.step===i?'aria-current="step"':''}><span class="n">${i+1}</span><span class="name">${name}${doc?'<span class="mini" style="display:block">파일 등록됨</span>':''}</span></button>`}).join('');$('stepBody').innerHTML=currentBody();$('stepPosition').textContent=`${state.step+1} / ${STEPS.length}단계`;$('prevStep').disabled=state.step===0;$('nextStep').disabled=state.step===STEPS.length-1;$('nextStep').textContent=state.step===5?'종합 결과 보기':'다음 단계';}
function goStep(n){if(!Number.isInteger(n)||n<0||n>=STEPS.length)return;state.step=n;render();const pane=$('checkSteps');if(pane)pane.querySelector('.active')?.scrollIntoView({inline:'nearest',block:'nearest'});$('stepBody')?.scrollIntoView({behavior:'smooth',block:'start'});}
function setScore(kind,id,score){const list=kind==='fall'?FALL:kind==='sore'?SORE:COG;const row=list.find(x=>x.id===id);if(!row)return;const max=kind==='cog'?row.max:kind==='fall'?4:4;if(score<0||score>max)return;if(kind==='fall'&&row.values[4-score]==null)return;if(kind==='sore'&&!row.values[score-1])return;state.chosen[kind][id]={score,confirmed:true};render();}
function downloadCsv(){const arr=[...crossMeta(),...allReasons()];const rows=[['판정','서류','평가항목','원본 점수·해당 선택지','화면 선택','검증사유','원본 셀'],...arr.map(r=>[tagText(r.status),r.doc,r.title,r.original||'',r.current||'',r.reason,r.ref]),['', '', '검토메모', '', '', '', ''],...Object.entries(state.notes).filter(([k,v])=>v.trim()).map(([k,v])=>['메모',TYPE.find(x=>x[0]===k)?.[1]||k,'담당자 기록','','',v,''])];const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='한마음_평가서류_검증사유.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);}
document.addEventListener('click',e=>{const el=e.target.closest('[data-step], [data-choose], [data-focus], #resetAll, #prevStep, #nextStep, #downloadCSV');if(!el)return;if(el.dataset.step!=null){goStep(+el.dataset.step);return;}if(el.dataset.choose){const [k,id,s]=el.dataset.choose.split(':');setScore(k,id,+s);return;}if(el.dataset.focus){const [k,id]=el.dataset.focus.split(':');if(id==='file'){goStep(0);return;}const tr=$(`row-${k}-${id}`);if(tr){tr.scrollIntoView({behavior:'smooth',block:'center'});tr.style.outline='3px solid #2674ed';setTimeout(()=>tr.style.outline='',1600);}return;}if(el.id==='resetAll'){if(!confirm('업로드 파일과 선택값, 메모를 모두 초기화할까요?'))return;state.docs={};state.errors={};state.chosen={fall:{},sore:{},cog:{}};state.cogDetail={};state.wheelchairChecked=false;state.notes={fall:'',sore:'',cog:'',needs:'',plan:''};render();return;}if(el.id==='prevStep')goStep(state.step-1);else if(el.id==='nextStep')goStep(state.step+1);else if(el.id==='downloadCSV')downloadCsv();});
document.addEventListener('change',async e=>{if(e.target.id==='wheelchairConfirm'){state.wheelchairChecked=e.target.checked;render();return;}if(e.target.dataset.upload){const kind=e.target.dataset.upload,f=e.target.files[0];if(!f)return;const st=e.target.nextElementSibling;if(st)st.textContent='파일 분석 중…';try{await importFile(kind,f);state.errors[kind]=null;}catch(error){delete state.docs[kind];state.errors[kind]=error.message;}render();return;}if(e.target.dataset.cogItem){const id=e.target.dataset.cogItem;if(e.target.value===''){delete state.cogDetail[id];const domain=COG_DETAILS.find(d=>d.id===id)?.domain;if(domain)delete state.chosen.cog[domain];render();return;}setDetailScore(id,Number(e.target.value));return;}if(e.target.dataset.cog){const id=e.target.dataset.cog;if(e.target.value===''){delete state.chosen.cog[id];render();return;}setScore('cog',id,Number(e.target.value));}});
document.addEventListener('input',e=>{if(e.target.dataset.note){state.notes[e.target.dataset.note]=e.target.value;}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const td=e.target.closest('td[data-choose]');if(td){e.preventDefault();td.click();}}});
render();
})();
