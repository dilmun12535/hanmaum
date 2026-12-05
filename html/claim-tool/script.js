const S={first:null,second:null,firstRows:[],secondRows:[],rows:[],months:[],people:[],selectedPerson:""};
const $=id=>document.getElementById(id);
const E={first:$("firstFile"),second:$("secondFile"),firstName:$("firstName"),secondName:$("secondName"),firstStatus:$("firstStatus"),secondStatus:$("secondStatus"),analyze:$("analyzeBtn"),reset:$("resetBtn"),download:$("downloadBtn"),monthBar:$("monthBar"),month:$("monthSelect"),prev:$("prevMonth"),next:$("nextMonth"),main:$("mainGrid"),peopleBody:$("peopleBody"),peopleFoot:$("peopleFoot"),search:$("personSearch"),title:$("title"),subtitle:$("subtitle"),copayRate:$("copayRate"),notifyBase:$("notifyBase"),attend:$("attendCount"),lateExtraTotal:$("lateExtraTotal"),billingBase:$("billingBase"),monthlyAmount:$("monthlyAmount"),secondFileAmount:$("secondFileAmount"),amountDiff:$("amountDiff"),amountStatus:$("amountStatus"),billingGuide:$("billingGuide"),thead:$("thead"),tbody:$("tbody"),statusHead:$("statusHead"),statusBody:$("statusBody")};

E.first.onchange=e=>setFile("first",e.target.files[0]);E.second.onchange=e=>setFile("second",e.target.files[0]);E.analyze.onclick=analyze;E.reset.onclick=()=>location.reload();E.month.onchange=()=>{renderPeople();renderDetail()};E.prev.onclick=()=>move(-1);E.next.onclick=()=>move(1);E.search.oninput=renderPeople;E.download.onclick=download;

function setFile(type,file){S[type]=file||null;E[type+"Name"].textContent=file?.name||"선택된 파일 없음";E[type+"Status"].textContent=file?"파일 선택 완료":"대기 중"}

async function analyze(){
 if(!S.first||!S.second){alert("두 파일을 모두 선택해주세요.");return}
 E.analyze.disabled=true;
 try{
  const[a,b]=await Promise.all([readBook(S.first),readBook(S.second)]);
  S.firstRows=parseFirst(a);S.secondRows=parseSecond(b);S.rows=combine(S.firstRows,S.secondRows);
  S.months=[...new Set(S.rows.map(r=>r.date.slice(0,7)))].sort();
  S.people=[...new Map(S.rows.map(r=>[r.key,{key:r.key,name:r.name,cert:r.cert||""}])).values()].sort((a,b)=>a.name.localeCompare(b.name,"ko")||(a.cert||"").localeCompare(b.cert||""));
  E.month.innerHTML=S.months.map(m=>`<option value="${m}">${m.slice(0,4)}년 ${Number(m.slice(5))}월</option>`).join("");
  if(S.months.length)E.month.value=S.months.at(-1);
  S.selectedPerson=S.people[0]?.key||"";
  E.firstStatus.textContent=`${a.SheetNames.length}개 시트 · ${S.firstRows.length}건`;
  E.secondStatus.textContent=`${b.SheetNames.length}개 시트 · ${S.secondRows.length}건`;
  E.monthBar.classList.remove("hidden");E.main.classList.remove("hidden");E.download.disabled=false;renderPeople();renderDetail();
 }catch(err){console.error(err);alert(err.message||"분석 오류")}finally{E.analyze.disabled=false}
}

function parseFirst(book){
 const out=[];
 book.SheetNames.forEach(sn=>{
  const rows=XLSX.utils.sheet_to_json(book.Sheets[sn],{header:1,defval:"",raw:true});
  let certCol=-1,birthCol=-1;
  rows.forEach(r=>{const headers=r.map(v=>txt(v).replace(/\s/g,""));const ci=headers.findIndex(v=>v.includes("인정번호")),bi=headers.findIndex(v=>v.includes("생년월일")||v==="생일");if(ci>=0)certCol=ci;if(bi>=0)birthCol=bi;
   const date=pDate(r?.[0]),st=pTime(r?.[1]),en=pTime(r?.[2]),name=cName(r?.[3]),cert=cleanCert(r?.[certCol>=0?certCol:4]),birth=birthCol>=0?birthDate(r[birthCol]):birthDate(txt(r[3]).match(/\(([^)]+)\)/)?.[1]);if(date&&validName(name)&&(st||en))out.push({name,cert,birth,key:personKey(name,cert,birth),date,start:st,end:en,sheet:sn})});
 });
 return unique(out,r=>`${r.key}|${r.date}|${r.start}|${r.end}`);
}

function parseSecond(book){
 const out=[];
 book.SheetNames.forEach(sn=>{
  const rows=XLSX.utils.sheet_to_json(book.Sheets[sn],{header:1,defval:"",raw:true});if(!rows.length)return;
  const meta=findMeta(rows,sn),h=findHeader(rows);if(!h)return;
  for(let i=h.row+1;i<rows.length;i++){
   const r=rows[i]||[],date=pDate(r[h.date]);if(!date)continue;
   const tr=pRange(r[h.time]),rowName=h.name>=0&&validName(cName(r[h.name]))?cName(r[h.name]):meta.name;
   if(!validName(rowName))continue;
   out.push({
     name:rowName,cert:meta.cert||"",birth:meta.birth,key:personKey(rowName,meta.cert,meta.birth),date,start:tr.start,end:tr.end,status:detectStatus(r),grade:meta.grade,copayRate:meta.copayRate||"",sheet:sn,
     totalAmount:parseMoney(h.total>=0?r[h.total]:""),
     providedDuration:parseProvidedDuration(h.provided>=0?r[h.provided]:""),
     components:[h.general,h.night,h.saturday,h.holiday].every(c=>c>=0&&txt(r[c])!=="")?{base:parseMoney(r[h.general]),night:parseMoney(r[h.night]),saturday:parseMoney(r[h.saturday]),holiday:parseMoney(r[h.holiday])}:null
   });
  }
 });
 return unique(out,r=>`${r.key}|${r.date}|${r.status}|${r.start}|${r.end}`);
}

function findHeader(rows){
 for(let i=0;i<Math.min(rows.length,40);i++){
  const r=(rows[i]||[]).map(v=>txt(v).replace(/\s+/g,""));
  const d=r.findIndex(v=>v==="날짜"||v.includes("이용일"));
  const t=r.findIndex(v=>v.includes("서비스시간")||v.includes("이용시간"));
  const n=r.findIndex(v=>v==="수급자명"||v==="고객명"||v==="성명");
  const total=r.findIndex(v=>v==="급여총액"||v.includes("급여총액"));
  const provided=r.findIndex(v=>v.includes("제공시간"));
  if(d>=0&&t>=0)return{row:i,date:d,time:t,name:n,total,provided,general:r.indexOf("일반"),night:r.indexOf("야간"),saturday:r.indexOf("토요일"),holiday:r.indexOf("공휴일")}
 }
 return null
}
function findMeta(rows,sn){
 let name="",grade="",cert="",copayRate="",birth="";
 for(let i=0;i<Math.min(rows.length,20);i++){const r=rows[i]||[];for(let j=0;j<r.length;j++){const v=txt(r[j]).replace(/\s+/g,"");
  if(!name&&["수급자","수급자명","고객명","성명","대상자"].some(k=>v.includes(k))){for(let o=1;o<=4;o++){const n=cName(r[j+o]);if(validName(n)){name=n;break}}}
  if(!birth&&v.includes("생년월일")){birth=birthDate(v.replace(/^.*생년월일[:：]?/,""));for(let o=1;!birth&&o<=4;o++)birth=birthDate(r[j+o]);}
  if(!grade&&v==="등급"){for(let o=1;o<=3;o++){const g=txt(r[j+o]).replace(/\s+/g,"");if(/^[1-5]등급$|인지지원등급/.test(g)){grade=g;break}}}
  if(!cert&&(v.includes("인정번호")||v.includes("장기요양인정번호"))){for(let o=1;o<=4;o++){const c=cleanCert(r[j+o]);if(c){cert=c;break}}}
  if(!copayRate&&v.includes("본인부담률")){
    for(let o=1;o<=4;o++){
      const c=txt(r[j+o]).trim();
      if(c && !c.includes("본인부담률")){
        copayRate=normalizeCopayRate(c);
        if(copayRate) break;
      }
    }
  }
 }}
 if(!name){const n=cName(sn.replace(/^(report|page)\s*\d*/i,""));if(validName(n))name=n}
 return{name,grade,cert,copayRate,birth}
}
function detectStatus(r){const a=(r||[]).map(v=>txt(v).replace(/\s+/g,""));if(a.some(v=>v.includes("결석")))return"결석";if(a.some(v=>v.includes("미이용")))return"미이용";return"출석"}


function normalizeCopayRate(value){
 const t=txt(value).replace(/\s+/g," ").trim();
 if(!t)return"";
 const pct=t.match(/(\d+(?:\.\d+)?)\s*%/);
 if(pct){
   const prefix=t.replace(pct[0],"").trim();
   return prefix ? `${prefix} ${pct[1]}%` : `${pct[1]}%`;
 }
 // 숫자만 저장된 경우 0.15 / 15 등을 모두 처리
 const n=Number(String(value).replace(/[^\d.]/g,""));
 if(Number.isFinite(n)&&n>0){
   const p=n<=1 ? n*100 : n;
   return `${Number.isInteger(p)?p:p.toFixed(1)}%`;
 }
 return t;
}

function cleanCert(v){const t=txt(v).replace(/\s+/g,"").toUpperCase();return /^L?\d{8,12}$/.test(t)?t.replace(/^L?/,"L"):"";}
function birthDate(v){let t=txt(v),d="";if(/^\d{8}$/.test(t))d=pDate(t.slice(0,4)+"-"+t.slice(4,6)+"-"+t.slice(6));else d=pDate(v);if(!d){const m=t.match(/^(\d{2})[.\/-]?(\d{2})[.\/-]?(\d{2})$/);if(m)d=`${Number(m[1])>26?19:20}${m[1]}-${m[2]}-${m[3]}`;}if(!d)return "";const [y,m,day]=d.split("-").map(Number),x=new Date(y,m-1,day);return y>=1900&&y<=2026&&x.getMonth()===m-1&&x.getDate()===day?d:"";}
function baseName(n){return nName(n).replace(/[a-z]+$/i,"");}
function personKey(name,cert,birth){return cert?`cert:${cert}`:`name:${nName(name)}|${birth||""}`;}
function reconcile(first,second){
 const people=[...new Map(second.map(r=>[r.key,r])).values()];
 const plans=[...new Map(first.map(r=>[r.key,r])).values()];
 const links=new Map();
 for(const f of plans){
  const compatible=p=>!(f.cert&&p.cert&&f.cert!==p.cert)&&!(f.birth&&p.birth&&f.birth!==p.birth);
  const exact=f.cert?people.filter(p=>p.cert===f.cert):[];
  const same=people.filter(p=>baseName(p.name)===baseName(f.name)&&compatible(p));
  const born=f.birth?same.filter(p=>p.birth===f.birth):[];
  const named=same.filter(p=>nName(p.name)===nName(f.name));
  const peers=plans.filter(p=>baseName(p.name)===baseName(f.name));
  const candidates=exact.length?exact:born.length?born:(named.length===1&&same.length===1&&peers.length===1?named:(same.length===1&&peers.length===1?same:[]));
  if(candidates.length===1)links.set(f.key,candidates[0]);
 }
 // Do not collapse distinct plan identities onto one actual identity.
 const counts=new Map();for(const p of links.values())counts.set(p.key,(counts.get(p.key)||0)+1);
 return first.map(r=>{const p=links.get(r.key);return p&&counts.get(p.key)===1?{...r,key:p.key,name:p.name,cert:p.cert||r.cert,birth:p.birth||r.birth}:r;});
}

function combine(first,second){
 const fm=group(reconcile(first,second)),sm=group(second),keys=new Set([...fm.keys(),...sm.keys()]),out=[];
 [...keys].sort().forEach(k=>{
  const f=fm.get(k),s=sm.get(k),x=s||f;if(!x)return;
  const fd=f?.start&&f?.end?duration(f.start,f.end):null;
  const serviceDuration=s?.start&&s?.end?duration(s.start,s.end):null;
  // 예상급여비용의 제공시간은 직원동행 없는 외출 등이 이미 차감된 최종 청구 이용시간이다.
  // 값이 있으면 서비스 시작~종료 단순 차이보다 제공시간을 우선하여 수가 구간을 판정한다.
  const sd=s?.providedDuration!=null?s.providedDuration:serviceDuration;
  const billingEnd=s?.end||"";
  const deductedMinutes=s?.status==="출석"&&serviceDuration!=null&&sd!=null?Math.max(0,serviceDuration-sd):0;
  const plannedRate=rate(fd),actualRate=rate(sd),rateMatch=!!(f&&s&&plannedRate&&actualRate&&plannedRate===actualRate);
  const late=s?.status==="출석"&&s?.end&&mins(s.end)>1080;
  out.push({
   name:x.name,cert:s?.cert||f?.cert||"",key:x.key,date:x.date,grade:s?.grade||"",copayRate:s?.copayRate||"",
   firstStart:f?.start||"",firstEnd:f?.end||"",secondStart:s?.start||"",secondEnd:s?.end||"",billingEnd,deductedMinutes,
   status:s?.status||"",plannedDuration:fd,actualDuration:sd,plannedRate,actualRate,rateMatch,late,
   suggestion:suggest(f,s,plannedRate,actualRate),totalAmount:s?.totalAmount||0,components:s?.components||null
  });
 });
 applyAverage(out);return out
}
function group(rows){const m=new Map();rows.forEach(r=>{const k=`${r.key}|${r.date}`;if(!m.has(k))m.set(k,r);else{const e=m.get(k),rank={출석:3,결석:2,미이용:1};if((rank[r.status]||0)>(rank[e.status]||0)||(r.end&&(!e.end||r.end>e.end)))m.set(k,r)}});return m}

function suggest(f,s,planRate,actualRate){
 if(!f||!s||!planRate||!actualRate||planRate===actualRate)return"";
 const actual=`${s.start||"-"}~${s.end||"-"}`;
 if(!f.start||!f.end||!s.start||!s.end)return`실제 ${actual} 반영`;
 const diff=duration(s.start,s.end)-duration(f.start,f.end);
 const sign=diff>0?"+":"";
 return`실제 ${actual} (${sign}${diff}분)`;
}

function isAverageWeekday(date){return ["월","화","수","목","금"].includes(weekday(date));}
function weekdayNotify(rows){
 const patterns=new Map();
 rows.forEach(r=>{if(!isAverageWeekday(r.date)||!r.firstStart||!r.firstEnd)return;const k=`${r.firstStart}|${r.firstEnd}`;if(!patterns.has(k))patterns.set(k,{start:r.firstStart,end:r.firstEnd,count:0});patterns.get(k).count++;});
 return [...patterns.values()].sort((a,b)=>b.count-a.count)[0]||null;
}
function lateAverage(rows,notify){
 const base=notify?rate(duration(notify.start,notify.end)):"";
 const eligible=rows.filter(r=>base&&r.status==="출석"&&r.secondStart&&r.secondEnd&&mins(r.secondEnd)>1080&&isAverageWeekday(r.date)&&r.actualRate===base&&(!r.plannedRate||r.plannedRate===base));
 const total=eligible.reduce((sum,r)=>sum+mins(r.secondEnd)-1080,0);
 return {count:eligible.length,total,avg:eligible.length?Math.round(total/eligible.length):0,dates:new Set(eligible.map(r=>r.date))};
}
function applyAverage(rows){
 const groups=new Map();
 rows.forEach(r=>{const k=`${r.key}|${r.date.slice(0,7)}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);});
 groups.forEach(list=>{const x=lateAverage(list,weekdayNotify(list));list.forEach(r=>{r.attendCount=x.count;r.lateExtra=x.total;r.avgLate=x.count?clock(1080+x.avg):"";r.averageIncluded=x.dates.has(r.date);});});
}

const RATE_TABLE_2026 = {
  "3~6시간": {
    "1등급": 41820, "2등급": 38720, "3등급": 35740, "4등급": 34120, "5등급": 32490, "인지지원등급": 32490
  },
  "6~8시간": {
    "1등급": 56060, "2등급": 51930, "3등급": 47940, "4등급": 46300, "5등급": 44650, "인지지원등급": 44650
  },
  "8~10시간": {
    "1등급": 69730, "2등급": 64590, "3등급": 59640, "4등급": 58010, "5등급": 56360, "인지지원등급": 56360
  },
  "10~13시간": {
    "1등급": 76820, "2등급": 71160, "3등급": 65750, "4등급": 64090, "5등급": 62460, "인지지원등급": 56360
  },
  "13시간 초과": {
    "1등급": 82370, "2등급": 76310, "3등급": 70500, "4등급": 68860, "5등급": 67240, "인지지원등급": 56360
  }
};

function normalizeGrade(grade){
  const g=txt(grade).replace(/\s+/g,"");
  if(/^[1-5]등급$/.test(g)) return g;
  if(["6","6등급","인지지원","인지지원등급"].includes(g)) return "인지지원등급";
  return "";
}

function getUnitPrice(rateName, grade){
  if(rateName==="미이용") return 0;
  const g=normalizeGrade(grade);
  if(rateName==="3시간 미만") return Math.round((RATE_TABLE_2026["3~6시간"]?.[g] || 0)*0.8/10)*10;
  return RATE_TABLE_2026[rateName]?.[g] || 0;
}

function formatWon(value){
  const n=Number(value)||0;
  return `${n.toLocaleString("ko-KR")}원`;
}

function nightAddition(unit,start,end,provided){
 if(!unit||!start||!end||!(provided>0))return 0;
 const a=mins(start),b=mins(end);
 if(b<a)return 0; // 자정 경과는 별도 확인 대상
 const late=Math.min(provided,Math.max(0,b-Math.max(a,1080)));
 const minimum={"3~6시간":180,"6~8시간":360,"8~10시간":480,"10~13시간":600,"13시간 초과":780}[rate(provided)];
 // 3시간 미만은 기준 미확인: 기존 실제 제공분수 방식 유지.
 return Math.round(unit*0.2*late/(minimum||provided)/10)*10;
}
function buildBillingPlan(rows){
 const grade=normalizeGrade(rows.find(r=>r.grade)?.grade||"");
 const notify=weekdayNotify(rows);
 const average=lateAverage(rows,notify);
 const lateExtraTotal=average.total;
 const attendanceCount=average.count;
 const avgExtra=average.avg;

 const baseStart=notify?.start||"", baseEnd=notify?.end||"";
 const baseDuration=baseStart&&baseEnd?duration(baseStart,baseEnd):null;
 const baseRate=rate(baseDuration);
 // 동일 수가·등급 통합: 실제 야간 서비스가 있는 날짜는 별도 그룹으로 유지.
 const groups=new Map(), planRows=[];
 rows.filter(r=>r.status==="출석"&&r.secondStart&&r.secondEnd&&r.actualDuration>0).sort((a,b)=>a.date.localeCompare(b.date)).forEach(r=>{
   const late=mins(r.secondEnd)>1080;
   const key=JSON.stringify([r.actualRate,normalizeGrade(r.grade)||grade,late]);
   if(!groups.has(key))groups.set(key,{type:late?"야간 이용":"일반 이용",rate:r.actualRate,grade:r.grade,dates:new Set(),records:[],lateMinutes:0});
   const p=groups.get(key);p.dates.add(r.date);p.records.push(r);p.lateMinutes+=Math.max(0,mins(r.secondEnd)-1080);
 });
 for(const p of groups.values()){
   const records=p.records;
   p.deductedMinutes=records.reduce((n,r)=>n+(r.deductedMinutes||0),0);
   p.deductedCount=records.filter(r=>r.deductedMinutes>0).length;
   p.duration=Math.round(records.reduce((n,r)=>n+r.actualDuration,0)/records.length);
   // 대표 종료시간은 실제 기록 평균, 시작시간은 제공분수로 환산. 원본은 그대로 유지.
   const end=Math.round(records.reduce((n,r)=>n+mins(r.secondEnd),0)/records.length);
   p.end=clock(end);p.start=clock(end-p.duration);
   p.timeReview=p.deductedCount>0;
   planRows.push(p);
 }
 planRows.sort((a,b)=>a.duration-b.duration||a.type.localeCompare(b.type,"ko"));
 // 미이용 적기통보 유효성
 const unused=rows.filter(r=>r.status==="미이용");
 const validUnused=unused.filter(r=>{
   const isWeekday=weekday(r.date)!=="토"&&weekday(r.date)!=="일";
   const hasPriorPlan=!!(r.firstStart&&r.firstEnd);
   return isWeekday&&hasPriorPlan;
 });
 const invalidUnused=unused.filter(r=>!validUnused.includes(r));

 // 미이용은 해당 계획 수가별로 묶어서 정상 단가의 50% 청구
 const unusedByRate=new Map();
 unused.forEach(r=>{
   const plannedDur=(r.firstStart&&r.firstEnd)?duration(r.firstStart,r.firstEnd):null;
   const g=normalizeGrade(r.grade)||grade;
   const matchingRates=Object.keys(RATE_TABLE_2026).filter(k=>Math.round(getUnitPrice(k,g)/20)*10===r.totalAmount);
   const planned=r.plannedRate||rate(plannedDur)||baseRate;
   const rateName=matchingRates.includes(planned)?planned:matchingRates.length===1?matchingRates[0]:planned;
   if(!rateName||(!validUnused.includes(r)&&!matchingRates.length))return;
   if(!unusedByRate.has(rateName))unusedByRate.set(rateName,[]);
   unusedByRate.get(rateName).push(r);
 });
 [...unusedByRate.entries()].forEach(([rateName,list])=>{
   const sample=list[0];
   planRows.push({
     type:"미이용",
     start:sample.firstStart||notify?.start||"",
     end:sample.firstEnd||notify?.end||"",
     duration:(sample.firstStart&&sample.firstEnd)?duration(sample.firstStart,sample.firstEnd):baseDuration,
     rate:rateName,
     dates:new Set(list.map(r=>r.date)),
     note:`${rateName} 미이용 50%`
   });
 });

 const rowByDate=new Map(rows.map(r=>[r.date,r]));

 planRows.forEach(p=>{
   p.fullUnitPrice=getUnitPrice(p.rate,p.grade||grade);
   p.unitPrice=p.type==="미이용" ? Math.round(p.fullUnitPrice/20)*10 : p.fullUnitPrice;
   p.referenceSubtotal=p.unitPrice*p.dates.size;
   p.secondFileSubtotal=[...p.dates].reduce((sum,date)=>sum+(rowByDate.get(date)?.totalAmount||0),0);
   const daily=[...p.dates].map(date=>rowByDate.get(date));
   p.actualEstimatedAddition=p.type==="미이용"?0:daily.reduce((sum,r)=>sum+nightAddition(p.fullUnitPrice,r?.secondStart,r?.secondEnd,r?.actualDuration),0);
   p.summaryEstimatedAddition=p.type==="미이용"?0:nightAddition(p.fullUnitPrice,p.start,p.end,p.duration)*p.dates.size;
   p.estimatedAddition=p.summaryEstimatedAddition;
   p.calculatedSubtotal=p.referenceSubtotal+p.estimatedAddition;
   p.amountDiff=p.secondFileSubtotal-p.calculatedSubtotal;
 });
 // 두 번째 파일에 미이용이 있을 때만 적기통보 여부와 무관하게 한 행으로 표시한다.
 const parts=planRows.filter(p=>p.type==="미이용");
 const covered=new Set(parts.flatMap(p=>[...p.dates]));
 const pendingUnused=unused.filter(r=>!covered.has(r.date));
 const pendingDates=new Set(pendingUnused.map(r=>r.date));
 const pendingAmount=pendingUnused.reduce((n,r)=>n+(r.totalAmount||0),0);
 const amount=parts.reduce((n,p)=>n+p.calculatedSubtotal,0)+pendingAmount;
 const original=unused.reduce((n,r)=>n+(r.totalAmount||0),0);
 const rates=[...new Set(parts.map(p=>p.rate))];
 const units=[...new Set(parts.map(p=>p.unitPrice))];
 const uniform=parts.length===1&&!pendingUnused.length;
 for(let i=planRows.length-1;i>=0;i--)if(planRows[i].type==="미이용")planRows.splice(i,1);
 if(unused.length) planRows.push({type:"미이용",pending:pendingUnused.length>0||invalidUnused.length>0,pendingDates:new Set([...pendingDates,...invalidUnused.map(r=>r.date)]),start:uniform?parts[0].start:"",end:uniform?parts[0].end:"",duration:uniform?parts[0].duration:null,rate:rates.length===1?rates[0]:rates.length?"복수 수가":"-",dates:new Set(unused.map(r=>r.date)),unitPrice:uniform?units[0]:0,referenceSubtotal:amount,secondFileSubtotal:original,actualEstimatedAddition:0,estimatedAddition:0,calculatedSubtotal:amount,amountDiff:original-amount});
 const secondFileMonthlyAmount=rows.reduce((sum,r)=>sum+((r.status==="출석"||r.status==="미이용")?(r.totalAmount||0):0),0);
 // 대표시간 기준 예상액: 실제 평균의 내림/올림 후보만 비교한다.
 // 실제 일별 기록은 변경하지 않으며 대표시간은 청구 확정값이 아니다.
 const nightRows=planRows.filter(p=>p.type==="야간 이용");
 const fixed=planRows.filter(p=>p.type!=="야간 이용").reduce((n,p)=>n+p.calculatedSubtotal,0);
 let states=[{sum:fixed,choices:[],distance:0}];
 for(const p of nightRows){
   const mean=p.records.reduce((n,r)=>n+mins(r.secondEnd),0)/p.records.length;
   const candidates=[...new Set([Math.floor(mean),Math.ceil(mean)])].filter(e=>e>1080&&e-p.duration>=0).map(e=>{
     const start=clock(e-p.duration),end=clock(e);
     const addition=nightAddition(p.fullUnitPrice,start,end,p.duration)*p.dates.size;
     return {start,end,addition,total:p.referenceSubtotal+addition,distance:Math.abs(e-mean)};
   });
   if(!candidates.length)candidates.push({start:p.start,end:p.end,addition:p.summaryEstimatedAddition,total:p.referenceSubtotal+p.summaryEstimatedAddition,distance:0});
   const next=new Map();
   for(const st of states)for(const c of candidates){
     const v={sum:st.sum+c.total,choices:[...st.choices,c],distance:st.distance+c.distance};
     if(!next.has(v.sum)||next.get(v.sum).distance>v.distance)next.set(v.sum,v);
   }
   states=[...next.values()];
 }
 const rank=st=>{const d=secondFileMonthlyAmount-st.sum;return d>=0&&d<500?0:d>=0?1:2;};
 states.sort((a,b)=>rank(a)-rank(b)||Math.abs(secondFileMonthlyAmount-a.sum)-Math.abs(secondFileMonthlyAmount-b.sum)||a.distance-b.distance);
 nightRows.forEach((p,i)=>{
   const c=states[0].choices[i];p.start=c.start;p.end=c.end;
   p.summaryEstimatedAddition=c.addition;p.estimatedAddition=c.addition;
   p.calculatedSubtotal=c.total;p.amountDiff=p.secondFileSubtotal-c.total;
 });
 const monthlyAmount=planRows.reduce((sum,p)=>sum+p.calculatedSubtotal,0);
 const monthlyAmountDiff=secondFileMonthlyAmount-monthlyAmount;
 const hasLate=rows.some(r=>r.late);
 const amountOk=monthlyAmountDiff>=0&&monthlyAmountDiff<500;

 return{
   grade,
   notify,
   attendanceCount,
   lateExtraTotal,
   avgExtra,
   baseStart,
   baseEnd,
   baseDuration,
   baseRate,
   planRows,
   monthlyAmount,
   secondFileMonthlyAmount,
   monthlyAmountDiff,
   hasLate,
   amountOk,
   unusedCount:unused.length,
   invalidUnusedCount:pendingUnused.length
 };
}

function renderPeople(){
 const month=E.month.value,q=E.search.value.trim();
 const rows=S.people.map(person=>{
   const r=S.rows.filter(x=>x.key===person.key&&x.date.startsWith(month));
   return{
     ...person,
     grade:r.find(x=>x.grade)?.grade||"-",
     copayRate:r.find(x=>x.copayRate)?.copayRate||"-",
     plan:r.filter(x=>x.firstStart||x.firstEnd).length,
     mov:r.filter(x=>x.secondStart||x.secondEnd||x.status).length
   };
 }).filter(x=>!q||x.name.includes(q)||x.cert.includes(q));
 E.peopleBody.innerHTML=rows.map((x,i)=>`
   <tr data-key="${esc(x.key)}" class="${x.key===S.selectedPerson?"active":""}">
    <td>${i+1}</td><td class="name"><b>${esc(x.name)}</b>${x.cert?`<small class="cert-mini">${esc(x.cert)}</small>`:""}</td>
    <td>${esc(x.grade)}</td><td class="copay-cell">${esc(x.copayRate)}</td><td>${x.plan}</td><td>${x.mov}</td>
   </tr>`).join("");
 [...E.peopleBody.querySelectorAll("tr")].forEach(tr=>tr.onclick=()=>{S.selectedPerson=tr.dataset.key;renderPeople();renderDetail()});
 E.peopleFoot.textContent=`전체 ${rows.length}명 · 동명이인은 인정번호로 구분`;
}

function renderDetail(){
 const month=E.month.value,personKeyValue=S.selectedPerson;if(!month||!personKeyValue)return;
 const rows=S.rows.filter(r=>r.key===personKeyValue&&r.date.startsWith(month));
 const person=rows[0]?.name||"";
 const [y,m]=month.split("-").map(Number),days=new Date(y,m,0).getDate();
 const billing=buildBillingPlan(rows);

 E.title.textContent=`${person} · ${y}년 ${m}월`;
 E.subtitle.textContent="전달 적기통보 → 실제 이용결과 → 다음 달 청구용 일정 자동 구성";

 const notifyText=billing.notify?`${billing.notify.start}~${billing.notify.end}`:"-";
 const baseText=billing.baseStart&&billing.baseEnd?`${billing.baseStart}~${billing.baseEnd}`:"-";

 E.copayRate.textContent=rows.find(r=>r.copayRate)?.copayRate||"-";
 E.notifyBase.textContent=notifyText;
 E.attend.textContent=`${billing.attendanceCount}일`;
 E.lateExtraTotal.textContent=`${billing.lateExtraTotal}분`;
 E.billingBase.textContent=baseText;
 E.monthlyAmount.textContent=formatWon(billing.monthlyAmount);
 $("baseAmount").textContent=formatWon(billing.planRows.reduce((n,p)=>n+p.referenceSubtotal,0));
 $("nightAmount").textContent=formatWon(billing.planRows.reduce((n,p)=>n+p.estimatedAddition,0));
 E.secondFileAmount.textContent=formatWon(billing.secondFileMonthlyAmount);
 E.amountDiff.textContent=`${billing.monthlyAmountDiff>=0?"+":""}${billing.monthlyAmountDiff.toLocaleString("ko-KR")}원`;
 E.amountStatus.textContent=billing.invalidUnusedCount?"미이용 적기통보 확인 필요":billing.monthlyAmountDiff<0?"원본 초과 · 한도 확인 필요":billing.monthlyAmountDiff>=500?"500원 이상 · 산정 불일치":"0~499원 · 추정 허용 범위";
 E.amountStatus.className=billing.amountOk&&!billing.invalidUnusedCount?"amount-ok":"amount-error";
 E.amountDiff.className=!billing.amountOk?"amount-error":"";
 E.billingGuide.textContent=`동일 수가·등급을 요일과 관계없이 통합합니다. 실제 18시 이후 이용일은 별도 행으로 구분하며 야간가산과 예상 총액은 표시된 대표시간과 횟수로 계산합니다. 대표시간은 실제 평균의 분 단위 내림·올림 후보 중 산정합니다. 실제 일별 기록은 별도로 유지하며 공단 산정 결과와 차이가 있을 수 있습니다. 미이용은 두 번째 파일에 있는 경우 별도 표시합니다. 차액 목표는 0~499원이며 실제 평균 후보에서 원본 이하의 가장 가까운 금액을 우선합니다. 불가능하면 실제 추정 차액을 표시합니다. 대표시간은 참고용이며 실제 청구 기준 및 월 한도액을 확인해야 합니다.`;

 // 공통 날짜 헤더
 let h='<tr>'+
   '<th class="fixed-col col-type">구분</th>'+
   '<th class="fixed-col col-start">대표 시작시간</th>'+
   '<th class="fixed-col col-end">대표 종료시간</th>'+
   '<th class="fixed-col col-duration">제공시간</th>'+
   '<th class="fixed-col col-rate">수가</th>'+
   '<th class="fixed-col col-unit">단가</th>'+
   '<th class="fixed-col col-count">횟수</th>'+
   '<th class="fixed-col col-amount">예상금액</th>'+
   '<th class="fixed-col col-secondamt">2번째금액</th>'+
   '<th class="fixed-col col-diffamt">차이</th>';

 for(let d=1;d<=days;d++){
   const dt=`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
   const w=weekday(dt);
   h+=`<th class="day-head ${w==="토"?"sat":w==="일"?"sun":""}">${d}<br>(${w})</th>`;
 }
 h+="</tr>";
 E.thead.innerHTML=h;

 E.tbody.innerHTML=billing.planRows.map((p,idx)=>{
   let s='<tr>';
   const typeLabel=p.pending?"미이용":p.type==="기본"?"평일 기본":p.type==="미이용"?"미이용":p.type==="추가"?"평일 추가":p.type;
   s+=`<td class="fixed-col col-type ${p.type==="미이용"?"unused-row-label":""}">${typeLabel}</td>`;
   s+=`<td class="fixed-col col-start"><b>${p.start||"-"}</b></td>`;
   s+=`<td class="fixed-col col-end"><b>${p.end||"-"}</b>${p.timeReview?`<span class="day-note" style="color:#b45309">${p.deductedMinutes?`차감 ${p.deductedMinutes}분 (${p.deductedCount}일)`:"시간 확인 필요"}</span>`:""}</td>`;
   s+=`<td class="fixed-col col-duration">${p.duration==null?"-":fmtDur(p.duration)}</td>`;
   s+=`<td class="fixed-col col-rate">${p.type==="미이용"?(p.dates.size===0?"-":`${rateCell(p.rate)}<span class="unused-badge">${p.pending?"확인 필요":"50%"}</span>`):rateCell(p.rate)}</td>`;
   s+=`<td class="fixed-col col-unit">${p.unitPrice?formatWon(p.unitPrice):p.type==="미이용"?(p.dates.size?"-":"0원"):"미확인"}</td>`;
   s+=`<td class="fixed-col col-count"><b>${p.dates.size}</b></td>`;
   s+=`<td class="fixed-col col-amount"><b>${formatWon(p.calculatedSubtotal)}</b><span class="day-note">가산 합계 ${formatWon(p.estimatedAddition)}</span></td>`;
   s+=`<td class="fixed-col col-secondamt"><b>${formatWon(p.secondFileSubtotal)}</b></td>`;
   const rowDiff=p.secondFileSubtotal-p.calculatedSubtotal;
   s+=`<td class="fixed-col col-diffamt ${(rowDiff<0||rowDiff>=500)?"amount-error":"amount-ok"}"><b>${((rowDiff>=0?"+":"")+rowDiff.toLocaleString("ko-KR")+"원")}</b></td>`;

   for(let d=1;d<=days;d++){
     const dt=`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
     const checked=p.dates.has(dt);
     s+=checked && p.pendingDates?.has(dt) ? `<td><span class="mini-check" style="background:#f59e0b;color:white" title="적기통보 확인 필요">!</span></td>` : checked
       ? `<td><span class="claim-check checked ${p.type==="미이용"?"unused-checked":""}">✓</span></td>`
       : `<td><span class="claim-check"></span></td>`;
   }
   return s+'</tr>';
 }).join("") || `<tr><td colspan="${10+days}" class="empty">청구 권장 일정을 만들 수 없습니다.</td></tr>`;

 // 출결/미이용 확인 표
 let sh='<tr><th class="status-label">구분</th>';
 for(let d=1;d<=days;d++){
   const dt=`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
   const w=weekday(dt);
   sh+=`<th class="day-head ${w==="토"?"sat":w==="일"?"sun":""}">${d}<br>(${w})</th>`;
 }
 sh+="</tr>";
 E.statusHead.innerHTML=sh;

 const map=new Map(rows.map(r=>[r.date,r]));
 const statusRows=[
   ["출석",r=>r?.status==="출석"?'<span class="mini-check ok">✓</span>':""],
   ["결석",r=>r?.status==="결석"?'<span class="mini-check absent">✓</span>':""],
   ["미이용",r=>{
      if(r?.status!=="미이용")return"";
      const isWeekday=weekday(r.date)!=="토"&&weekday(r.date)!=="일";
      const hasPlan=!!(r.firstStart&&r.firstEnd);
      return isWeekday&&hasPlan
        ? '<span class="mini-check unused">✓</span><span class="day-note">정상</span>'
        : '<span class="mini-check warn">!</span><span class="day-note change">적기통보/평일 확인</span>';
   }],
   ["차감시간",r=>r?.deductedMinutes?`<span class="day-note" style="color:#b45309" title="외출 등 차감 사유 확인">${r.deductedMinutes}분</span>`:""],
   ["18시 이후",r=>r?.late?`<span class="lateTxt">${r.secondEnd}</span>`:""]
 ];

 E.statusBody.innerHTML=statusRows.map(([label,fn])=>{
   let s=`<tr><td class="status-label">${label}</td>`;
   for(let d=1;d<=days;d++){
     const dt=`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
     s+=`<td>${fn(map.get(dt))||""}</td>`;
   }
   return s+"</tr>";
 }).join("");
}

function statusCell(r){if(!r?.status)return"-";const c=r.status==="출석"?"present":r.status==="결석"?"absent":"unused";return`<span class="pill ${c}">${r.status}</span>`}
function rateCheck(r){if(!r||!r.plannedRate||!r.actualRate)return'<span class="check gray">-</span>';return r.rateMatch?'<span class="check ok">✓</span>':'<span class="check bad">!</span>'}
function rateCell(v){if(!v)return"-";const c={"3~6시간":"rate1","6~8시간":"rate2","8~10시간":"rate3","10~13시간":"rate4","13시간 초과":"rate5"}[v]||"only";return`<span class="pill ${c}">${v}</span>`}
function rate(n){if(n==null)return"";if(n<180)return"3시간 미만";if(n<360)return"3~6시간";if(n<480)return"6~8시간";if(n<600)return"8~10시간";if(n<=780)return"10~13시간";return"13시간 초과"}


function fmtDur(n){
 if(n==null)return"-";
 const h=Math.floor(n/60),m=n%60;
 if(h&&m)return`${h}시간 ${m}분`;
 if(h)return`${h}시간`;
 return`${m}분`;
}

function move(x){const i=S.months.indexOf(E.month.value),n=i+x;if(n>=0&&n<S.months.length){E.month.value=S.months[n];renderPeople();renderDetail()}}

function download(){
 const month=E.month.value,person=S.selectedPerson;
 const rows=S.rows.filter(r=>r.key===person&&r.date.startsWith(month));
 const billing=buildBillingPlan(rows);

 const planRows=[];
 billing.planRows.forEach((p,idx)=>{
   planRows.push({
     구분:p.pending?"미이용 확인(원본금액 참고)":p.type==="기본"?"평일 기본":p.type==="미이용"?"미이용":p.type==="추가"?"평일 추가":p.type,
     시작시간:p.start,
     종료시간:p.end,
     제공시간:p.duration==null?"":fmtDur(p.duration),
     차감합계분:p.deductedMinutes||0,
     차감일수:p.deductedCount||0,
     실제18시초과분:p.lateMinutes||0,
     시간구분:p.timeReview?"제공분수 기준 환산 참고시간":"요약 참고시간",
     수가:p.rate,
     단가:p.unitPrice,
     횟수:p.dates.size,
     기본수가참고액:p.referenceSubtotal,
     예상가산:p.estimatedAddition,
     실제기록기준예상가산:p.actualEstimatedAddition,
     요약시간기준예상가산:p.summaryEstimatedAddition??0,
     예상총액:p.calculatedSubtotal,
     두번째파일금액:p.secondFileSubtotal,
     예상금액과원본차이:p.amountDiff,
     적용일자:[...p.dates].join(", ")
   });
 });

 const detailRows=rows.map(r=>({
   수급자명:r.name,
   인정번호:r.cert||"",
   본인부담률:r.copayRate||"",
   날짜:r.date,
   요일:weekday(r.date),
   출결:r.status,
   적기통보_시작:r.firstStart,
   적기통보_종료:r.firstEnd,
   실제_시작:r.secondStart,
   실제_종료:r.secondEnd,
   실제수가:r.actualRate,
   실제제공분수:r.actualDuration,
   차감분수:r.deductedMinutes||0,
   실제급여총액:r.totalAmount,
   "18시이후":r.late?"해당":"",
   "평균계산포함":r.averageIncluded?"포함":"제외",
   미이용유효:r.status==="미이용"
     ? ((weekday(r.date)!=="토"&&weekday(r.date)!=="일"&&r.firstStart&&r.firstEnd)?"정상":"오류")
     : ""
 }));

 const wb=XLSX.utils.book_new();
 const summaryRows=[{
   수급자명:rows[0]?.name||person,
   인정번호:rows[0]?.cert||"",
   등급:billing.grade,
   본인부담률:rows.find(r=>r.copayRate)?.copayRate||"",
   적기통보기준:billing.notify?`${billing.notify.start}~${billing.notify.end}`:"",
   평균계산대상일수:billing.attendanceCount,
   "18시초과분합계":billing.lateExtraTotal,
   청구기본시간:billing.baseStart&&billing.baseEnd?`${billing.baseStart}~${billing.baseEnd}`:"",
   기본수가참고액:billing.planRows.reduce((n,p)=>n+p.referenceSubtotal,0),
   예상가산:billing.planRows.reduce((n,p)=>n+p.estimatedAddition,0),
   예상총액:billing.monthlyAmount,
   두번째파일급여총액:billing.secondFileMonthlyAmount,
   예상금액과원본차이:billing.monthlyAmountDiff,
   금액검증상태:billing.monthlyAmountDiff<0?"원본 초과 · 한도 확인 필요":billing.monthlyAmountDiff>=500?"500원 이상 · 산정 불일치":"0~499원 · 추정 허용 범위"
 }];
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(summaryRows),"청구요약");
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(planRows),"청구권장일정");
 XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(detailRows),"일자별상세");
 XLSX.writeFile(wb,`이동서비스_청구권장_${person}_${month}.xlsx`);
}

function readBook(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=e=>{try{res(XLSX.read(new Uint8Array(e.target.result),{type:"array",cellDates:false}))}catch{rej(new Error(file.name+" 읽기 실패"))}};fr.onerror=()=>rej(new Error(file.name+" 불러오기 실패"));fr.readAsArrayBuffer(file)})}

function parseMoney(value){
 if(value===null||value===undefined||value==="")return 0;
 if(typeof value==="number"&&Number.isFinite(value))return Math.round(value);
 const n=Number(String(value).replace(/[^\d.-]/g,""));
 return Number.isFinite(n)?Math.round(n):0;
}
function pDate(v){if(typeof v==="number"&&v>20000&&v<80000){const p=XLSX.SSF.parse_date_code(v);if(p?.y)return`${p.y}-${String(p.m).padStart(2,"0")}-${String(p.d).padStart(2,"0")}`}const a=txt(v).match(/\d+/g);if(!a||a.length<3)return"";const[y,m,d]=a.map(Number);return y>=1900?`${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`:""}
function pTime(v){if(typeof v==="number"&&v>=0&&v<1)return clock(Math.round(v*1440));const t=txt(v).replace(/\s+/g,""),m=t.match(/^(\d{1,2})[:시](\d{1,2})?$/);if(m)return valid(+m[1],+(m[2]||0));const n=t.match(/^(\d{3,4})$/);if(n){const p=n[1].padStart(4,"0");return valid(+p.slice(0,2),+p.slice(2))}return""}
function pRange(v){const t=txt(v).replace(/[～〜–—]/g,"~").replace(/\s+/g,""),a=[...t.matchAll(/(\d{1,2})[:시](\d{1,2})?/g)].map(m=>valid(+m[1],+(m[2]||0))).filter(Boolean);return{start:a[0]||"",end:a[1]||""}}
function valid(h,m){return h>=0&&h<24&&m>=0&&m<60?`${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`:""}
function parseProvidedDuration(v){
 const t=txt(v).replace(/\s+/g,"");
 if(!t)return null;
 let m=t.match(/(\d+)시간(?:(\d+)분)?/);
 if(m)return Number(m[1])*60+Number(m[2]||0);
 m=t.match(/^(\d+)분$/);
 if(m)return Number(m[1]);
 // 엑셀 시간이 숫자(하루=1)로 저장된 경우
 if(typeof v==="number"&&v>=0&&v<2)return Math.round(v*1440);
 return null;
}

function duration(a,b){let n=mins(b)-mins(a);if(n<0)n+=1440;return n}function mins(t){const[h,m]=t.split(":").map(Number);return h*60+m}function clock(n){n=((n%1440)+1440)%1440;return`${String(Math.floor(n/60)).padStart(2,"0")}:${String(n%60).padStart(2,"0")}`}
function weekday(d){const[y,m,dd]=d.split("-").map(Number);return["일","월","화","수","목","금","토"][new Date(y,m-1,dd).getDay()]}
function cName(v){return txt(v).replace(/\([^)]*\)/g,"").replace(/^(수급자|수급자명|고객명|성명|대상자)\s*[:：]?/g,"").replace(/[^\p{L}\s]/gu,"").replace(/\s+/g,"").trim()}function validName(v){return /^[가-힣]{2,5}[a-zA-Z]?$/.test(v)&&!/수급자|서비스|급여|센터/.test(v)}function nName(v){return cName(v).toLowerCase()}function txt(v){return v==null?"":String(v).replace(/\u00a0/g," ").trim()}function unique(a,f){const s=new Set;return a.filter(x=>{const k=f(x);if(s.has(k))return false;s.add(k);return true})}function esc(v){return String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")}
