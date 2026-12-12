import {auth,db} from './firebase-config.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {doc,getDoc,onSnapshot,setDoc,updateDoc,deleteField,FieldPath,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ref=doc(db,'portalSettings','benefitOpinionMappings');
const freqRef=doc(db,'portalSettings','benefitFrequencyDefaults');
let frequencyDefaults={},frequencyOrder=[],frequencyExcluded=[],freqUnsub=null;
const allFrequencyNames=()=>[...new Set([...Object.keys(frequencyDefaults).map(decodeURIComponent),...(window.BENEFIT_CATALOG||[]).map(x=>x.name)] .filter(n=>!frequencyExcluded.includes(n)))];
const orderedNames=()=>allFrequencyNames().sort((a,b)=>{const ai=frequencyOrder.indexOf(a),bi=frequencyOrder.indexOf(b);return (ai<0?Number.MAX_SAFE_INTEGER:ai)-(bi<0?Number.MAX_SAFE_INTEGER:bi)||a.localeCompare(b,'ko')});
let dragName=null;
const selectedFrequency=new Set();
function updateFrequencySelection(){const rows=[...frequencyRows.querySelectorAll("tr[data-benefit]")];const visible=rows.map(r=>r.dataset.benefit);const count=selectedFrequency.size;const button=$("deleteSelectedFrequency");button.disabled=!count;button.textContent=`선택 삭제 (${count})`;const all=$("selectAllFrequency");all.checked=visible.length>0&&visible.every(n=>selectedFrequency.has(n));all.indeterminate=visible.some(n=>selectedFrequency.has(n))&&!all.checked;}
let entries=[],isAdmin=false,unsub=null;
$('benefitCatalog').innerHTML=(window.BENEFIT_CATALOG||[]).map(x=>`<option value="${esc(x.name)}"></option>`).join('');
// 기본 datalist 화살표는 브라우저별로 클릭 동작이 달라 직접 여닫는 목록을 사용합니다.
(function initTargetBenefitCombo(){
 const input=$('targetBenefit'),button=$('targetBenefitArrow'),panel=$('targetBenefitOptions');
 if(!input||!button||!panel)return;
 const names=[...new Set((window.BENEFIT_CATALOG||[]).map(x=>String(x.name||'').trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
 let opened=false,active=-1,visible=[];
 const close=()=>{opened=false;panel.hidden=true;input.setAttribute('aria-expanded','false');button.setAttribute('aria-expanded','false');active=-1;};
 const paint=()=>{
  const term=input.value.trim().toLocaleLowerCase();
  visible=names.filter(n=>!term||n.toLocaleLowerCase().includes(term));
  if(!visible.length){panel.innerHTML='<div class="benefit-combo-empty">일치하는 급여가 없습니다. 직접 입력할 수 있습니다.</div>';return;}
  panel.innerHTML=visible.map((n,i)=>`<button type="button" role="option" data-index="${i}" class="benefit-combo-option${i===active?' active':''}">${esc(n)}</button>`).join('');
 };
 const open=(all=false)=>{opened=true;active=-1;if(all){input.dataset.showAll='1';}else{delete input.dataset.showAll;}paint();panel.hidden=false;input.setAttribute('aria-expanded','true');button.setAttribute('aria-expanded','true');};
 const choose=i=>{if(!visible[i])return;input.value=visible[i];input.dispatchEvent(new Event('input',{bubbles:true}));close();input.focus();};
 button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(opened)close();else{input.focus();input.value=input.value;open(true);}});
 input.addEventListener('input',()=>{if(!opened)open();else paint();});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){close();return;}if(e.key==='ArrowDown'){e.preventDefault();if(!opened)open(true);else{active=Math.min(active+1,visible.length-1);paint();panel.querySelector('.active')?.scrollIntoView({block:'nearest'});}}else if(e.key==='ArrowUp'&&opened){e.preventDefault();active=Math.max(0,active-1);paint();panel.querySelector('.active')?.scrollIntoView({block:'nearest'});}else if(e.key==='Enter'&&opened&&active>=0){e.preventDefault();choose(active);}});
 panel.addEventListener('mousedown',e=>e.preventDefault());
 panel.addEventListener('click',e=>{const opt=e.target.closest('[data-index]');if(opt)choose(Number(opt.dataset.index));});
 document.addEventListener('click',e=>{if(!e.target.closest('.benefit-combo'))close();});
 $('changeKind')?.addEventListener('change',close);
})();
const showStatus=s=>$('adminStatus').textContent=s;
const kindName={replace:'대체',add:'추가',remove:'제외'};
function render(){if($('mappingList').querySelector('.inline-editor'))return;const q=$('mappingSearch').value.trim().toLowerCase();const filtered=entries.filter(x=>(x.source+' '+x.target+' '+x.text).toLowerCase().includes(q));$('mappingList').innerHTML=filtered.length?filtered.map(x=>`<article class="admin-mapping-item"><strong>${esc(x.source)} ${x.kind==='replace'?'→ '+esc(x.target):''}</strong> <small>(${kindName[x.kind]||'대체'})</small><p>${esc(x.text)}</p><div class="admin-mapping-actions"><button type="button" data-edit="${esc(x.id)}">수정</button><button type="button" class="delete" data-delete="${esc(x.id)}">삭제</button></div></article>`).join(''):'<p class="empty">등록된 문구가 없습니다.</p>';}
function reset(){ $('mappingForm').reset();$('editingId').value='';$('targetWrap').hidden=false;showStatus('');}
$('sourceBenefit').addEventListener('change',()=>{if($('changeKind').value==='add'&&!$('editingId').value)$('mappingText').value=window.benefitDefaultText($('sourceBenefit').value,'add')});$('changeKind').onchange=()=>{$('targetWrap').hidden=$('changeKind').value!=='replace';};
$('resetMapping').onclick=reset;
$('mappingSearch').oninput=render;
function inlineEdit(card, fields, commit, repaint){
 if(card.querySelector('.inline-editor'))return;
 const list=card.parentElement;
 if(list.querySelector('.inline-editor'))return alert('현재 수정 중인 문구를 저장하거나 취소하세요.');
 const editor=document.createElement('div');editor.className='inline-editor';
 const controls={};
 for(const f of fields){const label=document.createElement('label');label.textContent=f.label;const el=document.createElement(f.options?'select':f.multiline?'textarea':'input');if(f.options)for(const [value,text] of f.options){const opt=new Option(text,value);el.add(opt);}if(f.multiline)el.rows=4;if(f.catalog)el.setAttribute('list','benefitCatalog');el.value=f.value||'';label.append(el);editor.append(label);controls[f.key]=el;}
 if(controls.kind&&controls.target){const sync=()=>{controls.target.parentElement.hidden=controls.kind.value!=='replace';};controls.kind.onchange=sync;sync();}
 const actions=document.createElement('div');actions.className='admin-mapping-actions';
 const status=document.createElement('span');status.setAttribute('role','status');
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='취소';
 const saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent='저장';saveButton.className='inline-save';
 actions.append(status,cancel,saveButton);editor.append(actions);
 const old=[...card.children];old.forEach(el=>el.hidden=true);card.append(editor);
 function finish(){const top=card.getBoundingClientRect().top;const index=[...list.children].indexOf(card);editor.remove();repaint();const replacement=list.children[index];if(replacement)window.scrollBy(0,replacement.getBoundingClientRect().top-top);}
 cancel.onclick=finish;
 saveButton.onclick=async()=>{if(!isAdmin)return;saveButton.disabled=cancel.disabled=true;status.textContent='저장 중…';try{await commit(Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value.trim()])));finish();}catch(e){status.textContent='저장 실패: '+e.message;saveButton.disabled=cancel.disabled=false;}};
 (controls.text||Object.values(controls)[0]).focus({preventScroll:true});
}
$('mappingList').onclick=async e=>{const b=e.target.closest('button');if(!b||!isAdmin)return;const id=b.dataset.edit||b.dataset.delete;const item=entries.find(x=>x.id===id);if(!item)return;if(b.dataset.edit){inlineEdit(b.closest('article'),[{key:'source',label:'공단 권장 급여',value:item.source,catalog:true},{key:'kind',label:'변경 유형',value:item.kind||'replace',options:Object.entries(kindName)},{key:'target',label:'센터 계획 급여',value:item.target,catalog:true},{key:'text',label:'종합의견 문구',value:item.text,multiline:true}],async v=>{if(!v.source||!v.text||(v.kind==='replace'&&!v.target))throw Error('필수 항목을 입력하세요.');if(v.kind!=='replace')v.target='';if(!entries.some(x=>x.id===id))throw Error('이미 삭제된 문구입니다.');if(entries.some(x=>x.id!==id&&x.kind===v.kind&&x.source===v.source&&x.target===v.target))throw Error('같은 급여 조합이 이미 있습니다.');const next=entries.map(x=>x.id===id?{...x,...v}:x);await setDoc(ref,{entries:next,updatedAt:serverTimestamp()});entries=next;},render);return;}if(!confirm('이 문구를 삭제할까요?'))return;await save(entries.filter(x=>x.id!==id));};
async function save(next){if(!isAdmin)throw Error('관리자만 수정할 수 있습니다.');showStatus('저장 중...');try{await setDoc(ref,{entries:next,updatedAt:serverTimestamp()});showStatus('저장했습니다. 다른 직원 화면에 실시간 반영됩니다.');}catch(e){showStatus('저장 실패: '+e.message);}}
$('mappingForm').onsubmit=async e=>{e.preventDefault();const source=$('sourceBenefit').value.trim(),kind=$('changeKind').value,target=$('targetBenefit').value.trim(),text=$('mappingText').value.trim();if(!source||!text)return;if(kind==='replace'&&!target)return alert('대체할 센터 계획 급여를 입력하세요.');const id=$('editingId').value||('map_'+Date.now()+'_'+Math.random().toString(36).slice(2,7));const item={id,source,kind,target:kind==='replace'?target:'',text};const other=entries.filter(x=>x.id!==id);if(other.some(x=>x.kind===kind&&x.source===source&&x.target===item.target))return alert('같은 급여 조합의 문구가 이미 있습니다. 기존 문구를 수정하세요.');await save([...other,item]);reset();};
function captureFrequencyEdits(){
 for(const row of $('frequencyDefaultRows').querySelectorAll('tr[data-benefit]')){
  const old=row.dataset.benefit,name=row.querySelector('.freq-name')?.value.trim();if(!name)continue;
  const val={cycle:row.querySelector('.freq-cycle').value,count:Number(row.querySelector('.freq-count').value||0),minutes:Number(row.querySelector('.freq-minutes').value||0)};
  if(old!==name){delete frequencyDefaults[encodeURIComponent(old)];frequencyOrder=frequencyOrder.map(n=>n===old?name:n)}
  frequencyDefaults[encodeURIComponent(name)]=val;
 }
}
function frequencyRender(){
 const q=$('frequencySearch').value.trim().toLowerCase();
 $('frequencyDefaultRows').innerHTML=orderedNames().filter(n=>n.toLowerCase().includes(q)).map(n=>{const v=frequencyDefaults[encodeURIComponent(n)]||{};return `<tr data-benefit="${esc(n)}"><td><input type="checkbox" class="freq-select" aria-label="${esc(n)} 선택" ${selectedFrequency.has(n)?'checked':''}></td><td><span class="freq-grip" draggable="true" title="끌어서 순서 변경" aria-label="${esc(n)} 순서 이동" style="display:inline-block;cursor:grab;user-select:none;padding:8px 16px">⠿</span></td><td><input class="freq-name" value="${esc(n)}" aria-label="급여명"></td><td><select class="freq-cycle">${['일','주','월','필요시'].map(c=>`<option value="${c}" ${v.cycle===c?'selected':''}>${c}</option>`).join('')}</select></td><td><input class="freq-count" type="number" min="0" step="1" value="${esc(v.count??1)}"></td><td><input class="freq-minutes" type="number" min="0" step="1" value="${esc(v.minutes??10)}"></td><td><button type="button" class="secondary freq-remove" title="기본값 제거">삭제</button></td></tr>`}).join('');
 updateFrequencySelection();
}
const frequencyRows=$('frequencyDefaultRows');
function clearDropMarks(){frequencyRows.querySelectorAll('tr').forEach(r=>{r.style.boxShadow='';r.classList.remove('freq-dragging','freq-drop-target')});}
frequencyRows.addEventListener('dragstart',e=>{const grip=e.target.closest('.freq-grip');if(!grip){e.preventDefault();return;}const row=grip.closest('tr[data-benefit]');dragName=row.dataset.benefit;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragName);row.classList.add('freq-dragging');});
frequencyRows.addEventListener('dragover',e=>{const row=e.target.closest('tr[data-benefit]');if(!dragName||!row)return;e.preventDefault();e.dataTransfer.dropEffect='move';clearDropMarks();const rect=row.getBoundingClientRect();row.style.boxShadow=e.clientY<rect.top+rect.height/2?'inset 0 3px #2563eb':'inset 0 -3px #2563eb';});
frequencyRows.addEventListener('drop',e=>{e.preventDefault();const row=e.target.closest('tr[data-benefit]');if(!row||!dragName)return;const source=dragName,target=row.dataset.benefit;const rect=row.getBoundingClientRect();const after=e.clientY>=rect.top+rect.height/2;const sourceRow=[...frequencyRows.rows].find(r=>r.dataset.benefit===source);const sourceName=sourceRow?.querySelector('.freq-name').value.trim()||source;const targetName=row.querySelector('.freq-name').value.trim()||target;captureFrequencyEdits();dragName=null;clearDropMarks();if(sourceName!==targetName){const order=orderedNames().filter(n=>n!==sourceName);const index=order.indexOf(targetName);if(index<0)return;order.splice(index+(after?1:0),0,sourceName);frequencyOrder=order;frequencyRender();$('frequencyDefaultStatus').textContent='순서가 변경되었습니다. 「기본값 저장」을 눌러 적용하세요.';}});
frequencyRows.addEventListener('dragend',()=>{dragName=null;clearDropMarks()});
$('frequencySearch').oninput=()=>{captureFrequencyEdits();frequencyRender()};
$('addFrequencyRow').onclick=()=>{captureFrequencyEdits();const name=prompt('추가할 센터 급여명');if(!name?.trim())return;frequencyDefaults[encodeURIComponent(name.trim())]??={cycle:'일',count:1,minutes:10};frequencyExcluded=frequencyExcluded.filter(n=>n!==name.trim());$('frequencySearch').value=name.trim();frequencyRender();};
frequencyRows.addEventListener('change',e=>{if(!e.target.matches('.freq-select'))return;const name=e.target.closest('tr').dataset.benefit;if(e.target.checked)selectedFrequency.add(name);else selectedFrequency.delete(name);updateFrequencySelection()});
$('selectAllFrequency').addEventListener('change',e=>{frequencyRows.querySelectorAll('tr[data-benefit]').forEach(row=>{const name=row.dataset.benefit;if(e.target.checked)selectedFrequency.add(name);else selectedFrequency.delete(name);row.querySelector('.freq-select').checked=e.target.checked});updateFrequencySelection()});
$('deleteSelectedFrequency').onclick=()=>{const names=[...selectedFrequency];if(!names.length)return;if(!confirm(`선택한 급여 ${names.length}개를 삭제할까요? 저장 전까지는 Firebase에 반영되지 않습니다.`))return;captureFrequencyEdits();names.forEach(n=>{delete frequencyDefaults[encodeURIComponent(n)];frequencyOrder=frequencyOrder.filter(x=>x!==n);if(!frequencyExcluded.includes(n))frequencyExcluded.push(n)});selectedFrequency.clear();frequencyRender();$('frequencyDefaultStatus').textContent=`${names.length}개 삭제 대기 중 · 「기본값 저장」을 눌러 적용하세요.`;};
$('frequencyDefaultRows').onclick=e=>{if(!e.target.closest('.freq-remove'))return;const row=e.target.closest('tr');if(!confirm('이 급여의 기본 횟수 설정을 삭제할까요?'))return;delete frequencyDefaults[encodeURIComponent(row.dataset.benefit)];frequencyOrder=frequencyOrder.filter(n=>n!==row.dataset.benefit);selectedFrequency.delete(row.dataset.benefit);if(!frequencyExcluded.includes(row.dataset.benefit))frequencyExcluded.push(row.dataset.benefit);row.remove();updateFrequencySelection();$('frequencyDefaultStatus').textContent='변경사항을 적용하려면 기본값 저장을 누르세요.';};
$('saveFrequencyDefaults').onclick=async()=>{if(!isAdmin)return;captureFrequencyEdits();const order=orderedNames();try{$('frequencyDefaultStatus').textContent='저장 중…';await setDoc(freqRef,{values:frequencyDefaults,order,excluded:frequencyExcluded,updatedAt:serverTimestamp()});frequencyOrder=order;$('frequencyDefaultStatus').textContent='기본값과 급여 순서 저장 완료 · 직원 화면에 실시간 반영됩니다.';}catch(e){$('frequencyDefaultStatus').textContent='저장 실패: '+e.message;}};
// 권한 확인이 지연될 경우 무한 로딩 대신 확인 가능한 안내를 표시합니다.
let accessResolved=false;
const accessTimer=setTimeout(()=>{
 if(!accessResolved && $('adminAccess')){
  $('adminAccess').textContent='로그인 또는 관리자 권한 확인이 지연되고 있습니다. 새로고침 후에도 계속되면 브라우저 콘솔 오류를 확인해 주세요.';
 }
},8000);
window.addEventListener('error',event=>{
 if(!accessResolved && $('adminAccess')) $('adminAccess').textContent='페이지 실행 오류: '+(event.message||'알 수 없는 오류');
});
onAuthStateChanged(auth,async user=>{accessResolved=true;clearTimeout(accessTimer);if(unsub){unsub();unsub=null;}if(freqUnsub){freqUnsub();freqUnsub=null;}if(!user){$('adminAccess').textContent='로그인이 필요합니다. 로그인 페이지에서 다시 접속해 주세요.';return;}try{const u=await getDoc(doc(db,'users',user.uid));isAdmin=u.exists()&&u.data().role==='admin';$('adminAccess').hidden=isAdmin;$('adminWorkspace').hidden=!isAdmin;if(!isAdmin){$('adminAccess').textContent='관리자만 문구를 등록하거나 수정할 수 있습니다.';return;}watchGoals();freqUnsub=onSnapshot(freqRef,s=>{frequencyDefaults=s.exists()?s.data().values||{}:{};frequencyOrder=s.exists()&&Array.isArray(s.data().order)?s.data().order:[];frequencyExcluded=s.exists()&&Array.isArray(s.data().excluded)?s.data().excluded:[];selectedFrequency.clear();frequencyRender()},e=>$('frequencyDefaultStatus').textContent='불러오기 실패: '+e.message);unsub=onSnapshot(ref,s=>{entries=s.exists()?s.data().entries||[]:[];render();},e=>showStatus('불러오기 실패: '+e.message));}catch(e){$('adminAccess').textContent='권한 확인 실패: '+e.message;}});

const goalRef=doc(db,'portalSettings','benefitGoalDefaults');
let goalValues={},goalUnsub=null,goalsLoaded=false;
function renderGoalAdmin(){if($('goalAdminList').querySelector('.inline-editor'))return;const q=$('goalSearch').value.trim().toLowerCase();$('goalAdminList').innerHTML=Object.entries({...Object.fromEntries(Object.values(window.BENEFIT_TEXT_DEFAULTS).filter(x=>x.goal).map(x=>[encodeURIComponent(x.name),x.goal])),...goalValues}).filter(([k,v])=>(decodeURIComponent(k)+' '+v).toLowerCase().includes(q)).map(([k,v])=>`<article class="admin-mapping-item"><strong>${esc(decodeURIComponent(k))}</strong><p style="white-space:pre-wrap">${esc(v)}</p><div class="admin-mapping-actions"><button type="button" data-goal-edit="${esc(k)}">수정</button><button type="button" data-goal-delete="${esc(k)}">삭제</button></div></article>`).join('')||'<p class="empty">등록된 세부 목표가 없습니다.</p>';}
$('goalSearch').oninput=renderGoalAdmin;
$('saveGoal').onclick=async()=>{if(!isAdmin||!goalsLoaded)return;const n=$('goalName').value.trim(),v=$('goalText').value.trim();if(!n||!v)return alert('급여명과 세부 목표를 입력하세요.');try{await setDoc(goalRef,{values:{[encodeURIComponent(n)]:v},updatedAt:serverTimestamp()},{merge:true});$('goalAdminStatus').textContent='저장 완료';}catch(e){$('goalAdminStatus').textContent='저장 실패: '+e.message;}};
$('goalAdminList').onclick=async e=>{const b=e.target.closest('button');if(!b||!isAdmin||!goalsLoaded)return;const k=b.dataset.goalEdit||b.dataset.goalDelete;if(!k)return;if(b.dataset.goalEdit){inlineEdit(b.closest('article'),[{key:'text',label:'세부 목표',value:goalValues[k]??window.benefitDefaultText(decodeURIComponent(k),'goal'),multiline:true}],async v=>{if(!v.text)throw Error('세부 목표를 입력하세요.');await setDoc(goalRef,{values:{[k]:v.text},updatedAt:serverTimestamp()},{merge:true});goalValues[k]=v.text;},renderGoalAdmin);}else if(confirm('세부 목표를 삭제할까요?')){try{await updateDoc(goalRef,new FieldPath('values',k),deleteField());$('goalAdminStatus').textContent='삭제 완료';}catch(e){$('goalAdminStatus').textContent='삭제 실패: '+e.message;}}};
function watchGoals(){if(goalUnsub)goalUnsub();goalUnsub=onSnapshot(goalRef,s=>{goalValues=s.exists()?s.data().values||{}:{};goalsLoaded=true;renderGoalAdmin();},e=>$('goalAdminStatus').textContent='불러오기 실패: '+e.message);}

const autoRef=doc(db,'portalSettings','benefitAutoRules');let autoConfig=structuredClone(window.BENEFIT_AUTO_RULES);let autoUnsub=null;const autoKey=$('autoRuleKey');autoKey.innerHTML=Object.keys(autoConfig).map(k=>`<option>${esc(k)}</option>`).join('');function paintAuto(){const k=autoKey.value,q=$('autoRuleSearch').value.trim();$('autoRuleList').innerHTML=(window.BENEFIT_CATALOG||[]).filter(x=>x.name.includes(q)).map(x=>`<label style="display:flex;gap:8px;padding:7px"><input style="width:auto" type="checkbox" data-auto="${esc(x.name)}" ${(autoConfig[k]||[]).includes(x.name)?'checked':''}>${esc(x.name)}</label>`).join('');$('autoRuleList').querySelectorAll('[data-auto]').forEach(x=>x.onchange=()=>{const n=x.dataset.auto;autoConfig[k]=x.checked?[...new Set([...(autoConfig[k]||[]),n])]:autoConfig[k].filter(y=>y!==n)});}autoKey.onchange=paintAuto;$('autoRuleSearch').oninput=paintAuto;$('autoRuleSave').onclick=async()=>{if(!isAdmin)return;try{await setDoc(autoRef,{rules:{...autoConfig,__gradeV2:true,__gradeV3:true},updatedAt:serverTimestamp()});$('autoRuleStatus').textContent='저장 완료';}catch(e){$('autoRuleStatus').textContent=e.message;}};onAuthStateChanged(auth,async u=>{if(autoUnsub)autoUnsub();if(!u)return;const snap=await getDoc(doc(db,'users',u.uid));if(snap.data()?.role!=='admin')return;autoUnsub=onSnapshot(autoRef,s=>{autoConfig=window.mergeBenefitRules(s.data()?.rules||{});delete autoConfig.__gradeV2;delete autoConfig.__gradeV3;paintAuto()},e=>$('autoRuleStatus').textContent=e.message);});
