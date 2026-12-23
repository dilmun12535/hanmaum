(()=>{'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFKC').replace(/[\s·ㆍ.,()\-]/g,'').toLowerCase();
const catalog=window.BENEFIT_CATALOG||[];
let drafts={},draftId='',step=0,mappings=[],templates={},frequencyDefaults={},frequencyOrder=[],admin=false,saveTimer;
const empty=()=>({title:'새 계획서',recommended:[],extra:[],provided:[],frequencies:{},goals:{},decisions:{},fee:{},commonReason:'',diseases:'',opinion:'',fileName:'',recommendedFileName:''});
const current=()=>drafts[draftId];const all=()=>[...catalog,...(current()?.extra||[])];
const storageKey=()=> 'hanmaum-benefit-wizard-local-v2';
function persist(){if(!current())return;try{localStorage.setItem(storageKey(),JSON.stringify({drafts,draftId}));$('draftStatus').textContent='이 브라우저에 임시 저장됨';}catch(e){$('draftStatus').textContent='임시 저장 실패: '+e.message;}}
function scheduleSave(){clearTimeout(saveTimer);$('draftStatus').textContent='임시 저장 중…';saveTimer=setTimeout(persist,180)}
function makeDraft(){const id='draft-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);drafts[id]=empty();draftId=id;step=0;render();persist()}
function loadLocalDrafts(){
 drafts={};draftId='';
 try{const raw=JSON.parse(localStorage.getItem(storageKey())||'{}');
  if(raw.drafts&&typeof raw.drafts==='object'&&!Array.isArray(raw.drafts))drafts=raw.drafts;
  if(raw.draftId&&drafts[raw.draftId])draftId=raw.draftId;
 }catch(e){console.warn('임시 계획서 복원 실패',e)}
 if(!draftId){draftId=Object.keys(drafts)[0]||'';}
 if(!draftId)makeDraft();else render();
 $('draftStatus').textContent='이 PC의 브라우저에 임시 저장됨';
}
function options(){const d=current();if(!d)return;const sel=$('draftPicker');sel.innerHTML=Object.entries(drafts).map(([id,v])=>`<option value="${esc(id)}" ${id===draftId?'selected':''}>${esc(v.title||'새 계획서')}</option>`).join('');$('draftTitle').value=d.title||'';}
function stepRender(){if(step===4)diseaseRender();if(step===5)goalRender();if(step===6)diffRender();document.querySelectorAll('[data-panel]').forEach(el=>el.hidden=Number(el.dataset.panel)!==step);document.querySelectorAll('[data-step]').forEach(b=>{b.classList.toggle('active',Number(b.dataset.step)===step);b.setAttribute('aria-current',Number(b.dataset.step)===step?'step':'false')});$('prevStep').disabled=step===0;$('nextStep').textContent=step===6?'작성 완료':'다음 단계 →';$('stepIndicator').textContent=(step+1)+' / 7';}
function render(){const d=current();if(!d)return;options();basicRender();stepRender();leftRender();rightRender();frequencyRender();goalRender();diffRender();feeRender();$('opinion').value=d.opinion||'';$('fileStatus').textContent=d.recommendedFileName?`${d.recommendedFileName} · 권장 급여 ${d.recommended.length}개 (현재 선택)`:'업로드된 파일이 없습니다.';}
// 개인별장기요양이용계획서 인쇄본의 '장기요양필요영역' 순서.
// 엑셀 원본에 없는 방문요양/방문목욕 급여도 영역 안의 제자리에서 표시한다.
const PAPER_AREA_ORDER=[
 '신체활동지원','인지활동지원','정서지원','일상생활지원·환경관리',
 '개인활동지원','지역자원연계','전문목욕','건강관리',
 '간호처치','기능회복훈련','응급지원','생활 및 환경관리','기타'
];
const paperCatalogIndex=new Map(catalog.map((c,i)=>[norm(c.name),i]));
const paperCatalogByName=new Map(catalog.map(c=>[norm(c.name),c]));
const PAPER_GROUPS={
 '신체활동지원':new Set([
  '옷갈아입기','세면하기','양치하기','몸씻기','머리감기','몸단장','손발톱 정리',
  '피부청결유지화장 등 외모관리','머리단장','식사하기','체위변경','일어나 앉기',
  '옮겨 앉기','이동','화장실 이용하기','약복용','관절움직임(신체)'
 ]),
 '인지활동지원':new Set(['인지기능','방문요양 · 인지활동지원']),
 '정서지원':new Set(['행동변화','의사소통, 정서']),
 '일상생활지원·환경관리':new Set(['방문요양 · 가사 및 일상생활지원']),
 '개인활동지원':new Set(['외출','병원동행','산책','방문요양 · 개인활동지원']),
 '지역자원연계':new Set(['지역자원연계']),
 '전문목욕':new Set(['방문목욕 · 목욕지원']),
 '건강관리':new Set(['투약관리','관절제한','기초건강관리','교육 상담','감염간호','의사진료 및 보조','치매간호','의료기관 의뢰']),
 '간호처치':new Set(['호흡기간호','욕창간호','경관영양','통증간호','배설간호(배뇨)','배설간호(배변)','투석간호','당뇨발간호','구강간호']),
 '기능회복훈련':new Set(['신체 인지기능 향상 프로그램','신체기능의 훈련','기본동작 훈련',
  '일상생활동작 훈련','인지기능프로그램','여가 · 정서 프로그램','사회적응훈련',
  '가족대상 프로그램','물리치료','작업치료']),
 '응급지원':new Set(['응급서비스']),
 '생활 및 환경관리':new Set(['송영서비스','침구정리','환경정리','물품관리','세탁물 관리'])
};
function paperArea(item){
 const matched=paperCatalogByName.get(norm(item.name))||paperCatalogByName.get(norm(item.originalName));
 const catalogGroup=matched?.group||item.group||'';
 // 이름을 통해 매칭한 영역을 우선 적용: 엑셀은 종종 상위 영역만 제공한다.
 for(const [area,groups] of Object.entries(PAPER_GROUPS))if(groups.has(catalogGroup))return area;
 const area=norm(item.group);
 // 원본에만 있는 급여도 인쇄본의 큰 영역으로 분류한다.
 if(area.includes('일상생활지원')||area.includes('가사및일상생활'))return '일상생활지원·환경관리';
 if(area.includes('생활및환경관리')||area==='생활환경관리')return '생활 및 환경관리';
 if(area.includes('인지활동지원'))return '인지활동지원';
 if(area.includes('신체활동지원')||area.includes('개인위생관리'))return '신체활동지원';
 if(area.includes('정서지원')||area==='정서관리')return '정서지원';
 if(area.includes('개인활동지원')||area==='개인활동수행')return '개인활동지원';
 if(area.includes('지역자원')||area.includes('사회적도움'))return '지역자원연계';
 if(area.includes('전문목욕')||area.includes('목욕지원'))return '전문목욕';
 if(area.includes('건강관리'))return '건강관리';
 if(area.includes('간호처치'))return '간호처치';
 if(area.includes('기능회복훈련'))return '기능회복훈련';
 if(area.includes('응급지원'))return '응급지원';
 return '기타';
}
function paperSorted(items){
 return items.map((item,i)=>({item,i,area:paperArea(item)})).sort((a,b)=>{
  const sec=PAPER_AREA_ORDER.indexOf(a.area)-PAPER_AREA_ORDER.indexOf(b.area);
  if(sec)return sec;
  const ia=paperCatalogIndex.get(norm(a.item.name));
  const ib=paperCatalogIndex.get(norm(b.item.name));
  if(ia!==undefined&&ib!==undefined&&ia!==ib)return ia-ib;
  // 새 원본에만 있는 급여의 상대 순서는 원본 그대로 유지.
  return a.i-b.i;
 }).map(x=>({...x.item,paperArea:x.area}));
}
function groupList(items){
 const groups=new Map();
 for(const c of paperSorted(items)){
  if(!groups.has(c.paperArea))groups.set(c.paperArea,[]);
  groups.get(c.paperArea).push(c);
 }
 return [...groups].map(([area,rows])=>`<section class="benefit-group" data-paper-area="${esc(area)}"><h3>${esc(area)} <small>${rows.length}개</small></h3>${rows.map(c=>`<label class="benefit-row"><input type="checkbox" data-left="${esc(c.name)}" ${current().recommended.some(n=>norm(n)===norm(c.name))?'checked':''}><span><b>${esc(c.originalName||c.name)}</b><small>${esc(c.detail||c.purpose||'')}</small></span></label>`).join('')}</section>`).join('');
}
function sourceSortedSelected(d,items){const ix=new Map((d.importedRows||[]).map((r,i)=>[norm(r.name),i]));return [...new Set(items)].sort((a,b)=>(ix.get(norm(a))??Number.MAX_SAFE_INTEGER)-(ix.get(norm(b))??Number.MAX_SAFE_INTEGER));}
function leftRender(){
 const d=current(),q=norm($('leftSearch').value),origin=d.importedRows||[],indexed=new Set(origin.map(c=>norm(c.name)));
 let items;
 if(origin.length){
  const extras=(d.recommended||[]).filter(n=>!indexed.has(norm(n))).map(n=>{
   const c=all().find(v=>norm(v.name)===norm(n));
   return {name:n,originalName:n,group:c?.group||'직접 추가',detail:c?.detail||''};
  });
  const visible=new Set([...origin,...extras].map(x=>norm(x.name)));
  const additional=all().filter(c=>c.sourceType&&!visible.has(norm(c.name)));
  // 엑셀 원본/별도 체크 항목을 하나의 인쇄본 영역 순서로 합쳐서 표시한다.
  items=[...origin,...extras,...additional];
  if(q){
   const shown=new Set(items.map(c=>norm(c.name)));
   items.push(...all().filter(c=>!shown.has(norm(c.name))));
  }
 }else items=all();
 items=items.filter(c=>norm((c.originalName||c.name)+' '+c.name+' '+c.group+' '+(c.detail||'')).includes(q));
 $('leftItems').innerHTML=(origin.length&&!q?`<p class="file-status">엑셀 급여명과 체크 상태는 유지하고 <strong>인쇄본 영역 순서대로 정렬</strong>했습니다. 엑셀에 없는 방문요양·방문목욕 급여는 같은 영역에 체크되지 않은 상태로 표시됩니다. 실제 공단 권장 급여만 체크하세요.</p>`:'')+(groupList(items)||'<p class="empty">검색 결과가 없습니다.</p>');
 $('leftItems').querySelectorAll('[data-left]').forEach(x=>x.onchange=()=>{
  const d=current(),name=x.dataset.left;
  d.recommended=x.checked?sourceSortedSelected(d,[...d.recommended,name]):d.recommended.filter(v=>norm(v)!==norm(name));
  scheduleSave();diffRender();
 });
}

// 물리치료와 작업치료는 센터 자동 추천에서 하나의 세트로 취급합니다.
const THERAPY_PAIR=['물리치료','작업치료'];
const therapyMember=name=>THERAPY_PAIR.some(x=>norm(x)===norm(name));
// 도보 등하원: 송영서비스를 유지하되 '필요시 / 1회 / 30분'으로 지정합니다.
// 도보 체크를 해제하면 이전에 입력한 횟수·시간(또는 관리자 기본값)을 복원합니다.
const WALK_SHUTTLE_NAME='송영서비스';
const WALK_SHUTTLE_FREQUENCY={cycle:'필요시',count:'1',minutes:'30'};
function syncWalkingShuttleFrequency(d,enabled){
  if(!d)return;
  d.frequencies=d.frequencies||{};
  if(enabled){
    if(!d.walkShuttleApplied){
      d.walkShuttlePrevious=Object.prototype.hasOwnProperty.call(d.frequencies,WALK_SHUTTLE_NAME)
        ? {...d.frequencies[WALK_SHUTTLE_NAME]} : null;
    }
    d.frequencies[WALK_SHUTTLE_NAME]={...d.frequencies[WALK_SHUTTLE_NAME],...WALK_SHUTTLE_FREQUENCY};
    d.walkShuttleApplied=true;
  }else if(d.walkShuttleApplied){
    if(d.walkShuttlePrevious!==null&&d.walkShuttlePrevious!==undefined){
      d.frequencies[WALK_SHUTTLE_NAME]={...d.walkShuttlePrevious};
    }else{
      delete d.frequencies[WALK_SHUTTLE_NAME];
    }
    delete d.walkShuttlePrevious;
    d.walkShuttleApplied=false;
  }
}
function updateTherapyCheck(d,enabled){
  if(!d.basic)return;
  const checks=Array.isArray(d.basic.checks)?d.basic.checks:[];
  d.basic.checks=enabled?[...new Set([...checks,'물리치료'])]:checks.filter(x=>x!=='물리치료');
}
function setTherapyPair(d,enabled){
  d.provided=(d.provided||[]).filter(x=>!therapyMember(x.name));
  if(enabled){for(const name of THERAPY_PAIR){const item=catalog.find(c=>norm(c.name)===norm(name));if(item)d.provided.push({...item});}}
  updateTherapyCheck(d,enabled);
}
let autoRules=window.BENEFIT_AUTO_RULES;
window.benefitAutoRulesChanged=v=>{autoRules=window.mergeBenefitRules(v);};
function basicRender(){const d=current(),v=d.basic||(d.basic={grade:'',dent:'미착용',food:'일반식',meal:'2',med:'0',checks:[]});const select=(key,label,items)=>`<label style="display:grid;gap:6px">${label}<select data-basic="${key}">${items.map(x=>`<option ${v[key]===x?'selected':''} value="${esc(x)}">${esc(x||'선택하세요')}</option>`).join('')}</select></label>`; $('basicFields').innerHTML=`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;padding:18px;background:#f8fafc;border:1px solid #dbe4ef;border-radius:12px">${select('grade','장기요양등급',['','인지지원등급','5등급','4등급','3등급','2등급','1등급'])}${select('dent','틀니',['미착용','완전틀니','부분틀니'])}${select('food','식사형태',['일반식','다진식','죽식'])}${select('meal','식사횟수 (일)',['1','2','3'])}${select('med','복약횟수 (일)',['0','1','2','3','4'])}<div style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:18px">${['지팡이','워커','휠체어','도보','기저귀','요실금','변비','목욕','물리치료','보청기'].map(x=>`<label style="display:flex;align-items:center;gap:6px"><input style="width:auto" type="checkbox" data-condition="${x}" ${v.checks.includes(x)?'checked':''}>${x}</label>`).join('')}</div><p style="grid-column:1/-1;margin:-4px 0 0;color:#64748b;font-size:12px">물리치료 체크: 물리치료·작업치료 함께 추가 / 해제 시 함께 제외 · 도보 체크: 송영서비스 필요시 / 1회 / 30분 (해제하면 기존 설정 복원)</p></div>`; $('basicFields').querySelectorAll('[data-basic]').forEach(x=>x.onchange=()=>{v[x.dataset.basic]=x.value;scheduleSave()});$('basicFields').querySelectorAll('[data-condition]').forEach(x=>x.onchange=()=>{v.checks=x.checked?[...new Set([...v.checks,x.dataset.condition])]:v.checks.filter(y=>y!==x.dataset.condition);
 if(x.dataset.condition==='물리치료'&&d.autoApplied){
  setTherapyPair(d,x.checked);
  rightRender();frequencyRender();goalRender();diffRender();
  $('autoStatus').textContent=x.checked?'물리치료·작업치료를 함께 추가했습니다.':'물리치료·작업치료를 함께 제외했습니다.';
 }
 if(x.dataset.condition==='도보'){
  syncWalkingShuttleFrequency(d,x.checked);
  if(x.checked&&d.autoApplied&&!d.provided.some(item=>norm(item.name)===norm(WALK_SHUTTLE_NAME))){
    const service=catalog.find(item=>norm(item.name)===norm(WALK_SHUTTLE_NAME));
    if(service)d.provided.push({...service});
  }
  if(d.autoApplied){rightRender();frequencyRender();goalRender();diffRender();}
  $('autoStatus').textContent=x.checked?'도보 선택: 송영서비스를 필요시 / 1회 / 30분으로 적용했습니다.':'도보 해제: 송영서비스의 기존 횟수·시간 설정을 복원했습니다.';
 }
 scheduleSave()});}
function insertBenefit(d,item){
 if(therapyMember(item.name)){setTherapyPair(d,true);return;}
 const g=item.group;
 if(['옷갈아입기','세면하기','양치하기'].includes(g)&&item.name!=='틀니관리')d.provided=d.provided.filter(x=>{const group=x.group||catalog.find(c=>c.name===x.name)?.group;return group!==g||x.name==='틀니관리'});
 if(!d.provided.some(x=>norm(x.name)===norm(item.name)))d.provided.push(item);
}
function applyAuto(){const d=current(),v=d.basic;if(!v.grade){$('autoStatus').textContent='등급을 선택하세요.';return false;}if(d.provided.length&&!confirm('현재 센터 이용 급여를 자동 추천으로 교체할까요?'))return false;const keys=['공통',v.grade,...v.checks,v.dent,v.food,...(!v.checks.some(x=>['지팡이','워커','휠체어'].includes(x))?['보조기구 없음']:[]),...(Number(v.med)>0?['복약']:[])];let names=[...new Set(keys.flatMap(k=>autoRules[k]||[]))];// 완전틀니: 양치하기 급여는 틀니관리만 추천합니다.
// 부분틀니: 틀니관리와 양치도구 준비를 함께 추천합니다.
if(v.dent==='완전틀니'||v.dent==='부분틀니'){
 const oralNames=new Set(catalog.filter(x=>x.group==='양치하기').map(x=>norm(x.name)));
 names=names.filter(n=>!oralNames.has(norm(n)));
 names.push('틀니관리');
 if(v.dent==='부분틀니')names.push('양치도구 준비');
 names=[...new Set(names)];
}
// 예전 공통 기본값·관리자 저장값에 두 급여가 포함되어도 체크 조건을 우선 적용합니다.
names=names.filter(name=>!therapyMember(name));
if(v.checks.includes('물리치료'))names.push(...THERAPY_PAIR);
// 도보 이용 시에도 송영서비스 자체는 유지하고, 제공 시점·시간만 조정합니다.
if(v.checks.includes('도보'))names.push(WALK_SHUTTLE_NAME);
names=[...new Set(names)];
syncWalkingShuttleFrequency(d,v.checks.includes('도보'));
d.provided=[];for(const name of names)insertBenefit(d,{...catalog.find(c=>c.name===name),name});d.fileName='';d.autoApplied=true;d.quickCounts={...d.quickCounts,'식사하기':v.meal,'약복용':v.med};step=1;render();scheduleSave();return true;}
$('applyAuto').onclick=applyAuto;
function planRank(x){const i=catalog.findIndex(c=>norm(c.name)===norm(x.name));return i<0?Number.MAX_SAFE_INTEGER:i;}
function planSorted(items){return [...items].sort((a,b)=>planRank(a)-planRank(b));}
function rightRender(){const d=current(),q=norm($('rightSearch').value);const items=planSorted(d.provided).filter(x=>norm(x.name+' '+(x.detail||'')).includes(q));$('rightItems').innerHTML=items.map(x=>`<label class="benefit-row"><input type="checkbox" data-right="${esc(x.name)}" checked><span><b>${esc(x.name)}</b><small>${esc(x.detail||'')}</small></span></label>`).join('')||'<p class="empty">표시할 선택 급여가 없습니다.</p>';$('rightItems').querySelectorAll('[data-right]').forEach(x=>x.onchange=()=>{if(therapyMember(x.dataset.right)){
 setTherapyPair(d,false);basicRender();
}else d.provided=d.provided.filter(v=>v.name!==x.dataset.right);
rightRender();frequencyRender();goalRender();diffRender();scheduleSave()});renderAddBenefits();}
function renderAddBenefits(){const d=current(),q=norm($('addBenefitSearch').value),selected=new Set(d.provided.map(x=>norm(x.name)));$('addBenefitItems').innerHTML=planSorted(catalog).filter(x=>!selected.has(norm(x.name))&&norm(x.name+' '+x.group+' '+x.detail).includes(q)).map(x=>`<label class="benefit-row"><input type="checkbox" data-add-benefit="${esc(x.name)}"><span><b>${esc(x.name)}</b><small>${esc(x.detail||'')}</small></span></label>`).join('')||'<p class="empty">추가 가능한 급여가 없습니다.</p>';}
$('openAddBenefits').onclick=()=>{$('addBenefitPanel').hidden=!$('addBenefitPanel').hidden;renderAddBenefits()};$('addBenefitSearch').oninput=renderAddBenefits;$('confirmAddBenefits').onclick=()=>{const d=current();for(const el of $('addBenefitItems').querySelectorAll('input:checked')){const item=catalog.find(c=>c.name===el.dataset.addBenefit);if(item&&!d.provided.some(x=>norm(x.name)===norm(item.name)))insertBenefit(d,{...item});}$('addBenefitPanel').hidden=true;$('addBenefitSearch').value='';basicRender();rightRender();frequencyRender();goalRender();diffRender();scheduleSave()};

function parseFrequency(raw){const t=String(raw||'').replace(/\s/g,'');if(t==='필요시'||t==='필요시제공'||t==='수시')return {cycle:'필요시',count:'1'};
const m=t.match(/^(일|주|월)\s*(\d+)(?:회)?$/);return m?{cycle:m[1],count:m[2]}:{cycle:'일',count:'1'};}
// 관리자 기본값은 필요내용그룹 또는 세부 급여명으로 등록될 수 있음.
const canonicalGroup = g => ({'피부청결유지화장 등 외모관리':'피부청결유지','의사소통, 정서':'의사소통.정서','인지기능프로그램':'인지기능 프로그램','가족대상 프로그램':'가족대상프로그램','환경관리':'환경정리'})[g] || g;
const catalogGroups=new Map(catalog.map(x=>[norm(x.name),canonicalGroup(x.group)]));
const goalCodes=new Map(Object.entries({A10:['옷갈아입기','세면하기','양치하기','몸씻기','머리감기','몸단장','손발톱 정리','피부청결유지','머리단장'],A20:['식사하기'],A50:['이동'],A60:['화장실 이용하기'],A80:['약복용'],A90:['관절움직임(신체)'],B30:['인지기능'],C10:['행동변화'],D10:['의사소통.정서'],G10:['외출','병원동행'],K30:['기초건강관리','교육 상담','감염간호'],M10:['신체 인지기능 향상 프로그램','신체기능의 훈련','기본동작 훈련','일상생활동작 훈련','인지기능 프로그램','사회적응훈련','가족대상프로그램','물리치료','작업치료'],M20:['응급서비스'],M30:['송영서비스','환경정리','물품관리']}).flatMap(([code,groups])=>groups.map(g=>[norm(g),code])));
function frequencyKeys(x){return [...new Set([x.name,catalogGroups.get(norm(x.name)),x.group].filter(Boolean).map(norm))];}
function frequencyRank(x){const keys=frequencyKeys(x);const i=frequencyOrder.findIndex(n=>keys.includes(norm(n)));return i<0?Number.MAX_SAFE_INTEGER:i;}
function orderedProvided(d){return planSorted(d.provided).sort((a,b)=>frequencyRank(a)-frequencyRank(b));}
function frequencyDefault(x){const exact=frequencyDefaults[encodeURIComponent(x.name)];if(exact)return exact;const keys=frequencyKeys(x);return Object.entries(frequencyDefaults).find(([k])=>keys.includes(norm(decodeURIComponent(k))))?.[1]||{};}
function groupedProvided(d){
 const groups=new Map();
 for(const x of orderedProvided(d)){
  const raw=catalogGroups.get(norm(x.name))||x.group||x.name;
  const name=canonicalGroup(raw);
  const key=norm(name);
  if(!groups.has(key))groups.set(key,{...x,name,group:undefined,members:[]});
  groups.get(key).members.push(x);
 }
 return [...groups.values()].sort((a,b)=>frequencyRank(a)-frequencyRank(b));
}
function frequencyRender(){
 const d=current(), container=$('frequencyItems');
 syncWalkingShuttleFrequency(d,Array.isArray(d.basic?.checks)&&d.basic.checks.includes('도보'));
 const groups=groupedProvided(d);
 const quickNames=["식사하기","약복용"];
 const quick=d.quickCounts||(d.quickCounts={});
 const rows=groups.map((x,i)=>{
  const v=Object.assign({},...x.members.map(m=>d.frequencies[m.name]||{}),d.frequencies[x.name]||{}),def=frequencyDefault(x);
  const original=parseFrequency(x.frequency);
  const cycle=v.cycle??def.cycle??original.cycle;
  const manualCount=quickNames.includes(x.name)&&quick[x.name]!==undefined&&quick[x.name]!==""?quick[x.name]:v.count;
  const count=manualCount!==undefined && manualCount!==null && String(manualCount).trim()!=='' ? manualCount : (def.count??original.count);
  const minutes=v.minutes??def.minutes??x.minutes??'10';
  const walkingTransport=d.basic?.checks?.includes('도보')&&norm(x.name)===norm(WALK_SHUTTLE_NAME);
  const locked=walkingTransport?'disabled title="도보 체크 시 송영서비스는 필요시 / 1회 / 30분으로 적용됩니다."':'';
  const group=x.serviceType||'주야간보호';
  const code=goalCodes.get(norm(x.name))||x.code||x.goalCode||'';
  return `<tr${walkingTransport?' style="background:#eff6ff"':''}><td class="frequency-status">${i+1}</td><td class="frequency-code">${esc(code)}</td><td class="frequency-service">${esc(group)}</td><th scope="row">${esc(x.name)}${walkingTransport?'<small style="display:block;color:#2563eb;margin-top:4px;font-weight:500">도보: 필요시 30분 자동 적용</small>':''}</th><td><select aria-label="${esc(x.name)} 주기" data-cycle="${esc(x.name)}" ${locked}>${['일','주','월','필요시'].map(z=>`<option value="${z}" ${cycle===z?'selected':''}>${z}</option>`).join('')}</select></td><td><input aria-label="${esc(x.name)} 횟수" type="number" min="0" step="1" inputmode="numeric" data-count="${esc(x.name)}" value="${esc(count)}" ${locked}></td><td><input aria-label="${esc(x.name)} 시간(분)" type="number" min="0" step="1" inputmode="numeric" data-minutes="${esc(x.name)}" value="${esc(minutes)}" ${locked}></td></tr>`;
 });
 container.innerHTML=rows.length?`<div class="frequency-table-wrap"><table class="frequency-plan-table"><colgroup><col style="width:5%"><col style="width:9%"><col style="width:15%"><col><col style="width:10%"><col style="width:10%"><col style="width:11%"></colgroup><thead><tr><th>NO</th><th>세부 목표 코드</th><th>급여종류</th><th>필요내용그룹</th><th>주기</th><th>횟수</th><th>시간 (분)</th></tr></thead><tbody>${rows.join('')}</tbody></table></div><p class="frequency-note">같은 필요내용그룹은 한 줄로 표시됩니다. 관리자 기본값이 자동 적용됩니다. 식사하기·약복용 등 직접 입력한 횟수가 우선 적용되며 현재 계획서에만 저장됩니다. 도보를 체크하면 송영서비스가 필요시 / 1회 / 30분으로 고정되고 해제 시 기존 설정으로 돌아갑니다. 횟수를 비우면 기본값으로 돌아갑니다.</p>`:'<p class="empty">2단계에서 센터 계획서를 업로드하세요.</p>';
 const quickBox=document.createElement('section');
 quickBox.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;background:#f8fafc;border:1px solid #d6e0ef;border-radius:10px;padding:14px 18px;margin:12px 0 16px';
 quickBox.innerHTML=`<div style="flex:1 1 220px;min-width:180px"><strong style="font-size:15px;color:#172b4d">식사 · 복약 횟수</strong><small style="display:block;margin-top:5px;color:#64748b;font-size:12px;line-height:1.5">미입력 시 관리자 기본값 적용</small></div><div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px 24px">${quickNames.map((name,i)=>`<label style="display:flex;align-items:center;gap:10px;font-size:14px;font-weight:600;color:#334155;white-space:nowrap">${i===0?'식사':'복약'}<span style="display:flex;align-items:center;gap:8px"><input style="box-sizing:border-box;width:96px;min-width:0;height:38px;padding:6px 10px;border:1px solid #c5d3e5;border-radius:7px;background:#fff;color:#172b4d;font:inherit;text-align:center;outline-color:#2563eb" type="number" min="0" step="1" inputmode="numeric" data-quick-count="${name}" placeholder="기본값" value="${esc(quick[name]??'')}"><span style="font-size:13px;font-weight:400;color:#64748b">회/일</span></span></label>`).join('')}</div>`;
 container.prepend(quickBox);
 quickBox.querySelectorAll('[data-quick-count]').forEach(el=>el.addEventListener('input',()=>{
  if(el.value!==''&&(!el.validity.valid||!Number.isInteger(Number(el.value))))return;
  const name=el.dataset.quickCount;
  if(el.value===''){delete quick[name];for(const key of [name,...(groups.find(g=>g.name===name)?.members||[]).map(m=>m.name)]){if(d.frequencies[key])delete d.frequencies[key].count;}}
  else quick[name]=el.value;
  const row=Array.from(container.querySelectorAll('[data-count]')).find(x=>x.dataset.count===name);
  const g=groups.find(x=>x.name===name);
  if(row&&g)row.value=quick[name]??frequencyDefault(g).count??parseFrequency(g.frequency).count;
  persist();
 }));
 container.querySelectorAll('[data-cycle],[data-count],[data-minutes]').forEach(el=>el.addEventListener('input',()=>{
  const name=el.dataset.cycle||el.dataset.count||el.dataset.minutes;
  const v=d.frequencies[name]||{};
  const field=el.hasAttribute('data-cycle')?'cycle':el.hasAttribute('data-count')?'count':'minutes';
  if(field==='count' && el.value==='') delete v.count;
  else if(field==='count' && (!Number.isInteger(Number(el.value)) || Number(el.value)<0)) return;
  else v[field]=el.value;
  if(field==='count'&&quickNames.includes(name)){if(el.value==='')delete quick[name];else quick[name]=el.value;const top=Array.from(quickBox.querySelectorAll('[data-quick-count]')).find(x=>x.dataset.quickCount===name);if(top)top.value=el.value;}
  d.frequencies[name]=v;persist();
 }));
 container.querySelectorAll('[data-count]').forEach(el=>el.addEventListener('change',()=>{if(el.value===''||!el.validity.valid)frequencyRender();}));
}
let goalDefaults={},goalLoaded=false,goalError='';
function goalText(x){const v=goalDefaults[encodeURIComponent(x.name)]??Object.entries(goalDefaults).find(([k])=>norm(decodeURIComponent(k))===norm(x.name))?.[1];return fill(v!=null&&!corruptPhrase(v)?v:window.benefitDefaultText(x.name,'goal'),x.name,'','');}
async function copyGoal(text){if(!text)return;try{await navigator.clipboard.writeText(text);}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)return alert('복사하지 못했습니다.');}$('goalStatus').textContent='복사 완료';}
function goalGroups(d){const groups=new Map();for(const g of groupedProvided(d)){const code=goalCodes.get(norm(g.name))||g.code||g.goalCode||'';const key=code||norm(g.name);if(!groups.has(key))groups.set(key,{code,names:[],texts:new Set()});const row=groups.get(key);row.names.push(g.name);for(const x of g.members){const v=goalText(x);if(v)row.texts.add(v.trim());}const v=goalText(g);if(v)row.texts.add(v.trim());}return [...groups.values()].map(g=>({...g,text:[...g.texts].filter(Boolean).join('\n')}));}
function goalRender(){const d=current();if(!d)return;$('goalStatus').textContent=goalError?'불러오기 실패: '+goalError:goalLoaded?'':'관리자 세부 목표 불러오는 중…';const rows=goalGroups(d);$('goalItems').innerHTML=rows.map((g,i)=>`<div class="wizard-field-card"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><strong>${esc([g.code,g.names.join(' · ')].filter(Boolean).join(' | '))}</strong><button type="button" class="secondary" data-goal-copy="${i}" ${g.text?'':'disabled'}>복사</button></div><p style="white-space:pre-wrap;margin-top:10px">${esc(g.text||(goalLoaded?'관리자 등록 문구 없음':'불러오는 중…'))}</p></div>`).join('')||'<p class="empty">2단계에서 센터 계획서를 업로드하세요.</p>';$('goalItems').querySelectorAll('[data-goal-copy]').forEach(b=>b.onclick=()=>copyGoal(rows[Number(b.dataset.goalCopy)].text));}
$('copyAllGoals').onclick=()=>{const rows=goalGroups(current()).filter(g=>g.text).map(g=>[g.code,g.names.join(' · ')].filter(Boolean).join(' | ')+'\n'+g.text);if(!rows.length)return alert('등록된 세부 목표가 없습니다.');copyGoal(rows.join('\n\n'));};
window.benefitGoalsChanged=x=>{goalDefaults=x||{};goalLoaded=true;goalError='';goalRender();};window.benefitGoalsError=x=>{goalError=x;goalRender();};
// 개인별장기요양이용계획서 원본 항목명. 쉼표가 급여명 내부에 있는 경우도 한 항목으로 인식한다.
const excelExtraNames=[
  '취사','식사준비','세탁','청소 및 주변 정돈','장보기',
 '환경관리(위생적 환경조성, 위험요인 제거 등)','생활환경 관리(위생적 환경조성, 위험요인 제거 등)', 
 '목욕 준비','목욕을 위한 이동 도움','목욕 수행','목욕 후 뒷정리',
 '단기기억력 향상 활동지원','시간지남력 향상 활동지원','이해력 향상 활동지원',
 '집안일 순서익히고 반복훈련, 함께하기','돈계산, 금전관리 방법 익히기','물건사기 연습 및 함께하기',
 '전화사용 방법 훈련하며 함께하기','교통수단 이용한 외출 반복훈련, 함께하기',
 '몸단장 순서 익히고 반복훈련','약 챙겨먹기 및 관리 방법 익히기'
];
function getRows(wb){
 const results=[];
 const clean=v=>String(v??'').normalize('NFKC').replace(/[\s\u200b-\u200f\ufeff:：()（）]/g,'');
 const names=new Map(all().map(c=>[norm(c.name),c]));
 const need=v=>/^(?:장기요양(?:급여)?)?(?:필요내용|세부급여내용|급여제공항목|급여항목|서비스항목)(?:명)?$/.test(v);
 const escRe=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const dictionary=[...new Set([...all().map(c=>c.name),...excelExtraNames])].sort((a,b)=>norm(b).length-norm(a).length).map(name=>({name,re:new RegExp('^'+[...String(name).normalize('NFKC').replace(/\s/g,'')].map(escRe).join('\\s*'))}));
 function split(v){let text=String(v??'').normalize('NFKC').trim(),out=[],safety=0;
  while(text&&safety++<300){text=text.replace(/^[\s,，、;\n]+/,'');if(!text)break;
   const found=dictionary.find(({re})=>{const m=re.exec(text);return m&&(!text.slice(m[0].length).trim()||/^[,，、;\n]/.test(text.slice(m[0].length).trimStart()));});
   if(found){const m=found.re.exec(text);out.push(m[0].trim());text=text.slice(m[0].length);continue;}
   // 새 양식에 아직 등록되지 않은 급여만 쉼표 단위로 분리하고, 이름은 그대로 보존한다.
   let depth=0,j=0;for(;j<text.length;j++){const ch=text[j];if(ch==='('||ch==='[')depth++;else if(ch===')'||ch===']')depth=Math.max(0,depth-1);if(!depth&&/[,，、;\n]/.test(ch))break;}
   if(text.slice(0,j).trim())out.push(text.slice(0,j).trim());text=text.slice(Math.min(j+1,text.length));
  }return out;
 }
 for(const sheet of wb.SheetNames){
  const ws=wb.Sheets[sheet],range=XLSX.utils.decode_range(ws['!ref']||'A1');
  const rows=XLSX.utils.sheet_to_json(ws,{header:1,range:{s:{r:0,c:0},e:range.e},defval:'',raw:false,blankrows:true});
  let col=-1,end=-1,areaCol=-1,areaEnd=-1,needCol=-1,needEnd=-1,detail=-1,freq=-1,min=-1,area='',active=false;
  for(let i=0;i<rows.length;i++){
   const r=rows[i],h=r.map(clean),ix=h.findIndex(need);
   if(ix>=0){col=ix;const merge=(ws['!merges']||[]).find(m=>m.s.r<=i&&m.e.r>=i&&m.s.c<=ix&&m.e.c>=ix);end=merge?.e.c??ix;
    areaCol=h.findIndex(v=>v==='장기요양필요영역');needCol=h.findIndex(v=>v==='장기요양욕구');
    const areaMerge=(ws['!merges']||[]).find(m=>m.s.r<=i&&m.e.r>=i&&m.s.c<=areaCol&&m.e.c>=areaCol);
    const needMerge=(ws['!merges']||[]).find(m=>m.s.r<=i&&m.e.r>=i&&m.s.c<=needCol&&m.e.c>=needCol);
    areaEnd=areaMerge?.e.c??areaCol;needEnd=needMerge?.e.c??needCol;
    detail=h.findIndex(v=>/^(?:장기요양)?세부(?:급여)?제공내용$/.test(v));freq=h.findIndex(v=>/^(?:제공)?횟수/.test(v));min=h.findIndex(v=>/^(?:제공)?시간/.test(v));active=true;area='';continue;}
   if(h.some(v=>/^(?:[⑤⑥⑦5-7])?(?:종합의견|총괄확인자|작성자서명|수급자확인|수급자희망급여|유의사항|장기요양이용계획및비용|급여종류)$/.test(v))){active=false;continue;}
   if(!active)continue;
   const actualArea=areaCol>=0?r.slice(areaCol,areaEnd+1).find(v=>String(v??'').trim()):'';
   if(actualArea)area=String(actualArea).trim().replace(/\s*\n\s*/g,' ');
   const actualNeed=needCol>=0?r.slice(needCol,needEnd+1).find(v=>String(v??'').trim()):'';
   const purpose=actualNeed?String(actualNeed).trim().replace(/\s*\n\s*/g,' '):'';
   for(const cell of r.slice(col,end+1))for(const originalName of split(cell)){
    const found=names.get(norm(originalName));results.push({name:found?.name||originalName,originalName,group:area||found?.group||'기타',purpose,
     detail:detail>=0?String(r[detail]??'').trim():'',frequency:freq>=0?String(r[freq]??'').trim():'',minutes:min>=0?String(r[min]??'').trim():''});
   }
  }
 }
 return results;
}
const cognitiveTargets=['인지기능프로그램','인지활동형 프로그램 실시(인지자극활동, 일상생활 함께하기)'];
const oralTargets=['양치도구 준비','양치질 지시 및 지켜보기','양치질 도움','전적인 도움받아 양치질하기','틀니관리'];
const replaceDefaults=[['인지기능프로그램','인지활동형 프로그램 실시(인지자극활동, 일상생활 함께하기)'],['이동 시 부축 도움','이동 시 적절한 보조기구 사용 도움'],['지역사회의 다양한 자원 연계','정서적 안정된 환경조성'],['투약관리 지도','정확한 복약도움(시간, 용량, 용법 등)'],['약 복용 및 인슐린 주사','정확한 복약도움(시간, 용량, 용법 등)'],['관절구축예방간호','관절운동지원'],['침구린넨 교환 및 정리','환경관리'],['정서적 안정된 환경조성','말벗 및 위로 등 정서적 지원'],...['인지기능악화 예방활동(인지활동형 프로그램 이외)','치매간호'].flatMap(source=>cognitiveTargets.map(target=>[source,target])),...oralTargets.map(target=>['구강간호',target])];
function particle(name){const t=name.replace(/\s*\([^)]*\)$/, '');const c=t.charCodeAt(t.length-1)-0xac00;return c>=0&&c<=11171&&c%28!==0?'은':'는';}
function replaceText(m){return (m.text&&!slotPattern().test(m.text)?m.text:null)||`${m.source}${particle(m.source)} ${m.target}${(()=>{const t=m.target.replace(/\s*\([^)]*\)$/, '');const c=t.charCodeAt(t.length-1)-0xac00;return c>=0&&c<=11171&&c%28!==0&&c%28!==8?'으로':'로';})()} 대체하여 제공함.`;}
function mappingMatches(){const d=current(),provided=planSorted(d.provided).map(x=>x.name),add=provided.filter(k=>!d.recommended.some(r=>norm(r)===norm(k))),remove=d.recommended.filter(k=>!provided.some(p=>norm(p)===norm(k))),usedA=new Set(),usedR=new Set(),matches=[];const disabled={};const group=n=>catalog.find(c=>norm(c.name)===norm(n))?.group;const rules=[...replaceDefaults.map(([source,target])=>({source,target})),...mappings.filter(m=>m.kind==='replace'&&!replaceDefaults.some(([source])=>norm(source)===norm(m.source)))];for(const r of remove){if(norm(r)===norm('비상연락망 준비'))continue;const candidates=[...rules.filter(m=>norm(m.source)===norm(r)),...provided.filter(t=>['옷갈아입기','세면하기','양치하기'].includes(group(r))&&group(r)===group(t)&&r!=='틀니관리'&&t!=='틀니관리').map(target=>({source:r,target}))];for(const m of candidates){const t=provided.find(x=>norm(x)===norm(m.target));if(!t||disabled[r+'→'+t])continue;matches.push({...m,source:r,target:t});usedR.add(r);usedA.add(t);break;}}return {matches,add:add.filter(x=>!usedA.has(x)),remove:remove.filter(x=>!usedR.has(x))};}
function diffRender(){const d=current();if(!d)return;const {matches,add,remove}=mappingMatches();$('leftCount').textContent=d.recommended.length;$('rightCount').textContent=d.provided.length;$('addCount').textContent=add.length;$('removeCount').textContent=remove.length;$('replaceCount').textContent=matches.length;const sections=[['추가한 급여',add.map(name=>({name,text:fill(templateFor(name,'add')||name+' — 문구 등록 필요',name,'','')}))],['대체한 급여',matches.map(m=>({name:m.source+' → '+m.target,text:fill(replaceText(m),m.source,m.target,''),key:m.source+'→'+m.target}))],['제외한 급여',remove.map(name=>({name,text:fill(templateFor(name,'remove')||name+' — 문구 등록 필요',name,'','')}))]];$('diffItems').innerHTML=sections.map(([title,rows],i)=>`<section><h3>${title} (${rows.length}개) <button type="button" class="secondary" data-section-copy="${i}">복사</button></h3>${rows.map(x=>`<div class="diff-row"><strong>${esc(x.name)}</strong><p>${esc(x.text)}</p></div>`).join('')}</section>`).join('');$('diffItems').querySelectorAll('[data-section-copy]').forEach(b=>b.onclick=()=>{const [title,rows]=sections[Number(b.dataset.sectionCopy)];copyGoal('- '+title+'\n'+rows.map(x=>x.text).join('\n'));});}
function corruptPhrase(s){return (String(s||'').match(/강화한다\./g)||[]).length>8;}
function templateFor(name,kind,target){const mapping=mappings.find(m=>m.kind===kind&&norm(m.source)===norm(name)&&(kind!=='replace'||!target||norm(m.target)===norm(target)));const value=mapping?.text||templates[encodeURIComponent(name)]?.[kind];return value&&!corruptPhrase(value)?value:window.benefitDefaultText(name,kind)}
const slotPattern=()=>/\(\s*\)|\{질환명?\}|\[\]/g;
function diseaseRows(){const {add,remove}=mappingMatches(),rows=[];for(const [kind,arr] of [['add',add],['remove',remove]])for(const name of arr){const t=templateFor(name,kind),slots=[...String(t||'').matchAll(slotPattern())];if(slots.length)rows.push({name,t,slots});}return rows;}
function slotValue(d,name,i){return (d.diseaseSlots?.[name]?.[i]??d.diseaseByBenefit?.[name]??'').trim();}
function diseaseRender(){const d=current();if(!d)return;const rows=diseaseRows(),root=$('diseaseItems');root.innerHTML=rows.map(({name,t,slots},i)=>`<div class="wizard-field-card"><strong>${esc(name)}</strong><p style="white-space:pre-wrap;color:#64748b">${esc(t)}</p>${slots.map((m,j)=>`<label style="display:block;margin-top:10px">${name==='물리치료'?'통증 부위':name==='몸씻기 도움'&&slots.length===2?(j===0?'낙상 위험 관련 질환·상태':'몸씻기 어려움 관련 질환·상태'):'질환·상태'+(slots.length>1?' '+(j+1):'')}<input type="text" data-di="${i}" data-dj="${j}" value="${esc(slotValue(d,name,j))}" placeholder="${name==='물리치료'?'예: 허리 및 무릎':'질환 또는 기능 저하 상태 입력'}"></label>`).join('')}</div>`).join('')||'<p class="empty">질환 또는 통증 입력이 필요한 변경 급여가 없습니다.</p>';root.querySelectorAll('[data-di]').forEach(el=>el.oninput=()=>{const name=rows[Number(el.dataset.di)].name,j=Number(el.dataset.dj);((d.diseaseSlots??={})[name]??={})[j]=el.value;scheduleSave();});}
function fill(s,name,target,reason){const d=current();let i=0;return String(s).replace(/[^\S\r\n]+/g," ").replace(/(\(\s*\)|\{질환명?\}|\[\])(?:\s*(?:으로|로)?\s*인해)?/g,(whole,token)=>{const v=slotValue(d,name,i++);if(!v)return '[질환 입력 필요]'+(whole.endsWith('인해')?'로 인해':'');if(whole.endsWith('인해')||token==='[]'){const c=v.charCodeAt(v.length-1)-0xac00;return v+(c>=0&&c<=11171&&c%28!==0&&c%28!==8?'으로 인해':'로 인해')+(token==='[]'?' ':'');}return v;}).replaceAll('{급여명}',name).replaceAll('{공단급여}',name).replaceAll('{센터급여}',target||name).replaceAll('{대체급여}',target||'').replaceAll('{사유}',reason||'');}
const feeFields=['feeAgencyCount','feeAgencyRate','feeWeekCount','feeWeekRate','feeSaturday','feeSatRate'];
const feeRates=['3시간 미만','3시간 이상 6시간 미만','6시간 이상 8시간 미만','8시간 이상 10시간 미만','10시간 이상 13시간 미만'];
function feeSentence(f={}){if(!f.feeAgencyCount||!f.feeAgencyRate||!f.feeWeekCount||!f.feeWeekRate||(f.feeSaturday&&!f.feeSatRate))return '';const rate=f.feeAgencyRate;const sameCount=Number(f.feeAgencyCount)===Number(f.feeWeekCount)+(f.feeSaturday?1:0);const sameRate=rate===f.feeWeekRate&&(!f.feeSaturday||rate===f.feeSatRate);if(sameCount&&sameRate)return `- 개인별장기요양이용계획서에 명시된 주 ${f.feeAgencyCount}회 ${rate} 수가를 동일하게 적용하여 이용하도록 함.`;return `* 개인별장기요양이용계획서에는 주 ${f.feeAgencyCount}회 ${rate}${rate.endsWith('미만')?'으로':'로'} 명시되어있으나 수급자 및 보호자 욕구 반영하여 주야간보호 주 ${f.feeWeekCount}회 ${f.feeWeekRate} 수가${f.feeSaturday?', 주 1회 '+f.feeSatRate+' 수가':''}를 적용하여 이용하도록 함.`;}
function feeRender(){const f=current().fee||{};for(const id of feeFields){const el=$(id);if(id==='feeSaturday')el.checked=!!f[id];else el.value=f[id]||'';} $('feeSaturdayRow').hidden=!f.feeSaturday;$('feePreview').textContent=feeSentence(f)||'공단 권장 수가와 센터 이용 수가를 선택하면 문구가 표시됩니다.';}
for(const id of feeFields){const el=$(id);if(id!=='feeSaturday'){const values=id.endsWith('Count')?Array.from({length:6},(_,i)=>String(i+1)):feeRates;el.innerHTML='<option value="">선택</option>'+values.map(v=>`<option value="${v}">${id.endsWith('Count')?'주 '+v+'회':v}</option>`).join('');}el.onchange=()=>{const f=current().fee??={};f[id]=id==='feeSaturday'?el.checked:el.value;if(id==='feeWeekCount'&&f.feeWeekCount==='6')f.feeSaturday=false;if(id==='feeSaturday'&&f.feeSaturday&&f.feeWeekCount==='6')f.feeWeekCount='5';feeRender();scheduleSave();};}
function generate(){
 const d=current(),{matches,add,remove}=mappingMatches(),common=d.commonReason||'';
 const f=d.fee||{},fee=feeSentence(f);if(!fee&&feeFields.some(id=>id!=='feeSatRate'&&f[id])){alert('수가 변경 내용의 필수 항목을 모두 선택하세요.');return;}
 const groups={add:[],replace:[],remove:[]};
 for(const m of matches)groups.replace.push(fill(replaceText(m),m.source,m.target,''));
 for(const [kind,arr] of [['add',add],['remove',remove]])for(const name of arr)groups[kind].push(fill(templateFor(name,kind)||name+' — 문구 등록 필요',name,'',''));
 const sections=[['add','- 추가한 급여'],['replace','- 대체한 급여'],['remove','- 제외한 급여']]
  .filter(([key])=>groups[key].length).map(([key,title])=>title+'\n'+groups[key].join('\n'));
 d.opinion=sections.length?'*개인별장기요양이용계획서와 다른 내용*\n\n'+sections.join('\n\n'):'개인별장기요양이용계획서와 비교한 결과, 선택한 급여 항목의 추가·대체·제외 사항이 없음.';
 if(fee)d.opinion=(sections.length?d.opinion:'*개인별장기요양이용계획서와 다른 내용*')+'\n\n'+fee;
 $('opinion').value=d.opinion;scheduleSave();
 if(d.opinion.includes('[질환 입력 필요]'))alert('질환이 필요한 문구가 있습니다. 5단계 질환 입력칸을 확인하세요.');
}

$('leftSearch').oninput=leftRender;$('rightSearch').oninput=rightRender;
$('addCustom').onclick=()=>{const name=prompt('추가할 공단 권장 급여명');if(!name?.trim())return;const n=name.trim(),d=current();if(all().some(c=>norm(c.name)===norm(n))){alert('이미 등록된 급여입니다. 검색하여 체크하세요.');return}d.extra.push({group:'직접 추가',name:n,detail:''});d.recommended.push(n);leftRender();diffRender();scheduleSave()};
$('planFile').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;const target=current();$('fileStatus').textContent='분석 중…';try{if(!window.XLSX)throw Error('엑셀 분석 라이브러리가 없습니다.');const bytes=await file.arrayBuffer();if(current()!==target)return;const rows=getRows(XLSX.read(bytes,{type:'array'}));if(!rows.length)throw Error('권장 급여 항목을 인식하지 못했습니다. 개인별장기요양이용계획서 원본인지 확인해 주세요.');const map=new Map();const known=new Map([...catalog,...(target.extra||[]).filter(x=>x.source!=='excel')].map(c=>[norm(c.name),c]));for(const r of rows){const found=known.get(norm(r.name));const name=found?.name||r.name;map.set(norm(name),{...r,name});}if(target.recommended.length&&!confirm('현재 공단 권장 급여를 엑셀 분석 결과로 교체할까요?')){render();return;}target.extra=(target.extra||[]).filter(x=>x.source!=='excel');for(const [key,r] of map){if(!known.has(key)){target.extra.push({group:r.group||'엑셀 추가 (확인 필요)',name:r.name,detail:r.purpose||'',source:'excel'});}}
 target.importedRows=[...map.values()].map(r=>({name:r.name,originalName:r.originalName||r.name,group:r.group||'기타',detail:r.purpose||''}));
 target.recommended=target.importedRows.map(r=>r.name);target.recommendedFileName=file.name;$('leftSearch').value='';leftRender();diffRender();$('fileStatus').textContent=`${file.name} · 권장 급여 ${map.size}개 분석됨`;scheduleSave()}catch(err){if(current()===target)$('fileStatus').textContent='분석 실패: '+err.message}finally{e.target.value=''}};
$('draftTitle').oninput=e=>{current().title=e.target.value;const opt=$('draftPicker').selectedOptions[0];if(opt)opt.textContent=e.target.value||'새 계획서';scheduleSave()};$('draftPicker').onchange=e=>{draftId=e.target.value;step=0;render();persist()};$('newDraft').onclick=()=>makeDraft();$('deleteDraft').onclick=()=>{if(!confirm('현재 계획서의 임시 작성 내용을 삭제할까요?'))return;delete drafts[draftId];draftId=Object.keys(drafts)[0]||'';if(!draftId)makeDraft();else{step=0;render();persist()}};
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{step=Number(b.dataset.step);stepRender();if(step===6)diffRender()});$('prevStep').onclick=()=>{if(step>0){step--;stepRender()}};$('nextStep').onclick=()=>{if(step===0&&!current().provided.length){applyAuto()}else if(step<6){step++;stepRender()}else alert('작성한 종합의견을 복사해 사용하세요.')};
$('opinion').oninput=e=>{current().opinion=e.target.value;scheduleSave()};$('generate').onclick=generate;$('copyOpinion').onclick=async()=>{if(!current().opinion.trim())return alert('종합의견을 먼저 작성하세요.');try{await navigator.clipboard.writeText(current().opinion);alert('복사했습니다.')}catch{$('opinion').select();document.execCommand('copy')}};
window.benefitPhraseReady=({admin:yes,templates:items})=>{admin=!!yes;templates=items||{};if(step===4)diseaseRender();diffRender();$('benefitAdminLink').hidden=!admin};window.benefitPhraseChanged=x=>{templates=x||{};if(step===4)diseaseRender();diffRender()};window.benefitMappingsChanged=x=>{mappings=Array.isArray(x)?x:[];diffRender();if(step===4)diseaseRender()};window.benefitFrequencyDefaultsChanged=x=>{frequencyDefaults=x&&typeof x==='object'?x:{};if(current())frequencyRender()};window.benefitFrequencyOrderChanged=x=>{frequencyOrder=Array.isArray(x)?x:[];if(current()){frequencyRender();goalRender()}};
// 임시 계획서는 로그인과 관계없이 이 PC/브라우저의 localStorage에만 저장합니다.
// 관리자 문구 및 급여 기본값은 기존 Firebase 연동을 그대로 사용합니다.
window.benefitWizardSetUser=()=>{}; // 기존 Firebase 모듈과의 호환용: 임시 계획서를 다시 불러오지 않음
loadLocalDrafts();
})();
