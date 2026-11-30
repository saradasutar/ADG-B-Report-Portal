(() => {
'use strict';
const API='https://script.google.com/macros/s/AKfycbzDXfkgXAd5WMHErA-qHn4ZMcQV-Irx4Yeg-HNgZJKKJ-RpNcAiDbpyJx_4uyJvKwIzxg/exec';
const SESSION_KEY='adgbPortalSessionTokenV1512';
const $=s=>document.querySelector(s);
const statusBox=$('#status'), app=$('#app');
const params=new URLSearchParams(location.search);
const token=params.get('t')||'';
const adminMode=params.get('admin')==='1';
let ctx=null, currentSubmission=null, records=[{}], links=[], sharedWorkspace={},sharedSaveTimers={},sharedSaving={},sharedSaveAgain={},sharedDirty={},sharedOffice='',sharedLoadGeneration=0;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>v?new Date(v).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'—';
const say=(message,type='')=>{statusBox.className=message?'notice '+type:'notice hidden';statusBox.textContent=message;};
function jsonp(action,extra={}){return new Promise((resolve,reject)=>{const cb='cpc_cb_'+Math.random().toString(36).slice(2);const sc=document.createElement('script');const timer=setTimeout(()=>done(new Error('Backend request timed out.')),25000);function done(err,data){clearTimeout(timer);try{delete window[cb]}catch{}sc.remove();err?reject(err):resolve(data)}window[cb]=d=>done(null,d);sc.onerror=()=>done(new Error('Could not connect to the Apps Script backend.'));const q=new URLSearchParams({...extra,action,callback:cb,_:Date.now()});sc.src=API+'?'+q.toString();document.head.appendChild(sc);});}
function nonce(){return (crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));}
function post(payload){return new Promise((resolve,reject)=>{const n=nonce();payload.nonce=n;const frame=document.createElement('iframe'),form=document.createElement('form'),field=document.createElement('textarea');frame.name='cpc_frame_'+n.replace(/[^a-z0-9]/gi,'');frame.style.display='none';form.method='POST';form.action=API;form.target=frame.name;form.style.display='none';field.name='payload';field.value=JSON.stringify(payload);form.appendChild(field);let finished=false,poll=null;const timeout=setTimeout(()=>finish(new Error('The request could not be confirmed. Refresh and check the saved status.')),60000);function finish(err,data){if(finished)return;finished=true;clearTimeout(timeout);if(poll)clearTimeout(poll);window.removeEventListener('message',onMessage);setTimeout(()=>{frame.remove();form.remove()},0);err?reject(err):resolve(data)}function onMessage(e){const d=e.data;if(d?.source==='ADGB_PORTAL'&&d?.data?.nonce===n){d.data.ok?finish(null,d.data):finish(new Error(d.data.message||'Request failed.'));}}async function receipt(){if(finished)return;try{const r=await jsonp('receipt',{nonce:n});if(r&&!r.pending){r.ok?finish(null,r):finish(new Error(r.message||'Request failed.'));return}}catch{}if(!finished)poll=setTimeout(receipt,1500)}window.addEventListener('message',onMessage);document.body.append(frame,form);form.submit();poll=setTimeout(receipt,1300);});}
function btn(label,action,kind=''){return `<button class="btn ${kind}" data-action="${esc(action)}">${esc(label)}</button>`;}
function statusTag(s){const x=String(s||'').toLowerCase();return `<span class="tag ${esc(x)}">${esc(s||'—')}</span>`;}
function annexureOptions(){return ['L','N','O','P','Q','R'].map(x=>`<option value="${x}">Annexure ${x}</option>`).join('');}
function setApp(html){app.innerHTML=html;app.classList.remove('hidden');}
async function init(){try{if(adminMode){await initAdmin();return;}if(!token)throw new Error('Shared link is missing. Open the exact link issued by ADG(B) Administrator.');const r=await jsonp('cpcSharedBootstrap',{token});if(!r?.ok)throw new Error(r?.message||'Shared link could not be verified.');ctx=r;statusBox.classList.add('hidden');ctx.kind==='ENTRY'?renderEntry():renderManager();}catch(e){say(e.message||'Unable to open this workspace.','error');}}
async function initAdmin(){const sessionToken=sessionStorage.getItem(SESSION_KEY)||'';if(!sessionToken)throw new Error('Administrator session not found. Sign in to the ADG(B) Report Portal in this browser tab, then open this page again.');const r=await post({action:'cpcAdminSharedLinksList',sessionToken});const c=await post({action:'cpcSharedCentralSubmissions',sessionToken});const signed=await post({action:'cpcSharedSignedCopyList',sessionToken});ctx={...r,sessionToken,centralSubmissions:c.submissions||[],signedCopies:signed.signedCopies||[]};links=r.links||[];statusBox.classList.add('hidden');renderAdmin();}
function storeLinkToken(id,token){try{localStorage.setItem('adgb8cpcLink_'+id,token);}catch(e){}}
function getStoredLinkToken(id){try{return localStorage.getItem('adgb8cpcLink_'+id)||'';}catch(e){return '';}}
function renderAdmin(){const parents=ctx.parents||[];const cards=parents.map(p=>{const rows=links.filter(l=>l.parentOfficeId===p.id);return `<article class="office-card"><div class="office-head"><h3>${esc(p.name)}</h3><span class="office-id">${esc(p.id)}</span></div><div class="actions"><button class="btn" data-action="create-entry" data-office="${esc(p.id)}">Generate Entry Link</button><button class="btn teal" data-action="create-manage" data-office="${esc(p.id)}">Generate Management Link</button></div><div style="margin-top:12px">${rows.map(l=>`<div class="link-row"><div><strong>${esc(l.type==='ENTRY'?'Entry':'Management')} link</strong><div class="small muted">${date(l.createdAt)} · Expires ${date(l.expiresAt)}</div></div><div class="right">${statusTag(l.status)}${l.status==='ACTIVE'?(getStoredLinkToken(l.linkId)?`<button class="btn secondary" data-action="copy-existing" data-link="${esc(l.linkId)}">Copy Link</button>`:`<button class="btn secondary" data-action="restore-existing" data-link="${esc(l.linkId)}">Restore original link</button>`):''}${l.status==='ACTIVE'?`<button class="btn danger" data-action="revoke" data-link="${esc(l.linkId)}">Revoke</button>`:''}</div></div>`).join('')||'<p class="small muted">No links generated yet.</p>'}</div></article>`;}).join('');
setApp(`<div class="intro"><div><h2>ADG(B) Administrator · Shared Link Control</h2><p>Generate one entry link and one management link for each parent office. New links automatically revoke the previous active link of the same type.</p></div><div class="right">${btn('Refresh','refresh','secondary')}</div></div><div class="grid">${cards}</div><section class="panel"><div class="toolbar"><div><h3>Saved drafts and source records · All Offices</h3><p class="small muted">Working data register — use Submission Register for formal progress.</p></div><div class="right">${btn('Refresh','refresh','secondary')}</div></div><div id="centralTable"></div></section><section class="panel"><div class="toolbar"><div><h3>Main-office compilation · ADG(B) view</h3><p class="small muted">Select any of the six parent offices to inspect its own saved sub-office data, separately from the all-office regional compilation.</p></div></div><div class="form-toolbar"><div class="field"><label>Main office</label><select id="adminParentOffice">${parents.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></div><div class="field"><label>Annexure</label><select id="adminParentAnnexure">${annexureOptions()}</select></div><button class="btn teal" data-action="admin-parent-compile">View main-office compilation</button><button class="btn secondary" data-action="admin-parent-print">Print selected annexure</button><button class="btn teal" data-action="admin-parent-all-view">Monitoring: all statuses</button><button class="btn secondary" data-action="admin-parent-verified-view">Official: verified only</button><button class="btn secondary" data-action="admin-parent-all-print">Print loaded 6 annexures</button></div><div id="adminParentResult"><div class="notice">Select a main office and annexure, then click View main-office compilation.</div></div><div id="adminParentAllResult" class="compiled-all-result"><div class="notice">Use View all 6 annexures to load the complete main-office return.</div></div></section><section class="panel"><div class="toolbar"><div><h3>Combined signed-copy tracking</h3><p class="small muted">Parent-office dispatch confirmations for the signed consolidated return.</p></div></div><div id="signedCopyTable"></div></section><section class="panel"><div class="toolbar"><div><h3>Regional compilation</h3><p class="small muted">Official regional compilation includes main offices formally submitted to ADG(B) when the submission workflow is active.</p></div><div class="form-toolbar"><div class="field"><label>Annexure</label><select id="centralAnnexure">${annexureOptions()}</select></div>${btn('Print selected annexure','central-compile','teal')}${btn('Monitoring: all statuses','central-all-view','teal')}${btn('Official: verified only','central-verified-view','secondary')}${btn('Print loaded 6 annexures','central-all-print','secondary')}</div></div><div id="centralResult"></div><div id="centralAllResult" class="compiled-all-result"><div class="notice">Use View complete report to load all six annexures together.</div></div></section><p class="footer-note">Shared links are bearer credentials. Distribute only to authorised staff. Active links created in this browser can be copied again from their office card. Link tokens are retained locally in this administrator browser, not in the shared database. If a token is unavailable, restore it using the original issued link. Validity is 1–90 days; revocation blocks further access.</p>`);renderCentralTable();renderSignedCopyTable();const wf=document.createElement('section');wf.innerHTML='<div class="toolbar"><button class="btn teal" id="wfAdminProgress">Submission Register</button></div><div id="wfProgress"></div>';app.insertBefore(wf,app.children[1]||null);$('#wfAdminProgress').onclick=wfShowProgress;if(ctx.workflowEnabled){document.querySelectorAll('[data-action="central-all-view"],[data-action="admin-parent-all-view"]').forEach(b=>b.textContent='Official submitted returns — all six');document.querySelectorAll('[data-action="central-verified-view"],[data-action="admin-parent-verified-view"]').forEach(b=>b.hidden=true);}else loadLivePreview(true);$('#centralAnnexure').onchange=()=>loadLivePreview(true);}
let adminParentCompilation=null;

const CPC_OFFICIAL_FIELD_LABELS={
 L:{
 cadreName:'Cadre Name (2)',postName:'Name of the Post (3)',postPertains:'Post pertains to (Ministry/Department, Subordinate/Attached Office, Both) (4)',
 rrName:'Recruitment Rule (RR) name (5)',rrYear:'RR Year (6)',classification:'Classification of the Post (Group A/Group B-Gazetted/Group B-Non Gazetted/Group C) (7)',
 payLevel:'Pay Level (8)',sanctionedStrength:'Sanctioned Strength (9)',inPosition:'Number in Position as on 01.01.2026 (10)',
 vacantOver5Years:'Number of Post lying vacant for more than 5 year (11)',education:'Educational Qualification as per RR (12)',
 experience:'Mandatory Experience as per RR (13)',directRecruitment:'Direct Recruitment (%) (14)',
 seniorityPromotion:'Seniority Cum Fitness/Promotion (%) (15)',departmentalExam:'Departmental Exam (%) (16)',deputation:'Deputation (%) (17)',
 othersRecruitment:'Others, If any specify (%) (18)',feederPost:'Feeder Post Name (19)',feederPayLevel:'Feeder Pay Level (20)',
 feederResidency:'Mandatory Residency Period in Feeder Post (in years) (21)',feederSanctioned:'Sanctioned Strength (22)',
 promotionalPost:'Promotional Post Name (23)',promotionalPayLevel:'Promotional Pay Level (24)',
 presentResidency:'Mandatory Residency Period in present Post (in years) (25)',presentSanctioned:'Sanctioned Strength (26)',
 latestCadreReview:'Year of Latest Cadre Review (27)',review2020_25:'During 2020-25 (Yes/No) (28)',
 review2015_20:'During 2015-20 (Yes/No) (29)',review2010_15:'During 2010-15 (Yes/No) (30)',
 review2005_10:'During 2005-10 (Yes/No) (31)',
 previousReviewYear:'If no, indicate the last Cadre review year immediately preceding the Latest Cadre Review Year (32)'
 },
 N:{"r1h1_2324":"Number of Employee-Months for Which R1H1 Allowance Was Paid - FY 2023-24 (1)","r1h1_2425":"Number of Employee-Months for Which R1H1 Allowance Was Paid - FY 2024-25 (10)","r1h2_2324":"Number of Employee-Months for Which R1H2 Allowance Was Paid - FY 2023-24 (2)","r1h2_2425":"Number of Employee-Months for Which R1H2 Allowance Was Paid - FY 2024-25 (11)","r1h3_2324":"Number of Employee-Months for Which R1H3 Allowance Was Paid - FY 2023-24 (3)","r1h3_2425":"Number of Employee-Months for Which R1H3 Allowance Was Paid - FY 2024-25 (12)","r2h1_2324":"Number of Employee-Months for Which R2H1 Allowance Was Paid - FY 2023-24 (4)","r2h1_2425":"Number of Employee-Months for Which R2H1 Allowance Was Paid - FY 2024-25 (13)","r2h2_2324":"Number of Employee-Months for Which R2H2 Allowance Was Paid - FY 2023-24 (5)","r2h2_2425":"Number of Employee-Months for Which R2H2 Allowance Was Paid - FY 2024-25 (14)","r2h3_2324":"Number of Employee-Months for Which R2H3 Allowance Was Paid - FY 2023-24 (6)","r2h3_2425":"Number of Employee-Months for Which R2H3 Allowance Was Paid - FY 2024-25 (15)","r3h1_2324":"Number of Employee-Months for Which R3H1 Allowance Was Paid - FY 2023-24 (7)","r3h1_2425":"Number of Employee-Months for Which R3H1 Allowance Was Paid - FY 2024-25 (16)","r3h2_2324":"Number of Employee-Months for Which R3H2 Allowance Was Paid - FY 2023-24 (8)","r3h2_2425":"Number of Employee-Months for Which R3H2 Allowance Was Paid - FY 2024-25 (17)","r3h3_2324":"Number of Employee-Months for Which R3H3 Allowance Was Paid - FY 2023-24 (9)","r3h3_2425":"Number of Employee-Months for Which R3H3 Allowance Was Paid - FY 2024-25 (18)"},
 O:{y2026:'No. of OPS employees retiring in 2026(1)',y2027:'No. of OPS employees retiring in 2027(2)',y2028:'No. of OPS employees retiring in 2028(3)',y2029:'No. of OPS employees retiring in 2029(4)',y2030:'No. of OPS employees retiring in 2030(5)',y2031:'No. of OPS employees retiring in 2031(6)',y2032:'No. of OPS employees retiring in 2032(7)',y2033:'No. of OPS employees retiring in 2033(8)',y2034:'No. of OPS employees retiring in 2034(9)',y2035:'No. of OPS employees retiring in 2035(10)',y2036:'No. of OPS employees retiring in 2036(11)'},
 P:{
 city0_position:'Person in Position in Delhi (1)',city0_hra:'No. of Person drawing HRA in Delhi (2)',
 city1_position:'Person in Position in Greater Mumbai (3)',city1_hra:'No. of Person drawing HRA in Greater Mumbai (4)',
 city2_position:'Person in Position in Kolkata (5)',city2_hra:'No. of Person drawing HRA in Kolkata (6)',
 city3_position:'Person in Position in Hyderabad (7)',city3_hra:'No. of Person drawing HRA in Hyderabad (8)',
 city4_position:'Person in Position in Ahmedabad (9)',city4_hra:'No. of Person drawing HRA in Ahmedabad (10)',
 city5_position:'Person in Position in Bengaluru (11)',city5_hra:'No. of Person drawing HRA in Bengaluru (12)',
 city6_position:'Person in Position in Pune (13)',city6_hra:'No. of Person drawing HRA in Pune (14)',
 city7_position:'Person in Position in Chennai (15)',city7_hra:'No. of Person drawing HRA in Chennai (16)'
 },
 R:{
 personsInPosition:'Person-In-Position (1)',
 under10:'No. of Employees <10 Years\' Qualifying Service (2)',
 under10RegularPromotion:'No. of Employees <10 Years\' Service with at least 1 Regular Promotion (3)',
 '10to20':'No. of Employees 10–<20 Years\' Qualifying Service (4)',
 '10to20Macp1':'No. of Employees 10–<20 Years\' Service Who Have Received 1st MACP (5)',
 '10to20Macp2':'No. of Employees 10–<20 Years\' Service Who Have Received 2nd MACP (6)',
 '10to20Macp3':'No. of Employees 10–<20 Years\' Service Who Have Received 3rd MACP (7)',
 '20to30':'No. of Employees 20–<30 Years\' Qualifying Service (8)',
 '20to30Macp1':'No. of Employees 20–<30 Years\' Service Who Have Received 2nd MACP (9)',
 '20to30Macp2':'No. of Employees 20–<30 Years\' Service Who Have Received 3rd MACP (10)',
 over30:'No. of Employees ≥30 Years\' Qualifying Service (11)',
 over30Macp3:'No. of Employees ≥30 Years\' Service Who Have Received 3rd MACP (12)'
 }
};
function cpcOfficialLabel(a,f){return (CPC_OFFICIAL_FIELD_LABELS[a]||{})[f.key]||f.label;}

const ALL_ANNEXURES=['L','N','O','P','Q','R'];
let centralAllCompilation=null, adminParentAllCompilation=null;
async function loadAdminParentCompilation(){
 const parentOfficeId=$('#adminParentOffice')?.value,annexure=$('#adminParentAnnexure')?.value,host=$('#adminParentResult');
 if(!parentOfficeId||!annexure||!host)return;
 host.innerHTML='<div class="notice">Loading selected main-office compilation…</div>';
 try{
  const r=await post({action:'cpcSharedAdminParentCompilation',sessionToken:ctx.sessionToken,parentOfficeId,annexure});
  if(!r.ok)throw new Error(r.message||'Could not load this main-office compilation.');
  adminParentCompilation=r;
  const rows=r.records||[],fields=r.fields||[],head='<th>Sub-office / Unit</th>'+fields.map(f=>'<th>'+esc(f.label)+'</th>').join('');
  const body=rows.map(row=>'<tr><td>'+esc(row.subOffice||'')+'</td>'+fields.map(f=>'<td>'+esc(row[f.key]??'')+'</td>').join('')+'</tr>').join('');
  host.innerHTML='<div class="notice success">'+esc(r.parentOffice||'Main office')+' · Annexure '+esc(annexure)+' · '+rows.length+' saved record(s) · Live data</div>'+(rows.length?'<div class="table-wrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>':'<div class="notice">No saved sub-office records for this main office and annexure yet.</div>');
 }catch(e){host.innerHTML='<div class="notice error">'+esc(e.message)+'</div>';adminParentCompilation=null;}
}
function printAdminParentCompilation(){
 if(!adminParentCompilation){say('Load a main-office compilation first.','error');return;}
 showPrintCompilation(adminParentCompilation,false);
}

function renderAllAnnexureCompilation(results,central,verifiedOnly){
 const total=results.reduce((n,r)=>n+(r.records||[]).length,0);
 const office=central?'All six reporting groups':(results[0]?.parentOffice||'Selected main office');
 const counts={LIVE:0,SUBMITTED:0,VERIFIED:0,RETURNED:0};
 results.forEach(r=>(r.records||[]).forEach(row=>{const s=String(row.submissionStatus||'LIVE').toUpperCase();if(Object.prototype.hasOwnProperty.call(counts,s))counts[s]++;}));
 const mode=results.some(r=>r.compilationMode==='ADGB_SUBMITTED'||r.compilationMode==='MAIN_OFFICE_SUBMITTED')?'OFFICIAL SUBMITTED RETURNS':verifiedOnly?'OFFICIAL VERIFIED COMPILATION':'MONITORING COMPILATION · ALL STATUSES';
 const summary=results.some(r=>r.compilationMode==='ADGB_SUBMITTED'||r.compilationMode==='MAIN_OFFICE_SUBMITTED')?'Formally submitted records only':verifiedOnly?'Verified records only':'All saved records included';
 const cards=results.map(r=>{
  const fields=r.fields||[],rows=r.records||[];
  const specialMatrix=central&&r.annexure==='Q'?renderSharedQPrintTable(rows):central&&r.annexure==='P'?renderSharedPPrintTable(rows):'';
  const head=(central?'<th>Parent office</th>':'')+'<th>Sub-office / Unit</th>'+(verifiedOnly?'':'<th>Submission status</th><th>Version</th><th>Submitted at</th><th>Latest review remark</th>')+fields.map(f=>'<th>'+esc(f.label)+'</th>').join('');
  const body=rows.map(row=>'<tr>'+(central?'<td>'+esc(row.parentOffice||'')+'</td>':'')+'<td>'+esc(row.subOffice||'')+'</td>'+(verifiedOnly?'':'<td>'+statusTag(row.submissionStatus||'LIVE')+'</td><td>'+esc(row.submissionVersion||'1')+'</td><td>'+esc(date(row.submittedAt))+'</td><td>'+esc(row.reviewRemark||'—')+'</td>')+fields.map(f=>'<td>'+esc(row[f.key]??'')+'</td>').join('')+'</tr>').join('');
  const content=specialMatrix?'<div class="notice info">Karnataka-specific official matrix · '+rows.length+' source record(s) · '+(verifiedOnly?'Verified records only':'Status totals are shown in the compilation summary above')+'</div>'+specialMatrix:(rows.length?'<div class="table-wrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>':'<div class="notice">No '+(verifiedOnly?'verified':'saved')+' records for Annexure '+esc(r.annexure)+'. Official table headings are retained in print.</div>');
  return '<details class="compiled-annexure" open><summary><strong>Annexure '+esc(r.annexure)+'</strong><span>'+rows.length+' record(s)</span></summary>'+content+'</details>';
 }).join('');
 const statusLine=verifiedOnly?'Verified records: '+total:'LIVE '+counts.LIVE+' · SUBMITTED '+counts.SUBMITTED+' · VERIFIED '+counts.VERIFIED+' · RETURNED '+counts.RETURNED;
 return '<div class="notice success"><strong>'+mode+'</strong> · '+esc(office)+' · '+summary+' · '+total+' record(s) across six annexures · '+statusLine+' · refreshed '+new Date().toLocaleString('en-IN')+'.</div>'+cards;
}
async function loadAllAnnexureCompilation(central,verifiedOnly=false){
 const host=$(central?'#centralAllResult':'#adminParentAllResult');
 const parentOfficeId=central?'':$('#adminParentOffice')?.value;
 if(!host)return;
 if(!central&&!parentOfficeId){host.innerHTML='<div class="notice error">Select a main office first.</div>';return;}
 host.innerHTML='<div class="notice">Loading '+(verifiedOnly?'official verified':'monitoring')+' compilation across all six annexures. Please wait…</div>';
 try{
  const results=ctx.workflowEnabled?(await post({action:'cpcCompilationAll',sessionToken:ctx.sessionToken,parentOfficeId,mode:'OFFICIAL'})).annexures.map(r=>({...r,parentOffice:central?'All Offices':ctx.parents.find(p=>p.id===parentOfficeId)?.name||parentOfficeId})):await Promise.all(ALL_ANNEXURES.map(async annexure=>{
   const payload=central
    ?{action:'cpcSharedCentralCompilation',sessionToken:ctx.sessionToken,annexure,verifiedOnly}
    :{action:'cpcSharedAdminParentCompilation',sessionToken:ctx.sessionToken,parentOfficeId,annexure,verifiedOnly};
   const r=await post(payload);
   if(!r?.ok)throw new Error(r?.message||'Could not load Annexure '+annexure+'.');
   return r;
  }));
  if(!Array.isArray(results)||results.length!==6)throw Error('Incomplete six-annexure report.');if(ctx.workflowEnabled)verifiedOnly=true;
  const bundle={parentOfficeId,results,verifiedOnly};
  if(central)centralAllCompilation=bundle;else adminParentAllCompilation=bundle;
  host.innerHTML=renderAllAnnexureCompilation(results,central,verifiedOnly);
  say((verifiedOnly?'Official verified':'Monitoring')+' six-annexure compilation loaded.','success');
 }catch(e){
  if(central)centralAllCompilation=null;else adminParentAllCompilation=null;
  host.innerHTML='<div class="notice error">Complete report could not be loaded. No partial report has been marked complete. '+esc(e.message)+'</div>';
  say(e.message,'error');
 }
}
function printAllAnnexures(central){
 const bundle=central?centralAllCompilation:adminParentAllCompilation;
 const results=bundle?.results,verifiedOnly=!!bundle?.verifiedOnly;
 if(!results||results.length!==6){say('Load the monitoring or official verified compilation first.','error');return;}
 const total=results.reduce((n,r)=>n+(r.records||[]).length,0);
 const office=central?'All six reporting groups':(results[0]?.parentOffice||'Selected main office');
 const mode=results.some(r=>r.compilationMode==='ADGB_SUBMITTED'||r.compilationMode==='MAIN_OFFICE_SUBMITTED')?'OFFICIAL SUBMITTED RETURNS':verifiedOnly?'OFFICIAL VERIFIED COMPILATION':'MONITORING COMPILATION · ALL STATUSES';
 const sections=results.map((r,index)=>{
  const fields=r.fields||[],rows=r.records||[];
  const head=(central?'<th>Parent Office</th>':'')+'<th>Sub-office / Unit</th>'+(verifiedOnly?'':'<th>Submission Status</th><th>Version</th><th>Submitted At</th><th>Latest Review Remark</th>')+fields.map(f=>'<th>'+esc(f.label)+'</th>').join('');
  const body=rows.map(row=>'<tr>'+(central?'<td>'+esc(row.parentOffice||'')+'</td>':'')+'<td>'+esc(row.subOffice||'')+'</td>'+(verifiedOnly?'':'<td>'+esc(row.submissionStatus||'LIVE')+'</td><td>'+esc(row.submissionVersion||'1')+'</td><td>'+esc(date(row.submittedAt))+'</td><td>'+esc(row.reviewRemark||'—')+'</td>')+fields.map(f=>'<td>'+esc(row[f.key]??'')+'</td>').join('')+'</tr>').join('');
  const specialMatrix=central&&r.annexure==='Q'?renderSharedQPrintTable(rows):central&&r.annexure==='P'?renderSharedPPrintTable(rows):'';
  const reportBody=specialMatrix?'<p>Karnataka-specific official matrix · '+rows.length+' source record(s) · '+(verifiedOnly?'Verified only':'All statuses; see compilation status summary')+'</p>'+specialMatrix:(rows.length?'<table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table>':'<table><thead><tr>'+head+'</tr></thead><tbody></tbody></table><p class="empty">No '+(verifiedOnly?'verified':'saved')+' records for this annexure.</p>');
  return '<section class="annexure '+(index?'page-break':'')+'"><h2>Annexure '+esc(r.annexure)+' — '+esc(r.title||'')+'</h2><p>'+rows.length+' record(s) · '+(verifiedOnly?'Verified only':'All statuses')+'</p>'+reportBody+'</section>';
 }).join('');
 const w=window.open('','_blank');
 if(!w){say('Allow pop-ups to open the complete report print view.','error');return;}
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>ADG(B) 8th CPC '+mode+'</title><style>@page{size:A4 landscape;margin:10mm}body{font:10px Arial,sans-serif;color:#111;margin:0}h1{font-size:19px;margin:0 0 5px}h2{font-size:15px;margin:0 0 6px}p{font-size:10px;margin:4px 0 12px}.meta{margin-bottom:18px;color:#444}.annexure{margin-top:18px}.page-break{break-before:page;page-break-before:always}table{border-collapse:collapse;width:100%;table-layout:auto}thead{display:table-header-group}tr{break-inside:avoid;page-break-inside:avoid}th,td{border:1px solid #888;padding:4px;text-align:left;vertical-align:top;font-size:8px;overflow-wrap:anywhere}th{background:#e9eef2}.official-annexure-table{width:100%;table-layout:fixed;border-collapse:collapse}.official-annexure-table th,.official-annexure-table td{border:1px solid #7e8d9b;padding:5px 3px;text-align:center;vertical-align:middle;font-size:7px;overflow-wrap:anywhere;word-break:break-word}.official-annexure-table thead th{background:#eaf1f6;font-weight:700}.official-annexure-table tbody th{background:#f4f7fa;text-align:left;white-space:nowrap}.official-annexure-table.annexure-Q{font-size:6.5px}.official-annexure-table.annexure-Q th:first-child,.official-annexure-table.annexure-Q td:first-child{width:16%;text-align:left}.official-annexure-table.annexure-Q th:not(:first-child),.official-annexure-table.annexure-Q td:not(:first-child){width:12%}.official-annexure-table.annexure-P th:first-child,.official-annexure-table.annexure-P td:first-child{width:38%;text-align:left}.official-annexure-table.annexure-P th:not(:first-child),.official-annexure-table.annexure-P td:not(:first-child){width:31%}.q-total-cell{font-weight:800;background:#f1f7fb}.empty{padding:10px;border:1px solid #bbb}.sign{margin-top:40px;display:flex;justify-content:space-between;gap:20px}.sign div{width:30%;border-top:1px solid #333;padding-top:6px;text-align:center}@media print{.page-break{break-before:page;page-break-before:always}}</style></head><body><h1>ADG(B) CPWD — 8th Central Pay Commission</h1><p class="meta">'+esc(mode)+' · '+esc(office)+' · '+(verifiedOnly?'Verified records only':'All submission statuses')+' · Six annexures · '+total+' total record(s) · Generated '+esc(new Date().toLocaleString('en-IN'))+'</p>'+sections+'<div class="sign"><div>Prepared by</div><div>Checked by</div><div>Approved by</div></div><p style="margin-top:24px">This report is compiled from the records available at the time of generation. The concerned offices should verify the figures, obtain signatures on the official copy and forward the signed copy by email.</p><script>window.onload=()=>window.print();<\\/script></body></html>');
 w.document.close();
 say((verifiedOnly?'Official verified':'Monitoring')+' six-annexure report opened for printing / Save as PDF ('+total+' records).','success');
}
function renderSignedCopyTable(){
 const rows=ctx.signedCopies||[],parents=ctx.parents||[];
 const map=new Map(rows.map(x=>[x.parentOfficeId,x]));
 $('#signedCopyTable').innerHTML='<div class="table-wrap"><table><thead><tr><th>Parent office</th><th>Dispatch status</th><th>Sent at</th><th>Email reference</th></tr></thead><tbody>'+parents.map(p=>{const r=map.get(p.id);return '<tr><td>'+esc(p.name)+'</td><td>'+statusTag(r?'SENT':'PENDING')+'</td><td>'+esc(r?date(r.sentAt):'Not recorded')+'</td><td>'+esc(r?.emailReference||'—')+'</td></tr>';}).join('')+'</tbody></table></div>';
}
function renderCentralTable(){const rows=ctx.centralSubmissions||[];$('#centralTable').innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>Parent Office</th><th>Sub-office</th><th>Annexure</th><th>Rows</th><th>Submission Status</th><th>Last Updated</th><th>Submitted At</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.parentOffice)}</td><td>${esc(r.subOffice)}</td><td>${esc(r.annexure)}</td><td>${r.rowCount||0}</td><td>${statusTag(r.status||'LIVE')}</td><td>${date(r.updatedAt)}</td><td>${date(r.submittedAt)}</td><td><button class="btn secondary" data-action="view-submission" data-id="${esc(r.submissionId)}">View</button> <button class="btn secondary" data-action="view-audit-history" data-id="${esc(r.submissionId)}">History</button> </td></tr>`).join('')}</tbody></table></div>`:'<div class="notice">No submissions have been received.</div>';}
async function createLink(type,office){if(links.some(l=>l.status==='ACTIVE'&&l.parentOfficeId===office&&l.type===type)&&!confirm('An active link already exists for this office and type. Generating another link will revoke the currently distributed link. Continue only if you intend to replace it.'))return;const days=Number(prompt('Link validity in days (1–90):','30')||30);if(!Number.isInteger(days)||days<1||days>90){say('Enter a whole number from 1 to 90.','error');return;}say('Generating secure link…');try{const r=await post({action:'cpcAdminSharedLinkCreate',sessionToken:ctx.sessionToken,parentOfficeId:office,linkType:type,expiresDays:days});if(!r.ok)throw new Error(r.message);const u=new URL('8cpc-shared.html',location.href);u.search='';u.searchParams.set('t',r.token);storeLinkToken(r.linkId,r.token);links=links.filter(x=>!(x.parentOfficeId===office&&x.type===type&&x.status==='ACTIVE'));links.unshift({linkId:r.linkId,type,parentOfficeId:office,parentOffice:r.parentOffice,createdAt:r.createdAt,expiresAt:r.expiresAt,status:'ACTIVE'});renderAdmin();const panel=document.createElement('section');panel.className='panel';panel.innerHTML=`<h3>${esc(r.parentOffice)} · ${type==='ENTRY'?'Entry':'Management'} Link Generated</h3><p class="small muted">This link is saved in this administrator browser. You can copy it again from the office card while it remains active.</p><div class="result-link"><input id="newLinkValue" readonly value="${esc(u.href)}"><button class="btn" id="copyNewLink">Copy Link</button></div><p class="small muted">Expires ${date(r.expiresAt)}. Share only with the intended office personnel.</p>`;app.prepend(panel);$('#copyNewLink').onclick=()=>navigator.clipboard.writeText($('#newLinkValue').value).then(()=>say('Link copied.','success')).catch(()=>$('#newLinkValue').select());say(r.message,'success');}catch(e){say(e.message,'error');}}
async function revokeLink(id){if(!confirm('Revoke this link now? Anyone using it will lose access immediately.'))return;try{const r=await post({action:'cpcAdminSharedLinkRevoke',sessionToken:ctx.sessionToken,linkId:id});if(!r.ok)throw new Error(r.message);try{localStorage.removeItem('adgb8cpcLink_'+id);}catch(e){}await initAdmin();say(r.message,'success');}catch(e){say(e.message,'error');}}
function renderOfficialAnnexureTable(a,rows,fields){
 // The shared-link workspace is the O/o ADG(B) Karnataka return. Reuse the
 // same fixed 44–50 renderer used by the shared entry print so legacy national
 // city options (including Andhra Pradesh and serials 168–173) cannot leak
 // into the consolidated/print view.
 if(a==='Q'&&isAdgbBengaluruWorkspace())return renderSharedQPrintTable(rows);
 const levels=sharedNLevels();
 const levelKey=(fields||[]).find(f=>/pay.?level|level/i.test(String(f.key||'')))?.key||'payLevel';
 const columnNumber=f=>Number((String(cpcOfficialLabel(a,f)||'').match(/\((\d+)\)\s*$/)||[])[1]||9999);
 const ordered=(fields||[]).slice().sort((x,y)=>columnNumber(x)-columnNumber(y));
 const cols=a==='L'?ordered:ordered.filter(f=>f.key!==levelKey);
 if(a==='Q'){
  const locField=(fields||[]).find(f=>/location|city/i.test(String(f.key||'')+' '+String(f.label||'')));
  const valueField=(fields||[]).find(f=>/hra|employee|number|count/i.test(String(f.key||'')+' '+String(f.label||''))&&f.key!==levelKey&&f.key!==locField?.key);
  const locKey=locField?.key||'location',valueKey=valueField?.key||'employeesDrawingHra';
  const allLocations=[...(locField?.options||[]).map(v=>String(v)),...rows.map(r=>String(r?.[locKey]||''))].filter((v,i,arr)=>v&&arr.indexOf(v)===i);
  const adgbCityNames=['Bengaluru','Mysore','Hubli','Gubbi','Challakere','Mangalore','Kalaburgi','Gomti'];
  if(isAdgbBengaluruWorkspace())adgbCityNames.forEach(name=>{const patterns={bengaluru:/bengaluru|bangalore/i,mysore:/mysore|mysuru/i,hubli:/hubli|hubballi/i,gubbi:/^gubbi$/i,challakere:/chall?akere|challekere/i,mangalore:/mangalore|mangaluru/i,kalaburgi:/kalaburgi|kalaburagi|gulbarga/i,gomti:/^gomti$/i};if(!allLocations.some(v=>patterns[name.toLowerCase()]?.test(v)))allLocations.push(name);});
  const adgbCityPatterns={bengaluru:/bengaluru|bangalore/i,mysore:/mysore|mysuru/i,hubli:/hubli|hubballi/i,gubbi:/^gubbi$/i,challakere:/chall?akere|challekere/i,mangalore:/mangalore|mangaluru/i,kalaburgi:/kalaburgi|kalaburagi|gulbarga/i,gomti:/^gomti$/i};
  const locations=isAdgbBengaluruWorkspace()
   ?[...adgbCityNames.map(name=>allLocations.find(v=>isAdgbQLocation(v)&&adgbCityPatterns[name.toLowerCase()]?.test(v))||name),...allLocations.filter(v=>!isAdgbQLocation(v)&&!/^other \(specify city\)$/i.test(v))]
   :allLocations;
  const chunks=[];if(locations.length){chunks.push(locations.slice(0,13));for(let i=13;i<locations.length;i+=14)chunks.push(locations.slice(i,i+14));}
  const blocks=chunks.map((part,idx)=>{
   const first=allLocations.indexOf(part[0])+1,last=allLocations.indexOf(part[part.length-1])+1;
   const head='<tr><th>Location</th>'+part.map(loc=>'<th>'+esc(loc)+' ('+(allLocations.indexOf(loc)+1)+')</th>').join('')+'</tr>';
   const body=levels.map(level=>{
    const matching=rows.filter(r=>String(r?.[levelKey]||r?.payLevel||'')===level);
    return '<tr><th>'+esc(level)+'</th>'+part.map(loc=>{
     const total=matching.filter(r=>String(r?.[locKey]||'')===loc).reduce((sum,item)=>sum+(Number(item?.[valueKey])||0),0);
     const hasValue=matching.some(r=>String(r?.[locKey]||'')===loc&&String(r?.[valueKey]??'').trim()!=='');
     return '<td>'+esc(hasValue?total:'')+'</td>';
    }).join('')+'</tr>';
   }).join('');
   const label=isAdgbBengaluruWorkspace()?'Annexure Q — ADG(B) local city extract':idx<12?'Annexure Q ('+(idx+1)+'/12)':'Annexure Q (cont.)';
   return '<div class="annexure-part '+(idx?'official-page-break':'')+'"><h3>'+label+' · Columns '+first+'–'+last+'</h3><div class="table-wrap"><table class="official-annexure-table annexure-Q"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div></div>';
  }).join('');
  return '<div class="annexure-Q-parts">'+blocks+'</div>';
 }
 if(a==='L'){
  const chunks=[cols.slice(0,13),cols.slice(13,27),cols.slice(27,31)];
  const blocks=chunks.map((chunk,part)=>{
   const first=part===0?1:part===1?15:29,last=part===0?14:part===1?28:32,includeSerial=part===0;
   const th='<tr>'+(includeSerial?'<th>S. No. (1)</th>':'')+chunk.map(f=>'<th>'+esc(cpcOfficialLabel(a,f))+'</th>').join('')+'</tr>';
   const tr=rows.map((row,index)=>'<tr>'+(includeSerial?'<td>'+(index+1)+'</td>':'')+chunk.map(f=>'<td>'+esc(row&&row[f.key]!==undefined&&row[f.key]!==null&&String(row[f.key])!==''?row[f.key]:'')+'</td>').join('')+'</tr>').join('');
   return '<div class="annexure-part '+(part?'official-page-break':'')+'"><h3>Annexure L ('+(part+1)+'/3) · Columns '+first+'–'+last+'</h3><div class="table-wrap"><table class="official-annexure-table annexure-L"><thead>'+th+'</thead><tbody>'+tr+'</tbody></table></div></div>';
  }).join('');
  return '<div class="annexure-L-parts">'+blocks+'</div>';
 }
 if(a==='N'){
  const chunks=[cols.slice(0,9),cols.slice(9,18)];
  const blocks=chunks.map((chunk,part)=>{
   const includeLevel=part===0;
   const th='<tr>'+(includeLevel?'<th>Risk and Hardship Allowance Level</th>':'')+chunk.map(f=>'<th>'+esc(cpcOfficialLabel(a,f))+'</th>').join('')+'</tr>';
   const byLevel=new Map();
   rows.forEach(r=>{const key=String(r?.[levelKey]||r?.payLevel||'');if(!key)return;const total=byLevel.get(key)||{};chunk.forEach(f=>{const value=r?.[f.key];if(value!==undefined&&value!==null&&String(value).trim()!=='')total[f.key]=(Number(total[f.key])||0)+(Number(value)||0);});byLevel.set(key,total);});
   const body=levels.map(level=>{
    const row=byLevel.get(level)||{};
    return '<tr>'+(includeLevel?'<th>'+esc(level)+'</th>':'')+chunk.map(f=>'<td>'+esc(row&&row[f.key]!==undefined&&row[f.key]!==null&&String(row[f.key])!==''?row[f.key]:'')+'</td>').join('')+'</tr>';
   }).join('');
   return '<div class="annexure-part '+(part?'official-page-break':'')+'"><h3>Annexure N ('+(part+1)+'/2)</h3><div class="table-wrap"><table class="official-annexure-table annexure-N"><thead>'+th+'</thead><tbody>'+body+'</tbody></table></div></div>';
  }).join('');
  return '<div class="annexure-N-parts">'+blocks+'</div>';
 }
 if(a==='P'){
  const pCols=[{key:'city5_position',label:'Person in Position in Bengaluru (11)'},{key:'city5_hra',label:'No. of Person drawing HRA in Bengaluru (12)'}];
  const byLevel=new Map();
  rows.forEach(r=>{const level=String(r?.[levelKey]||r?.payLevel||'');if(!level)return;const obj=byLevel.get(level)||{};pCols.forEach(c=>{const v=r?.[c.key];if(v!==undefined&&v!==null&&String(v).trim()!=='')obj[c.key]=(Number(obj[c.key])||0)+(Number(v)||0);});byLevel.set(level,obj);});
  const head='<tr><th>HRA-X cities</th>'+pCols.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'</tr>';
  const body=levels.map(level=>{const row=byLevel.get(level)||{};return '<tr><th>'+esc(level)+'</th>'+pCols.map(c=>'<td>'+esc(row[c.key]===undefined?'':row[c.key])+'</td>').join('')+'</tr>';}).join('');
  return '<div class="table-wrap"><table class="official-annexure-table annexure-P"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
 }
 const firstHead=a==='P'?'HRA-X cities':a==='R'?'Pay Level':'Level';
 const head='<tr><th>'+firstHead+'</th>'+cols.map(f=>'<th>'+esc(cpcOfficialLabel(a,f))+'</th>').join('')+'</tr>';
 let body='';
 if(a==='O'||a==='P'||a==='R'){
  const byLevel=new Map();
  rows.forEach(r=>{const key=String(r?.[levelKey]||r?.payLevel||'');if(!key)return;const total=byLevel.get(key)||{};cols.forEach(f=>{const value=r?.[f.key];if(value!==undefined&&value!==null&&String(value).trim()!==''){if(f.type==='number'||/^[-+]?\\d+(?:\\.\\d+)?$/.test(String(value).trim()))total[f.key]=(Number(total[f.key])||0)+(Number(value)||0);else total[f.key]=value;}});byLevel.set(key,total);});
  body=levels.map(level=>{
   const row=byLevel.get(level)||{};
   return '<tr><th>'+esc(level)+'</th>'+cols.map(f=>'<td>'+esc(row&&row[f.key]!==undefined&&row[f.key]!==null&&String(row[f.key])!==''?row[f.key]:'')+'</td>').join('')+'</tr>';
  }).join('');
 }else{
  body=rows.map((row,index)=>'<tr><th>'+String(index+1)+'</th>'+cols.map(f=>'<td>'+esc(row&&row[f.key]!==undefined&&row[f.key]!==null&&String(row[f.key])!==''?row[f.key]:'')+'</td>').join('')+'</tr>').join('');
 }
 return '<div class="table-wrap"><table class="official-annexure-table annexure-'+a+'"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
function renderSharedQPrintTable(rows){
 const levels=sharedNLevels(),map=new Map();
 (rows||[]).forEach(r=>{const level=String(r.payLevel||'');const city=String(r.location||'').trim();const col=Q_KARNATAKA_COLUMNS.find(c=>c.aliases.some(a=>a.toLowerCase()===city.toLowerCase()));if(!level||!col||col.no===50)return;const raw=String(r.employeesDrawingHra??'').trim();if(raw===''||!Number.isFinite(Number(raw))||!Number.isInteger(Number(raw))||Number(raw)<0)return;const key=level+'|'+col.no;map.set(key,(map.get(key)||0)+Number(raw));});
 const head='<colgroup><col class="q-col-level"><col class="q-col-city"><col class="q-col-city"><col class="q-col-city"><col class="q-col-city"><col class="q-col-city"><col class="q-col-city"><col class="q-col-total"></colgroup><tr><th rowspan="2">Pay Level</th><th colspan="7">Karnataka</th></tr><tr>'+Q_KARNATAKA_COLUMNS.map(c=>'<th>'+esc(c.name)+'</th>').join('')+'</tr>';
 const body=levels.map(level=>{let total=0,hasValue=false;const cells=Q_KARNATAKA_COLUMNS.map(c=>{if(c.no===50)return '<td class="q-total-cell">'+esc(hasValue?total:'')+'</td>';const key=level+'|'+c.no,value=map.get(key);if(value!==undefined){total+=value;hasValue=true;}return '<td>'+esc(value===undefined?'':value)+'</td>';}).join('');return '<tr><th>'+esc(level)+'</th>'+cells+'</tr>';}).join('');
 return '<div class="table-wrap"><table class="official-annexure-table annexure-Q"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
function renderSharedPPrintTable(rows){
 const levels=sharedNLevels();
 const cols=[{key:'city5_position',label:'Person in Position in Bengaluru (11)'},{key:'city5_hra',label:'No. of Person drawing HRA in Bengaluru (12)'}];
 const map=new Map();
 (rows||[]).forEach(r=>{const level=String(r.payLevel||'');if(!levels.includes(level))return;const current=map.get(level)||{};cols.forEach(c=>{const raw=String(r[c.key]??'').trim();if(raw!==''&&Number.isFinite(Number(raw))&&Number.isInteger(Number(raw))&&Number(raw)>=0)current[c.key]=(Number(current[c.key])||0)+Number(raw);});map.set(level,current);});
 const head='<tr><th>HRA-X cities</th>'+cols.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'</tr>';
 const body=levels.map(level=>{const row=map.get(level)||{};return '<tr><th>'+esc(level)+'</th>'+cols.map(c=>'<td>'+esc(row[c.key]===undefined?'':row[c.key])+'</td>').join('')+'</tr>';}).join('');
 return '<div class="table-wrap"><table class="official-annexure-table annexure-P"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
function printSharedEntryReturn(annexureId){
 const subOffice=$('#subOffice')?.value||'';
 if(!subOffice||subOffice!==sharedOffice){say('Select your sub-office before printing.','error');return;}
 const ids=annexureId?[annexureId]:['L','N','O','P','Q','R'].filter(a=>ctx.schemas?.[a]);
 if(ids.some(a=>!sharedWorkspace[a]||sharedWorkspace[a].error)){say('Reload all required annexures successfully before printing.','error');return;}
 const sections=ids.map((a,index)=>{
  const schema=ctx.schemas?.[a];if(!schema)return '';
  const rows=collectSharedRecords(a).filter(row=>hasOfficialSharedData(row,a));
  const fields=getOfficialSharedFields(schema.fields||[],a);
  const body=a==='P'?renderSharedPPrintTable(collectSharedRecords('P')):a==='Q'?renderSharedQPrintTable(collectSharedRecords('Q')):renderOfficialAnnexureTable(a,rows,fields);
  return '<section class="annexure '+(index?'page-break':'')+'"><h2>Annexure '+esc(a)+' — '+esc(schema.title||('Annexure '+a))+'</h2><div class="office-caption">'+esc(subOffice)+' · '+rows.length+' record(s)</div>'+body+'</section>';
 }).join('');
 const w=window.open('','_blank');
 if(!w){say('Allow pop-ups to open the print view.','error');return;}
 const signature='<div class="signature-block"><div class="signature-line"></div><strong>Signature</strong><div>Name: ______________________________</div><div>Designation: <span class="designation-blank"></span></div><div>Office: '+esc(subOffice)+'</div></div>';
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(subOffice)+' — 8th CPC Return</title><style>@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{font:10px Arial;color:#18364d;margin:0}h1{font-size:12px;margin:3px}h2{font-size:10px;border-bottom:1px solid #333;padding-bottom:5px;text-align:center;margin:0 0 7px}.office-caption{margin:6px 0 10px;color:#456;font-size:8px}.table-wrap{width:100%;overflow:visible}.official-annexure-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7px}.official-annexure-table th,.official-annexure-table td{border:1px solid #8fa3b4;padding:4px 3px;vertical-align:top;text-align:center;overflow-wrap:anywhere;word-break:break-word}.official-annexure-table thead th{background:#eaf1f6;font-weight:700}.official-annexure-table tbody th{background:#f5f8fa;white-space:nowrap}.official-annexure-table.annexure-Q{font-size:6.5px}.official-annexure-table.annexure-Q th:first-child{width:18%;text-align:left}.official-annexure-table.annexure-L{font-size:7px}.official-annexure-table.annexure-L th,.official-annexure-table.annexure-L td{padding:4px 3px;overflow-wrap:anywhere;word-break:break-word}.annexure-L-parts{display:block}.annexure-L-parts .annexure-part{break-inside:avoid;page-break-inside:avoid}.annexure-L-parts h3{font-size:9px;margin:4px 0}.official-page-break{break-before:page;page-break-before:always}.official-annexure-table.annexure-N{font-size:6.5px}.official-annexure-table.annexure-N th,.official-annexure-table.annexure-N td{padding:3px 2px}.annexure{break-inside:auto}.annexure tr{break-inside:avoid;page-break-inside:avoid}.page-break{break-before:page;page-break-before:always}.signature-block{width:260px;margin:18px 0 0 auto;text-align:center;line-height:1.6;font-size:8px;break-inside:avoid}.signature-line{height:1px;background:#222;margin-bottom:5px}.designation-blank{display:inline-block;min-width:150px;min-height:13px;vertical-align:bottom;border-bottom:1px solid #777}@media screen{body{background:#eaf0f5;padding:10px}.annexure{background:white;margin:14px auto;padding:8mm;max-width:1100px;box-shadow:0 2px 10px #0002}}@media print{body{padding:0}.annexure{margin:0;padding:0;box-shadow:none}.page-break,.official-page-break{break-before:page;page-break-before:always}}</style></head><body><h1>8th Central Pay Commission — '+esc(subOffice)+' Office Return</h1><p>Reporting Office: <strong>'+esc(subOffice)+'</strong> · '+(annexureId?'Selected annexure':'All six annexures')+' · Print generated '+esc(new Date().toLocaleString('en-IN'))+'</p>'+sections+signature+'</body></html>');
 w.document.close();
}

let wfUnit=null,wfBusy=false,wfMode='OFFICIAL',wfSeq=0;
const wfCall=(operation,extra={})=>post({action:'cpcWorkflow',operation,...(adminMode?{sessionToken:ctx.sessionToken}:{token}),...extra});
function wfUnitPanel(){
 const host=$('#wfUnit');if(!host)return;
 if(!globalThis.CPCWorkflowUI){host.innerHTML='<div class="notice error">Submission interface failed to load. Reload this page.</div><button class="btn" disabled>Submit all six annexures to Main Office</button>';return;}
 if(ctx.workflowEnabled!==true){CPCWorkflowUI.waiting(host,ctx.workflowEnabled===false?'Submission workflow is inactive. Contact ADG(B) Administrator.':"The connected web app has not reported an active submission workflow. The administrator must deploy the updated Code.gs to the existing web app, then reload this page.",'unit',()=>location.reload());return;}
 if(!wfUnit){CPCWorkflowUI.waiting(host,$('#subOffice')?.value?'Loading or unable to retrieve submission status. Reload this reporting unit.':'Select your reporting unit above to enable submission.','unit',()=>loadOwn());return;}
 CPCWorkflowUI.unit(host,wfUnit,{submit:async(nil)=>{
  if(sharedBusy()||sharedUnsaved())throw Error('Save all changes successfully before submitting.');
  const unit=sharedOffice,versions={};for(const id of ALL_ANNEXURES){const w=sharedWorkspace[id];if(!w||w.error||w.office!==unit)throw Error('Reload all six annexures.');versions[id]=Number(w.submission?.version||0);}
  wfBusy=true;$('#subOffice').disabled=true;$('#allAnnexures').querySelectorAll('input,select,textarea,button').forEach(x=>x.disabled=true);
  try{const r=await wfCall('submitUnit',{subOffice:unit,versions,nilAnnexures:nil,confirmed:true});wfUnit=r.offices[0].units.find(u=>u.name===unit);entryLastCompilation=null;say('Complete return submitted to Main Office.','success');}
  finally{wfBusy=false;$('#subOffice').disabled=false;renderAllSharedAnnexures();}
  wfUnitPanel();
 }});
}
async function wfShowProgress(){
 const host=$('#wfProgress');if(!host)return;const seq=++wfSeq;host.innerHTML='<div class="notice">Loading progress…</div>';
 try{const data=await wfCall('progress');if(seq!==wfSeq)return;const manage=ctx.kind==='MANAGE',can=manage||adminMode;
 CPCWorkflowUI.progress(host,data,{refresh:wfShowProgress,canSubmitParent:manage,submitAfterCompilation:true,canReopenUnit:can,canReopenParent:adminMode,
 mutate:can?async(op,extra)=>{if(sharedBusy()||sharedUnsaved())throw Error('Complete pending saves first.');wfBusy=true;try{await wfCall(op,extra);entryLastCompilation=null;const final=$('#wfParentFinal');if(final)final.innerHTML='';say(op==='submitParent'?'Main-office return submitted to ADG(B).':'Return reopened for correction.','success');}finally{wfBusy=false;}if(sharedOffice&&$('#subOffice'))await loadOwn();await wfShowProgress();}:null,
 viewOfficial:!adminMode?()=>wfOpenCompile('OFFICIAL'):null,viewLive:!adminMode?()=>wfOpenCompile('LIVE_DRAFTS'):null});
 }catch(e){if(seq!==wfSeq)return;host.innerHTML='<div class="notice error">'+esc(e.message)+'</div><button class="btn secondary" id="wfRetry">Retry</button>';$('#wfRetry').onclick=wfShowProgress;}
}
function wfOpenCompile(mode){wfMode=mode;const final=$('#wfParentFinal');if(final)final.innerHTML='';if(ctx.kind==='ENTRY'){switchEntryTab('compilation');return;}$('#entryCompilationPanel')?.classList.remove('hidden');$('#entryCompilationPanel')?.scrollIntoView({block:'start'});loadEntryCombinedCompilation();}
function wfAttachManager(){const el=document.createElement('section');el.innerHTML='<div class="toolbar"><button class="btn teal" id="wfManagerProgress">Office Progress &amp; Submission</button><button class="btn secondary" id="wfManagerOfficial">Official compilation — all six</button><button class="btn secondary" id="wfManagerLive">Live drafts — monitoring only</button></div><div id="wfProgress"></div><section id="entryCompilationPanel" class="hidden panel"><div class="toolbar"><h3>Office-wide compilation</h3><button class="btn secondary" id="entryRefreshCompilationBtn">↻ Refresh</button><button class="btn teal" id="entryToolbarPrint" data-action="entry-print-consolidated" disabled>Main Office consolidated</button></div><div id="entryCompiledResult"></div><div id="wfParentFinal"></div></section>';app.insertBefore(el,app.children[1]||null);const compilationPanel=$('#entryCompilationPanel'),dispatchPanel=app.querySelector('[data-action="mark-signed-sent"]')?.closest('section');if(compilationPanel&&dispatchPanel)app.insertBefore(compilationPanel,dispatchPanel);$('#wfManagerProgress').onclick=wfShowProgress;$('#wfManagerOfficial').onclick=()=>wfOpenCompile('OFFICIAL');$('#wfManagerLive').onclick=()=>wfOpenCompile('LIVE_DRAFTS');$('#entryRefreshCompilationBtn').onclick=()=>loadEntryCombinedCompilation();
 if(ctx.workflowEnabled===true){wfShowProgress();}
 else{const root=$('#wfProgress');if(globalThis.CPCWorkflowUI)CPCWorkflowUI.waiting(root,ctx.workflowEnabled===false?'Submission workflow is inactive. Contact ADG(B) Administrator.':"The connected web app has not reported an active submission workflow. The administrator must deploy the updated Code.gs to the existing web app, then reload this page.",'parent',()=>location.reload());else root.innerHTML='<div class="notice error">Submission interface failed to load. Reload this page.</div><button class="btn" disabled>Submit consolidated return to ADG(B)</button>';$('#wfManagerOfficial').disabled=true;$('#wfManagerLive').disabled=true;}
}

function renderEntry(){
 const offices=ctx.offices||[];
 setApp('<section class="workspace-hero"><div class="workspace-hero-title"><span class="workspace-hero-kicker">REGIONAL RETURN</span><h2>'+esc(ctx.parentOffice.name)+'</h2></div><p class="workspace-hero-help">Enter data in Data Entry · View office-wide compilation · Changes save as drafts when submission workflow is active</p></section><nav class="entry-main-tabs" aria-label="Workspace sections"><button type="button" class="entry-main-tab active" data-entry-tab="data">✎ Data Entry</button><button type="button" class="entry-main-tab" data-entry-tab="compilation">▦ Compilation</button>'+ (ctx.workflowEnabled?'<button type="button" class="entry-main-tab" data-entry-tab="progress">Office Progress</button>':'')+'<span style="flex:1"></span><button type="button" class="btn teal" id="entryToolbarPrint" data-action="shared-print-all">Print sub-office return</button></nav><section id="entryDataPanel"><div class="workspace-steps"><div class="workspace-step active"><span>01</span><div><b>Identify office</b><small>Select reporting unit</small></div></div><div class="workspace-step"><span>02</span><div><b>Enter information</b><small>All six annexures below</small></div></div><div class="workspace-step"><span>03</span><div><b>Auto-save &amp; live update</b><small>Changes synchronise automatically</small></div></div></div><section class="panel workspace-setup"><div class="workspace-section-label">REPORTING UNIT</div><div class="workspace-controls"><div class="field"><label>Parent office</label><input value="'+esc(ctx.parentOffice.name)+'" readonly></div><div class="field"><label>Sub-office / Unit <b class="required">*</b></label><select id="subOffice"><option value="">Select your office</option>'+offices.map(o=>'<option value="'+esc(o.name)+'">'+esc(o.name)+'</option>').join('')+'</select></div><div class="field"><label>Workspace configuration</label><div class="workspace-info"><b>Six annexures in one workspace</b><small>L, N, O, P, Q and R are loaded together.</small></div></div></div><div class="workspace-status workspace-status-inline" id="currentStatus">Select your sub-office to load all six annexures.</div></div></section><div id="allAnnexures"><div class="notice">Select your sub-office to open all six annexure forms.</div></div><div id="wfUnit"></div></section><section id="wfProgress" class="hidden"></section><section id="entryCompilationPanel" class="hidden"><div class="panel"><div class="workspace-entry-heading"><div><h3>Automatic office-wide compilation</h3><p class="small muted">Consolidated figures across all reporting units. Select Refresh to retrieve the latest saved data.</p></div><button type="button" class="btn secondary" id="entryRefreshCompilationBtn">↻ Refresh</button></div>'+ (ctx.workflowEnabled?'<div class="toolbar"><button type="button" class="btn secondary" id="wfOfficialMode">Official submitted returns</button><button type="button" class="btn secondary" id="wfLiveMode">Live drafts — monitoring only</button></div>':'')+'<div id="entryCompiledResult" class="compiled-all-result"><div class="notice">Loading latest saved compilation…</div></div></div></section><p class="footer-note">Entries are automatically saved. The parent office can print its consolidated return and forward the signed official copy to ADG(B).</p>');
 $('#subOffice').onchange=loadOwn;
 document.querySelectorAll('[data-entry-tab]').forEach(button=>button.onclick=()=>switchEntryTab(button.dataset.entryTab));
 wfUnitPanel();$('#entryRefreshCompilationBtn').onclick=loadEntryCombinedCompilation;const off=$('#wfOfficialMode'),live=$('#wfLiveMode');if(off)off.onclick=()=>wfOpenCompile('OFFICIAL');if(live)live.onclick=()=>wfOpenCompile('LIVE_DRAFTS');
}
function sharedBusy(){return wfBusy||Object.keys(sharedSaveTimers).length>0||Object.values(sharedSaving).some(Boolean)||Object.keys(sharedSaveAgain).length>0;}
function sharedUnsaved(){return Object.values(sharedDirty).some(Boolean);}
function switchEntryTab(tab){
 const data=tab==='data';if(!data&&(sharedBusy()||sharedUnsaved())){say('Save all pending changes successfully before opening Compilation.','error');return;}
 $('#entryDataPanel').classList.toggle('hidden',!data);
 $('#entryCompilationPanel').classList.toggle('hidden',tab!=='compilation');$('#wfProgress')?.classList.toggle('hidden',tab!=='progress');
 document.querySelectorAll('[data-entry-tab]').forEach(button=>button.classList.toggle('active',button.dataset.entryTab===tab));
 const print=$('#entryToolbarPrint');if(print){print.textContent=data?'Print sub-office return':'Main Office consolidated';print.dataset.action=data?'shared-print-all':'entry-print-consolidated';print.disabled=tab==='progress'||(!data&&!entryLastCompilation);print.classList.toggle('hidden',tab==='progress');}say('');if(tab==='compilation')loadEntryCombinedCompilation();if(tab==='progress')wfShowProgress();
}

function renderCompiledReadOnlyRecord(annexure,record,index,fields){
 const groups={};fields.forEach(f=>(groups[f.group||'Details']??=[]).push(f));
 let html='<article class="record-card compiled-readonly-record"><div class="record-title"><strong>Record '+(index+1)+'</strong><span class="small muted">Read-only compiled data</span></div><div class="groups">';
 Object.entries(groups).forEach(([group,items])=>{
  html+='<details open><summary>'+esc(group)+'</summary><div class="fields three-row-fields">';
  items.forEach(f=>{
   const value=record&&record[f.key]!==undefined&&record[f.key]!==null&&record[f.key]!==''?String(record[f.key]):'—';
   html+='<div class="field compiled-value-field"><label>'+esc(f.label)+(f.required?' *':'')+'</label><div class="compiled-value">'+esc(value)+'</div></div>';
  });
  html+='</div></details>';
 });
 return html+'</div></article>';
}
function renderCompiledReadOnlyRecord(annexure,record,index,fields){
 const groups={};fields.forEach(f=>(groups[f.group||'Details']??=[]).push(f));
 let html='<article class="record-card compiled-readonly-record"><div class="record-title"><strong>Record '+(index+1)+'</strong><span class="small muted">Consolidated CE(B) data · Read-only</span></div><div class="groups">';
 Object.entries(groups).forEach(([group,items])=>{
  html+='<details open><summary>'+esc(group)+'</summary><div class="fields">';
  items.forEach(f=>{
   const value=record&&record[f.key]!==undefined&&record[f.key]!==null&&record[f.key]!==''?String(record[f.key]):'—';
   html+='<div class="field compiled-value-field"><label>'+esc(f.label)+(f.required?' *':'')+'</label><div class="compiled-value">'+esc(value)+'</div></div>';
  });
  html+='</div></details>';
 });
 return html+'</div></article>';
}
function getOfficialSharedFields(fields,annexureId){
 const visible=(fields||[]).filter(f=>!['reportingOfficer','contactEmail','remarks'].includes(String(f.key||'')));
 /* Annexure P is HRA-X: Bengaluru alone is Karnataka's HRA-X city.
    Keep the original city5 keys so existing Bengaluru entries remain readable and editable. */
 return annexureId==='P'?visible.filter(f=>['city5_position','city5_hra'].includes(String(f.key||''))):visible;
}
function hasOfficialSharedData(row,annexureId){
 return Object.keys(row||{}).some(k=>!['payLevel','reportingOfficer','contactEmail','remarks'].includes(k)&&row[k]!==undefined&&row[k]!==null&&String(row[k]).trim()!=='');
}
function getMergedAnnexureRecords(workspaces,annexureId){
 return workspaces.filter(x=>x.annexure===annexureId).flatMap(x=>(x.rows||[]).filter(row=>hasOfficialSharedData(row,annexureId)));
}
function consolidateEntryL(rows,fields){
 const sums=new Set(['sanctionedStrength','inPosition','vacantOver5Years','feederSanctioned','presentSanctioned']);
 const dimensions=(fields||[]).map(f=>f.key).filter(k=>!sums.has(k)&&!['serial','sno','reportingOfficer','contactEmail','remarks'].includes(k));
 const groups=new Map(),out=[];
 for(const row of rows||[]){
  if(!String(row.cadreName??'').trim()||!String(row.postName??'').trim()||!dimensions.includes('cadreName')||!dimensions.includes('postName')||[...sums].some(k=>{const v=String(row[k]??'').trim();return v!==''&&(!Number.isSafeInteger(Number(v))||Number(v)<0);})){out.push({...row});continue;}
  const key=JSON.stringify(dimensions.map(k=>String(row[k]??'').trim()));
  if(!groups.has(key)){const first={...row};for(const k of sums)delete first[k];groups.set(key,first);out.push(first);}
  const target=groups.get(key);
  for(const k of sums){const raw=String(row[k]??'').trim();if(raw!=='')target[k]=(Number(target[k])||0)+Number(raw);}
 }
 return out;
}
function entryConsolidatedTable(a,rows,fields){
 if(a==='L')return renderOfficialAnnexureTable(a,consolidateEntryL(rows,fields),fields);
 if(a==='P')return renderSharedPPrintTable(rows);
 if(a==='Q')return renderSharedQPrintTable(rows);
 return renderOfficialAnnexureTable(a,rows,fields);
}
let entryLastCompilation=null;
function renderEntryCompilationResult(compilation,generated,selectedOffice='__ALL__'){
 const host=$('#entryCompiledResult'),allWorkspaces=compilation.workspaces||[];
 const workspaces=selectedOffice==='__ALL__'?allWorkspaces:allWorkspaces.filter(x=>String(x.subOffice||'')===selectedOffice);
 const offices=compilation.offices||[],annexures=compilation.annexures||[];
 const total=annexures.reduce((n,a)=>n+getMergedAnnexureRecords(workspaces,a.id).length,0);
 const officeLabel=String(ctx.parentOffice?.name||'Main Office')+(compilation.workflowEnabled?(compilation.mode==='LIVE_DRAFTS'?' — LIVE DRAFTS (not official)':' — Official submitted returns ('+(compilation.progress?.submitted||0)+'/'+(compilation.progress?.total||0)+' units submitted)'):' — Consolidated Return');
 const contributed=[...new Set(workspaces.filter(x=>(x.rows||[]).some(row=>hasOfficialSharedData(row,x.annexure))).map(x=>String(x.subOffice||'')))].filter(Boolean).length;
 const sections=annexures.map(a=>{
  const fields=getOfficialSharedFields(a.fields||[],a.id),rows=getMergedAnnexureRecords(workspaces,a.id);
  const table=entryConsolidatedTable(a.id,rows,fields);
  const empty='<div class="empty">No saved records have been received for this annexure yet. The complete official table structure is shown above.</div>';
  return '<details class="compiled-annexure compiled-form-annexure" open><summary><strong>'+esc(a.title||('Annexure '+a.id))+'</strong><span>'+rows.length+' source record(s)</span></summary><div class="compiled-annexure-body">'+table+(rows.length?'':empty)+'</div></details>';
 }).join('');
 host.innerHTML='<div class="notice '+(total?'success':'')+'" data-entry-compiled="1">'+esc(officeLabel)+' · '+contributed+'/'+offices.length+' units with data · '+total+' source records · Updated '+esc(generated)+'<br><small>Numeric counts are combined across units. Annexure L combines only matching cadre/post attributes; differing attributes remain separate. Blank cells remain blank.</small></div>'+sections;
 entryLastCompilation={compilation,generated};
 const print=$('#entryToolbarPrint');if(print&&print.dataset.action==='entry-print-consolidated')print.disabled=false;
}
let entryCompilationRequestInFlight=false;
async function loadEntryCombinedCompilation(options={}){
 const host=$('#entryCompiledResult'),button=$('#entryRefreshCompilationBtn');
 if(!host||entryCompilationRequestInFlight)return;
 const silent=!!options.silent;
 const hasRendered=!!host.querySelector('[data-entry-compiled]');
 const selectedOffice=$('#entryPrintOfficeSelect')?.value||'__ALL__';
 entryCompilationRequestInFlight=true;const startedMode=wfMode;const final=$('#wfParentFinal');if(final){final.innerHTML='';}
 if(button){button.disabled=true;button.textContent='Loading…';}
 // Keep the last successful report and its print controls visible during background refresh.
 if(!silent||!hasRendered)host.innerHTML='<div class="notice">Loading latest saved office-wide compilation…</div>';const print=$('#entryToolbarPrint');if(print&&print.dataset.action==='entry-print-consolidated')print.disabled=true;
 try{
  const requestedMode=wfMode;
  const stagedParent=ctx.kind==='MANAGE'&&ctx.workflowEnabled===true&&requestedMode==='OFFICIAL';
  const before=stagedParent?(await wfCall('progress')).offices?.find(p=>p.id===ctx.parentOffice.id):null;
  const r=await post({action:'cpcSharedParentWorkspaceCompilation',token,mode:wfMode==='LIVE_DRAFTS'?'LIVE_DRAFTS':'OFFICIAL'});if(requestedMode!==wfMode)return;
  if(!r?.ok)throw new Error(r?.message||'Could not load the parent-office compilation.');
  if(!(r.offices||[]).length)throw new Error('No reporting units are configured for this parent office.');
  renderEntryCompilationResult(r,new Date().toLocaleString('en-IN'),selectedOffice);
  if(stagedParent&&final&&requestedMode===wfMode){
   const after=(await wfCall('progress')).offices?.find(p=>p.id===ctx.parentOffice.id);
   if(requestedMode!==wfMode)return;
   const complete=r.workflowEnabled===true&&r.mode==='MAIN_OFFICE_SUBMITTED'&&selectedOffice==='__ALL__'&&['L','N','O','P','Q','R'].every(id=>r.annexures?.some(a=>a.id===id));
   const same=CPCWorkflowUI.parentSnapshot(before)===CPCWorkflowUI.parentSnapshot(after);
   CPCWorkflowUI.parent(final,after,{reviewed:complete&&same,submit:async extra=>{
    if(sharedBusy()||sharedUnsaved()||entryCompilationRequestInFlight||wfMode!=='OFFICIAL')throw Error('Complete pending saves and reload the official compilation.');
    wfBusy=true;try{await wfCall('submitParent',extra);say('Main-office return submitted to ADG(B).','success');}finally{wfBusy=false;}
    entryLastCompilation=null;await wfShowProgress();await loadEntryCombinedCompilation();
   }});
  }
 }catch(e){
  if(final)final.innerHTML='';
  if(!silent||!hasRendered)host.innerHTML='<div class="notice error">Compilation could not be completed. '+esc(e.message)+'</div>';
  else {
   let warning=host.querySelector('[data-compile-refresh-warning]');
   if(!warning){warning=document.createElement('div');warning.dataset.compileRefreshWarning='1';warning.className='notice error';host.prepend(warning);}
   warning.textContent='Background refresh failed; the last successfully loaded compilation is still displayed. '+e.message;
  }
 }finally{
  entryCompilationRequestInFlight=false;
  if(button){button.disabled=false;button.textContent='↻ Refresh';}if(print&&print.dataset.action==='entry-print-consolidated')print.disabled=!host.querySelector('[data-entry-compiled]')||entryLastCompilation?.compilation?.mode==='LIVE_DRAFTS';if(startedMode!==wfMode&&host.isConnected)loadEntryCombinedCompilation();
 }
}
function printEntryCombinedCompilation(compilation,generated,selectedOffice='__ALL__'){
 if(compilation.mode==='LIVE_DRAFTS'){say('Draft data cannot be printed as an official return. Select Official submitted returns.','error');return;}
 const annexures=compilation.annexures||[],allWorkspaces=compilation.workspaces||[];
 const workspaces=selectedOffice==='__ALL__'?allWorkspaces:allWorkspaces.filter(x=>String(x.subOffice||'')===selectedOffice);
 const officeLabel=selectedOffice==='__ALL__'?(String(ctx.parentOffice?.name||'Main Office')+' — Consolidated'+(compilation.workflowEnabled?' ('+(compilation.progress?.submitted||0)+'/'+(compilation.progress?.total||0)+' submitted units)':'')):selectedOffice;
 const signatureBlock='<div class="signature-block"><div class="signature-line"></div><div class="signature-label">Signature</div><div class="signature-detail">Name: ______________________________</div><div class="signature-detail">Designation: <span class="designation-blank"></span></div><div class="signature-detail">Office: '+esc(selectedOffice==='__ALL__'?(ctx.parentOffice?.name||'Main Office'):officeLabel)+'</div></div>';
 // Allow printing a blank working copy when this office has not entered records.
 const sections=annexures.map((a,index)=>{
  const fields=getOfficialSharedFields(a.fields||[],a.id);
  const rows=getMergedAnnexureRecords(workspaces,a.id);
  const records=entryConsolidatedTable(a.id,rows,fields);
  return '<section class="annexure '+(index?'page-break':'')+'"><h2>'+esc(a.title||('Annexure '+a.id))+' — '+esc(officeLabel)+' Return</h2><div class="office-caption">'+esc(officeLabel)+' · '+rows.length+' record(s)</div>'+records+'</section>';
 }).join('');
 const w=window.open('','_blank');
 if(!w){say('Allow pop-ups to open the complete report print view.','error');return;}
 w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>'+esc(officeLabel)+' — 8th CPC Return</title><style>@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}body{font:10px Arial;color:#18364d;margin:0}h1{font-size:12px;margin:3px}h2{font-size:10px;border-bottom:1px solid #333;padding-bottom:5px;text-align:center;margin:0 0 7px}.meta,.office-caption{margin:6px 0 10px;color:#456;font-size:8px}.table-wrap{width:100%;overflow:visible}.official-annexure-table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:7px}.official-annexure-table th,.official-annexure-table td{border:1px solid #8fa3b4;padding:4px 3px;vertical-align:top;text-align:center;overflow-wrap:anywhere;word-break:break-word}.official-annexure-table thead th{background:#eaf1f6;font-weight:700}.official-annexure-table tbody th{background:#f5f8fa;white-space:nowrap}.official-annexure-table.annexure-N{font-size:6.5px}.official-annexure-table.annexure-N th,.official-annexure-table.annexure-N td{padding:3px 2px}.annexure{break-inside:auto}.annexure tr{break-inside:avoid;page-break-inside:avoid}.official-page-break,.page-break{break-before:page;page-break-before:always}.annexure-part{break-inside:avoid;page-break-inside:avoid}.signature-block{width:260px;margin:18px 0 0 auto;text-align:center;font-size:8px;break-inside:avoid}.signature-line{height:1px;background:#222;margin-bottom:5px}.designation-blank{display:inline-block;min-width:150px;min-height:13px;vertical-align:bottom;border-bottom:1px solid #777}.signature-label{font-weight:bold;margin-bottom:9px}.signature-detail{font-size:8px;margin-top:4px}@media screen{body{background:#eaf0f5;padding:10px}.annexure{background:white;margin:14px auto;padding:8mm;max-width:1100px;box-shadow:0 2px 10px #0002}}@media print{body{padding:0}.annexure{margin:0;padding:0;box-shadow:none}}</style></head><body><h1>'+esc(officeLabel)+' — 8th Central Pay Commission Return</h1><p class="meta">'+esc(officeLabel)+' · '+(selectedOffice==='__ALL__'?'All reporting-office submissions combined':'Only records entered by the selected sub-office')+' · '+annexures.length+' annexures · Generated '+esc(generated)+'</p>'+sections+signatureBlock+'</body></html>');
 w.document.close();
}
function sharedNLevels(){return ['Level 1','Level 2','Level 3','Level 4','Level 5','Level 5A','Level 6','Level 7','Level 8','Level 9','Level 10','Level 10A','Level 10B','Level 11','Level 12','Level 12A','Level 12B','Level 13','Level 13A','Level 13B','Level 14','Level 15','Level 16','Level 17','Level 18'];}
function renderSharedNGrid(rows,locked){
 const levels=sharedNLevels(),map=new Map((rows||[]).map(r=>[String(r.payLevel||''),r]));
 const ordered=levels.map(level=>map.get(level)||{payLevel:level});
 (rows||[]).filter(r=>r.payLevel&&!levels.includes(r.payLevel)).forEach(r=>ordered.push(r));
 const codes=['r1h1','r1h2','r1h3','r2h1','r2h2','r2h3','r3h1','r3h2','r3h3'];
 const fields=ctx.schemas.N.fields.filter(f=>!['reportingOfficer','contactEmail','remarks'].includes(f.key)),cols=['2324','2425'].flatMap((fy,yi)=>codes.map((code,ki)=>({key:code+'_'+fy,zone:code.slice(0,2).toUpperCase(),half:code.slice(2).toUpperCase(),year:yi?'2024-25':'2023-24',number:yi*9+ki+1})));
 let html='<div class="n-grid-intro"><div><strong>Pay Level-wise hardship allowance employee-months</strong><small>Enter employee-months for each region and half-year. Column descriptions follow the official PDF.</small></div><span>Official Pay Level schedule</span></div><div class="n-grid-scroll"><table class="n-grid"><thead><tr><th class="n-level-head" rowspan="2">Pay Level</th><th colspan="9">FY 2023-24</th><th colspan="9">FY 2024-25</th></tr><tr>'+cols.map(c=>'<th title="'+esc('Number of Employee-Months for Which '+c.zone+c.half+' Allowance Was Paid - FY '+c.year+' ('+c.number+')')+'"><span>Number of Employee-Months for Which '+c.zone+c.half+' Allowance Was Paid - FY '+c.year+' ('+c.number+')</span></th>').join('')+'</tr></thead><tbody>';
 ordered.forEach((r,i)=>{html+='<tr data-paylevel-row="'+i+'" data-paylevel="'+esc(r.payLevel)+'"><th class="n-level">'+esc(r.payLevel)+'</th>'+cols.map(c=>'<td><input data-key="'+c.key+'" type="number" min="0" step="1" '+(locked?'disabled':'')+' value="'+esc(r[c.key]??'')+'" placeholder="0 if nil"></td>').join('')+'</tr>';});
 html+='</tbody></table></div>';
 return {html,rows:ordered};
}
const P_KARNATAKA_COLUMNS=[{key:'city5_position',label:'Person in Position in Bengaluru (11)'},{key:'city5_hra',label:'No. of Person drawing HRA in Bengaluru (12)'}];
function renderSharedPGrid(rows,locked){
 const levels=sharedNLevels(),map=new Map();
 (rows||[]).forEach(r=>{
  const level=String(r.payLevel||'');
  if(!level||!levels.includes(level))return;
  const current=map.get(level)||{};
  P_KARNATAKA_COLUMNS.forEach(c=>{
   const raw=String(r[c.key]??'').trim();
   if(raw!==''&&Number.isFinite(Number(raw))&&Number.isInteger(Number(raw))&&Number(raw)>=0)current[c.key]=Number(raw);
  });
  map.set(level,current);
 });
 const head='<tr><th>HRA-X cities</th>'+P_KARNATAKA_COLUMNS.map(c=>'<th>'+esc(c.label)+'</th>').join('')+'</tr>';
 const body=levels.map(level=>{
  const row=map.get(level)||{};
  const cells=P_KARNATAKA_COLUMNS.map(c=>{
   const value=row[c.key]===undefined?'':esc(row[c.key]);
   return '<td><input class="p-matrix-input" type="number" min="0" step="1" inputmode="numeric" data-p-level="'+esc(level)+'" data-p-field="'+c.key+'" aria-label="'+esc(level+' '+c.label)+'" '+(locked?'disabled':'')+' value="'+value+'" placeholder="—"></td>';
  }).join('');
  return '<tr><th>'+esc(level)+'</th>'+cells+'</tr>';
 }).join('');
 return '<div class="notice info">Annexure P — Karnataka office extract. Only Bengaluru is applicable in this Karnataka-specific entry view. The official PDF headings and column numbers 11 and 12 are retained; all other HRA-X cities are excluded from this office form.</div><div class="table-wrap p-matrix-wrap"><table class="official-annexure-table annexure-P"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
function isAdgbBengaluruWorkspace(){
 // This shared-entry portal is issued only by the O/o ADG(B) administrator.
 // Do not infer the parent office from a display label: some links identify
 // the parent as a division/zone code (for example, CE-II), which previously
 // caused the full 171-city national matrix to be rendered for a local office.
 return !!ctx && !!ctx.parentOffice;
}
function isAdgbQLocation(value){
 const v=String(value||'').trim();
 // Annexure Q cities applicable to the ADG(B) return.
 return /^(?:Bengaluru|Bangalore|Mysore|Mysuru|Hubli|Hubballi|Gubbi|Challekere|Challakere|Mangalore|Mangaluru|Kalaburgi|Kalaburagi|Gulbarga|Gomti)$/i.test(v);
}
function officialQLocationOptions(field){
 const options=(field?.options||[]).map(v=>String(v));
 if(isAdgbBengaluruWorkspace())return ['Bengaluru','Mysore','Hubli','Gubbi','Challakere','Mangalore','Kalaburgi','Gomti','Other (Specify City)'];
 return options;
}
function renderSharedRecordCard(a,record,index,schema,locked){
 const groups={};schema.fields.filter(f=>!['reportingOfficer','contactEmail','remarks'].includes(f.key)).forEach(f=>(groups[f.group||'Details']??=[]).push(f));
 let html='<article class="record-card" data-record="'+index+'" data-annexure="'+a+'"><div class="record-title"><strong>Record '+(index+1)+'</strong>'+(locked?'':'<button type="button" class="btn danger" data-action="shared-remove-record" data-annexure="'+a+'" data-index="'+index+'">Remove</button>')+'</div>'+(a==='L'?'<div class="shared-record-serial"><label>S. No. (1)</label><strong>'+(index+1)+'</strong></div>':'')+'<div class="groups">';
 Object.entries(groups).forEach(([group,fields])=>{
  html+='<details open><summary>'+esc(group)+'</summary><div class="fields">';
  fields.forEach(f=>{
   const val=record[f.key]??'',type=f.type==='number'?'number':(f.type==='select'?'select':'text'),requiredAttr=f.required?'aria-required="true"':'';
   let control='';
   if(type==='select'){const isLocation=a==='Q'&&/location|city/i.test(String(f.key||'')+' '+String(f.label||''));const opts=(isLocation?officialQLocationOptions(f):(f.options||[]).map(String));const known=isLocation&&isAdgbBengaluruWorkspace()?isAdgbQLocation(val):opts.includes(String(val));const selected=known?String(val):(isLocation&&isAdgbBengaluruWorkspace()?'Other (Specify City)':String(val));if(selected&&!opts.includes(selected))opts.unshift(selected);control='<select data-key="'+esc(f.key)+'" '+requiredAttr+' '+(locked?'disabled':'')+'><option value="">Select</option>'+opts.map(v=>'<option value="'+esc(v)+'" '+(selected===String(v)?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>'+(isLocation&&isAdgbBengaluruWorkspace()?'<input class="location-other-input" data-key="locationOther" type="text" value="'+esc(known?'':val)+'" placeholder="Enter other city name" '+(locked?'disabled':'')+' style="'+(selected==='Other (Specify City)'?'':'display:none;')+' margin-top:7px;">':'');}
   else control='<input data-key="'+esc(f.key)+'" '+requiredAttr+' type="'+type+'" '+(type==='number'?'min="0" step="any"':'')+' '+(locked?'disabled':'')+' value="'+esc(val)+'" placeholder="'+(type==='number'?'Enter 0 if nil':'Enter '+esc(cpcOfficialLabel(a,f)))+'">';
   html+='<div class="field shared-input-field '+(f.required?'is-required':'is-optional')+'"><label>'+esc(cpcOfficialLabel(a,f))+(f.required?' *':'')+'</label>'+control+'</div>';
  });
  html+='</div></details>';
 });
 return html+'</div></article>';
}
const Q_KARNATAKA_COLUMNS=[{name:'Karnataka Mysuru (44)',short:'Mysuru',no:44,aliases:['Mysore','Mysuru']},{name:'Karnataka Mangaluru (45)',short:'Mangaluru',no:45,aliases:['Mangalore','Mangaluru']},{name:'Karnataka Kalaburagi (46)',short:'Kalaburagi',no:46,aliases:['Kalaburgi','Kalaburagi','Gulbarga']},{name:'Karnataka Hubli-Dharwad (47)',short:'Hubli-Dharwad',no:47,aliases:['Hubli','Hubballi','Hubli-Dharwad']},{name:'Karnataka Belagavi (48)',short:'Belagavi',no:48,aliases:['Belgaum','Belagavi']},{name:'Karnataka Other than these cities (49)',short:'Other than these cities',no:49,aliases:['Other','Other than these cities']},{name:'Karnataka (Sum of Column (44) to (49)) (50)',short:'Karnataka Total',no:50,aliases:[]}];
function renderSharedQGrid(rows){
 const levels=sharedNLevels(),map=new Map();
 (rows||[]).forEach(r=>{const level=String(r.payLevel||'');const city=String(r.location||'').trim();const col=Q_KARNATAKA_COLUMNS.find(c=>c.aliases.some(a=>a.toLowerCase()===city.toLowerCase()));if(!level||!col||col.no===50)return;const key=level+'|'+col.no;const current=map.get(key);const raw=String(r.employeesDrawingHra??'').trim();const val=raw===''?NaN:Number(raw);if(Number.isFinite(val)&&Number.isInteger(val)&&val>=0)map.set(key,(current||0)+val);});
 const head='<tr><th rowspan="2">Pay Level</th><th colspan="7">Karnataka</th></tr><tr>'+Q_KARNATAKA_COLUMNS.map(c=>'<th>'+esc(c.name)+'</th>').join('')+'</tr>';
 const body=levels.map(level=>{let total=0,has=false;const cells=Q_KARNATAKA_COLUMNS.map(c=>{if(c.no===50)return '<td><input class="q-matrix-input q-total-input" type="text" readonly tabindex="-1" aria-label="'+esc(level+' '+c.name)+' total" data-q-total="'+esc(level)+'" value="'+(has?esc(total):'')+'" placeholder="—"></td>';const value=map.get(level+'|'+c.no);if(value!==undefined){total+=value;has=true;}return '<td><input class="q-matrix-input" type="number" min="0" step="1" inputmode="numeric" data-q-level="'+esc(level)+'" data-q-location="'+esc(c.short||c.name)+'" aria-label="'+esc(level+' '+c.name)+'" value="'+(value===undefined?'':esc(value))+'" placeholder="—"></td>';}).join('');return '<tr><th>'+esc(level)+'</th>'+cells+'</tr>';}).join('');
 return '<div class="notice info">Annexure Q — Karnataka only. Column headings and serial numbers follow the supplied official PDF exactly (columns 44–50). Enter counts against the printed Pay Levels; column 50 is calculated as the sum of columns 44–49.</div><div class="table-wrap q-matrix-wrap"><table class="official-annexure-table annexure-Q"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
function renderSharedAnnexure(a){
 const w=sharedWorkspace[a]||{rows:[{}],submission:null,error:''},schema=ctx.schemas[a];let rows=w.rows&&w.rows.length?w.rows:[{}];if(a==='N'){const ng=renderSharedNGrid(rows,false);rows=ng.rows;w.rows=rows;}
 const locked=!!w.error||!!(ctx.workflowEnabled&&wfUnit?.locked);
 const status=ctx.workflowEnabled&&wfUnit?.locked?(wfUnit.annexures.find(x=>x.id===a)?.status||'LOCKED'):w.submission?String(w.submission.status||'LIVE'):'NOT SAVED';
 const heading=schema.title||('Annexure '+a),officialFieldCount=getOfficialSharedFields(schema.fields||[],a).length+(a==='L'?1:0);
 let html='<section class="panel workspace-entry-panel shared-annexure-card" id="shared-annexure-'+a+'" data-shared-annexure="'+a+'"><div class="workspace-entry-heading"><div><div class="workspace-section-label">ANNEXURE '+a+'</div><h3>'+esc(heading)+'</h3><p class="small muted">'+officialFieldCount+' official fields · '+rows.length+' record(s) · Status: '+esc(status)+(w.submission?.submittedAt?' · Submitted '+esc(date(w.submission.submittedAt)):'')+'</p></div><span class="workspace-secure-pill">'+'Automatic saving'+'</span></div>';
 if(w.error)html+='<div class="notice error">Saved data could not be loaded: '+esc(w.error)+'. Entry and printing are blocked for this annexure. Reload the office before editing.</div>';if(a==='R')html+='<div class="notice info">Official columns (9) and (10): 2nd and 3rd MACP for employees with 20–&lt;30 years of service. Review any values saved under earlier labels before certifying.</div>';
 if(w.submission?.reviewRemark)html+='<div class="notice '+(status==='RETURNED'?'error':'')+'"><strong>Previous parent-office review · '+esc(w.submission.status||'')+'</strong><div>'+esc(w.submission.reviewRemark)+'</div><small>Reviewed '+esc(date(w.submission.reviewedAt))+' · '+esc(w.submission.reviewedBy||'Parent office')+'</small></div>';
 html+='<div class="shared-status-stack"><div class="notice shared-autosave-status" data-autosave-status><strong>Auto-save</strong><span>Changes are saved automatically after you pause typing.</span></div>';
 html+='<div class="notice shared-quality-status" data-quality-status role="status" aria-live="polite">Checking required fields…</div></div>';
 html+=a==='N'?renderSharedNGrid(rows,locked).html:(a==='Q'?renderSharedQGrid(rows):(a==='P'?renderSharedPGrid(rows,locked):'<div class="shared-record-list">'+rows.map((r,i)=>renderSharedRecordCard(a,r,i,schema,locked)).join('')+'</div>'));
 html+='<div class="actions no-print shared-annexure-actions"><button type="button" class="btn secondary" data-action="shared-print-annexure" data-annexure="'+a+'">Print this annexure</button><button type="button" class="btn danger" data-action="shared-reset-annexure" data-annexure="'+a+'">Reset form</button>'+(a==='N'||a==='Q'||a==='P'?'':'<button type="button" class="btn secondary" data-action="shared-add-record" data-annexure="'+a+'">+ Add Record</button>')+'<span style="flex:1"></span><span class="small muted" data-version-label>'+(w.submission?'Version '+esc(w.submission.version||'1'):'Waiting for first entry')+'</span><button type="button" class="btn secondary" data-action="shared-save" data-annexure="'+a+'">Save now</button></div></section>';
 return html;
}
function renderAllSharedAnnexures(){
 const host=$('#allAnnexures');const ids=['L','N','O','P','Q','R'].filter(a=>ctx.schemas&&ctx.schemas[a]);
 host.innerHTML=ids.map(renderSharedAnnexure).join('');
 ids.forEach(a=>{const card=document.querySelector('[data-shared-annexure="'+a+'"]');if(sharedWorkspace[a]?.error||(ctx.workflowEnabled&&(!wfUnit||wfUnit.locked||wfBusy))){card?.querySelectorAll('input,select,textarea,button').forEach(el=>{el.disabled=!el.matches('[data-action="shared-print-annexure"]')||!!sharedWorkspace[a]?.error;});return;}updateSharedFieldStates(a);updateSharedQuality(a);});
}
async function loadOwn(){
 const selector=$('#subOffice');if(!selector)return;const sub=selector.value;
 if(sharedBusy()){selector.value=sharedOffice;say('A save is still in progress. Wait until the saved status appears before switching office.','error');return;}
 if(sharedUnsaved()&&!confirm('There are unsaved changes. Discard them and reload the office?')){selector.value=sharedOffice;return;}
 const generation=++sharedLoadGeneration;sharedOffice=sub;sharedWorkspace={};sharedDirty={};if(ctx.workflowEnabled){wfUnit=null;const x=$('#wfUnit');if(x){x.innerHTML='<div class="notice">Loading formal submission status…</div><button class="btn" disabled>Submit all six annexures to Main Office</button>';}}
 if(!sub){if(ctx.workflowEnabled&&typeof wfUnitPanel==='function')wfUnitPanel();$('#allAnnexures').innerHTML='<div class="notice">Select your sub-office to open all six annexure forms.</div>';$('#currentStatus').textContent='Select your sub-office to load all six annexures.';return;}
 $('#currentStatus').textContent='Loading saved drafts and submission status for all six annexures…';
 $('#allAnnexures').innerHTML='<div class="notice">Loading all six annexures…</div>';
 const ids=['L','N','O','P','Q','R'].filter(a=>ctx.schemas&&ctx.schemas[a]);
 const results=await Promise.all(ids.map(async a=>{
  try{
   const r=await post({action:'cpcSharedGetOwnSubmission',token,subOffice:sub,annexure:a});
   if(!r.ok)throw new Error(r.message||'Could not load Annexure '+a);
   const subm=r.submission||null;
   return [a,{office:sub,rows:subm&&subm.rows&&subm.rows.length?subm.rows:[{}],submission:subm,error:''}];
  }catch(e){return [a,{office:sub,rows:[{}],submission:null,error:e.message}];}
 }));
 if(generation!==sharedLoadGeneration||$('#subOffice')?.value!==sub)return;
 sharedWorkspace=Object.fromEntries(results);
 if(ctx.workflowEnabled){try{const p=await wfCall('progress');if(generation!==sharedLoadGeneration||$('#subOffice')?.value!==sub)return;wfUnit=p.offices[0].units.find(u=>u.name===sub)||null;}catch(e){if(generation!==sharedLoadGeneration)return;wfUnit=null;say(e.message,'error');}wfUnitPanel();}
 renderAllSharedAnnexures();
 const errors=results.filter(x=>x[1].error);
 $('#currentStatus').textContent=errors.length?'Loaded with '+errors.length+' annexure error(s). Check the affected annexure card.':ctx.workflowEnabled?(wfUnit?.locked?'Submitted return — editing locked.':wfUnit?'Drafts loaded. Save and submit all six when complete.':'Submission status unavailable; editing paused.'):'All six annexures loaded. Automatic saving is active; parent office and ADG(B) receive each saved update.';
}
function collectSharedRecords(a){
 const card=document.querySelector('[data-shared-annexure="'+a+'"]');if(!card)return [];
 if(a==='N'){return [...card.querySelectorAll('tbody [data-paylevel-row]')].map(row=>{const obj={payLevel:row.dataset.paylevel};row.querySelectorAll('[data-key]').forEach(el=>obj[el.dataset.key]=el.value);return obj;});}if(a==='Q'){return [...card.querySelectorAll('[data-q-level][data-q-location]')].filter(el=>String(el.value).trim()!=='').map(el=>({payLevel:el.dataset.qLevel,location:el.dataset.qLocation,employeesDrawingHra:el.value}));}if(a==='P'){return [...card.querySelectorAll('[data-p-level][data-p-field]')].reduce((out,el)=>{const level=el.dataset.pLevel;let row=out.find(x=>x.payLevel===level);if(!row){row={payLevel:level};out.push(row);}if(String(el.value).trim()!=='')row[el.dataset.pField]=el.value;return out;},[]).filter(row=>Object.keys(row).length>1);}
 return [...card.querySelectorAll('[data-record]')].map(row=>{const obj={};row.querySelectorAll('[data-key]').forEach(el=>{if(el.dataset.key!=='locationOther')obj[el.dataset.key]=el.value;});const loc=row.querySelector('[data-key="location"]'),other=row.querySelector('[data-key="locationOther"]');if(loc?.value==='Other (Specify City)')obj.location=String(other?.value||'').trim();return obj;});
}
function updateSharedFieldStates(a){
 const card=document.querySelector('[data-shared-annexure="'+a+'"]');if(!card)return;
 card.querySelectorAll('[data-key]').forEach(el=>{
  const empty=String(el.value??'').trim()==='';
  el.classList.toggle('is-empty',empty);el.classList.toggle('is-filled',!empty);
  const field=el.closest('.field');if(field){field.classList.toggle('field-empty',empty);field.classList.toggle('field-filled',!empty);}
  if(el.hasAttribute('aria-required'))el.setAttribute('aria-invalid',empty?'true':'false');
 });
}
function updateSharedQuality(a){
 const card=document.querySelector('[data-shared-annexure="'+a+'"]');if(!card||!ctx?.schemas?.[a])return;
 const fields=getOfficialSharedFields(ctx.schemas[a].fields||[],a),rows=collectSharedRecords(a),note=card.querySelector('[data-quality-status]');if(a==='P'){const inputs=[...card.querySelectorAll('[data-p-level][data-p-field]')],filled=inputs.filter(el=>String(el.value).trim()!==''),bad=filled.filter(el=>!Number.isFinite(Number(el.value))||Number(el.value)<0||!Number.isInteger(Number(el.value))).length;if(note){note.className='notice shared-quality-status'+(bad?' quality-review':' quality-clear');note.innerHTML='<strong>Entry progress: '+filled.length+' / '+inputs.length+' Bengaluru cells filled</strong> · '+(bad?bad+' invalid count(s); enter whole numbers zero or above.':'Karnataka Annexure P uses official Bengaluru columns 11 and 12.');}return;}if(a==='Q'){const inputs=[...card.querySelectorAll('[data-q-level]')],filled=inputs.filter(el=>String(el.value).trim()!==''),bad=filled.filter(el=>!Number.isFinite(Number(el.value))||Number(el.value)<0||!Number.isInteger(Number(el.value))).length;const totals={};filled.forEach(el=>{totals[el.dataset.qLevel]=(totals[el.dataset.qLevel]||0)+Number(el.value);});card.querySelectorAll('[data-q-total]').forEach(el=>{const v=totals[el.dataset.qTotal];el.value=v===undefined?'':String(v);});if(note){note.className='notice shared-quality-status'+(bad?' quality-review':' quality-clear');note.innerHTML='<strong>Entry progress: '+filled.length+' / '+inputs.length+' location cells filled</strong> · '+(bad?bad+' invalid count(s); enter whole numbers zero or above.':'Karnataka totals calculate automatically.');}updateSharedFieldStates(a);return;}
 let missing=0,invalidNumbers=0,invalidOptions=0;
 rows.forEach(row=>fields.forEach(f=>{
  const value=row?.[f.key],empty=value===undefined||value===null||String(value).trim()==='';
  if(f.required&&empty)missing++;
  if(!empty&&f.type==='number'&&(!Number.isFinite(Number(value))||Number(value)<0))invalidNumbers++;
  if(!empty&&f.type==='select'&&!(f.key==='location'&&isAdgbBengaluruWorkspace())&&Array.isArray(f.options)&&f.options.length&&!f.options.map(String).includes(String(value)))invalidOptions++;
 }));
 updateSharedFieldStates(a);
 if(!note)return;
 const totalFields=rows.length*fields.length,filledFields=rows.reduce((n,row)=>n+fields.filter(f=>String(row?.[f.key]??'').trim()!=='').length,0);
 const issues=[];
 if(missing)issues.push(missing+' required field(s) still blank');
 if(invalidNumbers)issues.push(invalidNumbers+' invalid numeric value(s)');
 if(invalidOptions)issues.push(invalidOptions+' value(s) outside the prescribed options');
 note.className='notice shared-quality-status'+(issues.length?' quality-review':' quality-clear');
 note.innerHTML='<strong>Entry progress: '+filledFields+' / '+totalFields+' fields filled</strong> · '+(totalFields-filledFields)+' blank · '+(issues.length?'<span class="quality-warning">'+esc(issues.join(' · '))+'</span>. Drafts can still be auto-saved; review before forwarding.':'No missing required fields or detected format issues. Verify figures against source records before forwarding.');
}

function validateSharedMatrixForSubmit(a){
 if(a!=='P'&&a!=='Q')return true;
 const card=document.querySelector('[data-shared-annexure="'+a+'"]');if(!card)return true;
 const selector=a==='P'?'[data-p-level][data-p-field]':'[data-q-level][data-q-location]';
 const inputs=[...card.querySelectorAll(selector)];
 const invalid=inputs.filter(el=>String(el.value).trim()!==''&&(!Number.isFinite(Number(el.value))||Number(el.value)<0||!Number.isInteger(Number(el.value))));
 inputs.forEach(el=>{el.setCustomValidity('');el.removeAttribute('aria-invalid');});
 if(!invalid.length)return true;
 invalid.forEach(el=>{el.setCustomValidity('Enter a whole number zero or greater.');el.setAttribute('aria-invalid','true');});
 const first=invalid[0];first.focus();first.reportValidity();
 const note=card.querySelector('[data-quality-status]');
 if(note){note.className='notice shared-quality-status quality-review';note.textContent='Submission blocked · '+invalid.length+' invalid count(s). Enter whole numbers zero or greater in the highlighted cells.';}
 say('Annexure '+a+' was not submitted. Correct the highlighted numeric entries first.','error');
 return false;
}

async function saveSharedAnnexure(a,submit,silent=false,allowEmpty=false){
 const sub=$('#subOffice')?.value,w=sharedWorkspace[a];if(ctx.workflowEnabled&&(!wfUnit||wfUnit.locked||wfBusy)){if(!silent)say('Return locked or status unavailable.','error');return;}if(!sub||!w||w.office!==sub||sub!==sharedOffice||w.error){if(!silent)say('Saved data is not ready. Reload the reporting unit before saving.','error');return;}
 if(submit&&!validateSharedMatrixForSubmit(a))return;
 const rows=collectSharedRecords(a),revision=w.editRevision||0;w.rows=rows;
 if(!allowEmpty&&!rows.some(row=>hasOfficialSharedData(row,a))){if(!w.submission)delete sharedDirty[a];
  const card=document.querySelector('[data-shared-annexure="'+a+'"]'),note=card?.querySelector('[data-autosave-status]');
  if(note){note.className='notice';note.textContent=w.submission?'Blank change not saved. Use Reset form to clear a previously saved return.':'Not saved yet · Enter at least one official field before saving this annexure.';}
  if(!silent)say('No official data entered in Annexure '+a+'. Nothing was saved.','error');
  return;
 }
 if(sharedSaveTimers[a]){clearTimeout(sharedSaveTimers[a]);delete sharedSaveTimers[a];}
 if(sharedSaving[a]){sharedSaveAgain[a]={silent:silent,submit:submit,allowEmpty:allowEmpty};return;}
 sharedSaving[a]=true;
 const card=document.querySelector('[data-shared-annexure="'+a+'"]'),note=card?.querySelector('[data-autosave-status]');
 if(note){note.className='notice';note.textContent='Saving Annexure '+a+' securely…';}
 try{
  const r=await post({action:submit?'cpcSharedSubmit':'cpcSharedSaveDraft',token,subOffice:sub,annexure:a,rows});
  if(!r.ok)throw new Error(r.message||'Annexure '+a+' could not be saved.');
  if(sharedWorkspace[a]!==w||sharedOffice!==sub)return;if((w.editRevision||0)===revision)delete sharedDirty[a];w.submission={...(w.submission||{}),submissionId:r.submissionId,status:r.status||(submit?'SUBMITTED':'LIVE'),version:r.version,updatedAt:new Date().toISOString(),submittedAt:submit?new Date().toISOString():(w.submission?.submittedAt||'')};sharedWorkspace[a]=w;
  if(note){note.className='notice'+(submit?' success':'');note.textContent=submit?'✓ Submitted for parent-office review · Version '+r.version+'.':'✓ Saved automatically · Version '+r.version+(ctx.workflowEnabled?' · Draft saved; submit all six to Main Office.':' · Parent office and ADG(B) compilation updated.');}
  const version=card?.querySelector('[data-version-label]');if(version)version.textContent='Version '+r.version+' · '+(submit?'Submitted':'Live');
  const heading=card?.querySelector('.workspace-entry-heading p');if(heading)heading.textContent=getOfficialSharedFields(ctx.schemas[a].fields||[],a).length+' official fields · '+rows.length+' record(s) · '+(submit?'SUBMITTED · awaiting review':(w.submission?.status||'LIVE')+' · saved');
  if(!silent)say(submit?'Annexure '+a+' submitted for review.':'Annexure '+a+' saved and shared compilation updated.','success');
 }catch(e){sharedDirty[a]=true;if(note){note.className='notice error';note.textContent='Not saved: '+e.message+'. Your entries remain on screen; use Save now to retry.';}if(!silent)say(e.message,'error');}
 finally{delete sharedSaving[a];if(sharedSaveAgain[a]){const again=sharedSaveAgain[a];delete sharedSaveAgain[a];saveSharedAnnexure(a,!!again.submit,!!again.silent,!!again.allowEmpty);}}
}
function scheduleSharedAutosave(a){
 const w=sharedWorkspace[a];if(!w||w.error||w.office!==sharedOffice)return;w.rows=collectSharedRecords(a);w.editRevision=(w.editRevision||0)+1;sharedDirty[a]=true;
 if(sharedSaveTimers[a])clearTimeout(sharedSaveTimers[a]);
 const note=document.querySelector('[data-shared-annexure="'+a+'"] [data-autosave-status]');
 if(note){note.className='notice';note.textContent='Changes detected · Saving automatically in a moment…';}
 sharedSaveTimers[a]=setTimeout(()=>{delete sharedSaveTimers[a];saveSharedAnnexure(a,false,true);},1300);
}

function renderManager(){
 const hqOffice=(ctx.parentOffice?.id==='CEB'?(ctx.offices||[]).find(o=>['HQ','CE (B) HQ'].includes(o.name)):null);
 const hqPanel=hqOffice?'<section class="panel hq-entry-panel"><div class="toolbar"><div><h3>CE(B) Headquarters · Direct Data Entry</h3><p class="small muted">Enter CE(B) HQ figures here using the same six official annexure forms. The data saves automatically and appears in this office compilation and the ADG(B) consolidated view. No separate entry link is required.</p></div><span class="tag">HQ entry enabled</span></div><div class="workspace-status" id="currentStatus">Loading CE(B) HQ saved data…</div><input id="subOffice" type="hidden" value="'+esc(hqOffice.name)+'"><div id="allAnnexures"><div class="notice">Loading all six HQ annexures…</div></div><div id="wfUnit"></div></section>':'';
 setApp(`<div class="intro"><div><h2>${esc(ctx.parentOffice.name)} · Office Management</h2><p>View live data entered by subordinate offices, enter headquarters data and print the official consolidated return.</p></div>${statusTag('Management Link')}</div>${hqPanel}<section class="panel"><div class="toolbar"><div><h3>Live sub-office data</h3><p class="small muted">All saved records belonging to this parent office appear here automatically.</p></div><div class="right">${btn('Refresh','refresh','secondary')}</div></div><div id="submissionTable"></div></section><section class="panel"><div class="toolbar"><div><h3>Office-wise Compilation</h3><p class="small muted">Official compilation includes formally submitted reporting units when the workflow is active.</p></div><div class="form-toolbar"><div class="field"><label>Annexure</label><select id="officeAnnexure">${annexureOptions()}</select></div>${btn('Print / Save official copy','office-compile','teal')}</div></div><div id="officeResult"></div></section><section class="panel"><div class="toolbar"><div><h3>Combined signed copy to ADG(B)</h3><p class="small muted">After emailing the signed official consolidated return, record the dispatch here.</p></div></div><div class="form-toolbar"><div class="field"><label>Email reference / subject (optional)</label><input id="signedEmailReference" maxlength="250" placeholder="Email subject, sent date or dispatch reference"></div><div class="field"><label>Remarks (optional)</label><input id="signedRemarks" maxlength="1000" placeholder="Any dispatch note"></div><div class="field"><label>Current status</label><div id="signedCopyStatus" class="notice">Not yet recorded</div></div><button class="btn teal" data-action="mark-signed-sent">Mark signed copy emailed</button></div></section><p class="footer-note">Data is compiled automatically. Print or save the official annexures, obtain the parent-office signature and forward the signed copy by email to ADG(B).</p>`);
 renderSubmissionTable();wfAttachManager();if(!ctx.workflowEnabled)loadLivePreview(false);renderManagerSignedStatus();$('#officeAnnexure').onchange=()=>loadLivePreview(false);
 if(hqOffice){wfUnitPanel();loadOwn();}
}
function renderManagerSignedStatus(){
 const r=ctx.signedCopy||null,el=$('#signedCopyStatus');if(!el)return;
 el.textContent=r?'SENT · '+date(r.sentAt)+' · '+(r.emailReference||'No email reference entered'):'Not yet recorded';
}
async function markSignedCopySent(){
 const emailReference=$('#signedEmailReference')?.value||'',remarks=$('#signedRemarks')?.value||'';
 if(!confirm('Confirm that the combined signed official return has actually been emailed to ADG(B)?'))return;
 try{const r=await post({action:'cpcSharedMarkSignedCopySent',token,emailReference,remarks});if(!r.ok)throw new Error(r.message||'Could not record dispatch.');ctx.signedCopy=r.signedCopy;renderManagerSignedStatus();say(r.message,'success');}
 catch(e){say(e.message,'error');}
}
async function loadLivePreview(central){
 const select=$(central?'#centralAnnexure':'#officeAnnexure'),host=$(central?'#centralResult':'#officeResult');if(!select||!host)return;
 const annexure=select.value;host.innerHTML='<div class="notice">Refreshing latest saved data…</div>';
 try{
  const r=central?await post({action:'cpcSharedCentralCompilation',sessionToken:ctx.sessionToken,annexure}):await post({action:'cpcSharedCompilation',token,annexure});
  if(!r.ok)throw new Error(r.message||'Could not load compilation.');
  const fields=r.fields||[],rows=r.records||[],meta=central?'<th>Parent office</th><th>Sub-office</th>':'<th>Sub-office</th>';
  const head=meta+fields.map(f=>'<th>'+esc(f.label)+'</th>').join('');
  const body=rows.map(row=>'<tr>'+(central?'<td>'+esc(row.parentOffice||'')+'</td>':'')+'<td>'+esc(row.subOffice||'')+'</td>'+fields.map(f=>'<td>'+esc(row[f.key]??'')+'</td>').join('')+'</tr>').join('');
  host.innerHTML='<div class="notice success">LIVE · '+rows.length+' record(s) · Last refreshed '+new Date().toLocaleTimeString('en-IN')+'. All saved entries are included automatically.</div>'+(rows.length?'<div class="table-wrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table></div>':'<div class="notice">No saved records are available for Annexure '+esc(annexure)+' yet.</div>');
 }catch(e){host.innerHTML='<div class="notice error">'+esc(e.message)+'</div>';}
}
function renderSubmissionTable(){const rows=ctx.submissions||[];$('#submissionTable').innerHTML=rows.length?`<div class="table-wrap"><table><thead><tr><th>Sub-office</th><th>Annexure</th><th>Records</th><th>Status</th><th>Updated</th><th>Action</th></tr></thead><tbody>${rows.map(r=>`<tr><td><strong>${esc(r.subOffice)}</strong></td><td>Annexure ${esc(r.annexure)}</td><td>${r.rowCount||0}</td><td class="status-cell">${statusTag(r.status)}</td><td>${date(r.updatedAt)}</td><td><button class="btn secondary" data-action="view-submission" data-id="${esc(r.submissionId)}">View</button> </td></tr>`).join('')}</tbody></table></div>`:'<div class="notice">No submissions have been received yet.</div>';}
async function refreshManager(){if(sharedBusy()||sharedUnsaved()){say('Complete or retry pending saves before refreshing.','error');return;}try{const r=await jsonp('cpcSharedBootstrap',{token});if(!r.ok)throw new Error(r.message);if(sharedBusy()||sharedUnsaved()){say('Refresh skipped because new unsaved changes were detected.','error');return;}ctx=r;renderManager();say('Submission list refreshed.','success');}catch(e){say(e.message,'error');}}
async function viewAuditHistory(id){
 try{
  const r=await post({action:'cpcSharedAuditHistory',sessionToken:ctx.sessionToken,submissionId:id});
  if(!r.ok)throw new Error(r.message||'Could not load audit history.');
  const events=r.events||[];
  const box=document.createElement('section');box.className='panel';box.id='auditHistoryPanel';
  const items=events.map(ev=>'<div class="notice"><div class="toolbar"><strong>'+esc(ev.action||'Event')+'</strong><span class="small muted">'+esc(date(ev.timestamp))+'</span></div><div>'+esc(ev.actorName||ev.actorUsername||'System')+'</div><div class="small muted">'+esc(ev.details||'—')+'</div></div>').join('');
  box.innerHTML='<div class="toolbar"><div><h3>Submission audit history</h3><p class="small muted">'+events.length+' event(s) · chronological record of saves, submissions and parent-office decisions</p></div><button class="btn secondary" data-action="close-audit-history">Close</button></div>'+(events.length?items:'<div class="notice">No audit events are available for this submission.</div>');
  document.querySelector('#auditHistoryPanel')?.remove();$('#centralTable').after(box);box.scrollIntoView({behavior:'smooth'});
 }catch(e){say(e.message,'error');}
}
async function viewSubmission(id){try{const r=adminMode?await post({action:'cpcGetSubmission',sessionToken:ctx.sessionToken,submissionId:id}):await post({action:'cpcSharedGetSubmission',token,submissionId:id});if(!r.ok)throw new Error(r.message);const s=r.submission;currentSubmission=s;const fields=getOfficialSharedFields(ctx.schemas[s.annexure].fields||[],s.annexure);const rows=s.rows||[];const head=fields.map(f=>`<th>${esc(f.label)}</th>`).join('');const body=rows.map(row=>`<tr>${fields.map(f=>`<td>${esc(row[f.key]??'')}</td>`).join('')}</tr>`).join('');const box=document.createElement('section');box.className='panel';box.id='detailPanel';box.innerHTML=`<div class="toolbar"><div><h3>${esc(s.subOffice)} · Annexure ${esc(s.annexure)}</h3><p class="small muted">Status ${esc(s.status)} · Version ${s.version} · ${rows.length} record(s)</p></div><button class="btn secondary" data-action="close-detail">Close</button></div><div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;$('#submissionTable').after(box);box.scrollIntoView({behavior:'smooth'});}catch(e){say(e.message,'error');}}
async function centralReview(id,decision){let remark='';if(decision==='RETURN'){remark=prompt('Enter reason for returning this submission:','')||'';if(!remark.trim())return;}try{const r=await post({action:'cpcSharedCentralReview',sessionToken:ctx.sessionToken,submissionId:id,decision,remark});if(!r.ok)throw new Error(r.message);await initAdmin();say(r.message,'success');}catch(e){say(e.message,'error');}}
async function review(id,decision){let remark='';if(decision==='RETURN'){remark=prompt('Enter reason for returning this submission:','')||'';if(!remark.trim())return;}try{const r=await post({action:'cpcSharedReview',token,submissionId:id,decision,remark});if(!r.ok)throw new Error(r.message);await refreshManager();say(r.message,'success');}catch(e){say(e.message,'error');}}
async function compile(central){const ann=central?$('#centralAnnexure').value:$('#officeAnnexure').value;say('Loading latest live compilation…');try{const r=central?await post({action:'cpcSharedCentralCompilation',sessionToken:ctx.sessionToken,annexure:ann}):await post({action:'cpcSharedCompilation',token,annexure:ann});if(!r.ok)throw new Error(r.message);showPrintCompilation(r,central);}catch(e){say(e.message,'error');}}
function showPrintCompilation(r,central){const fields=r.fields||[],rows=r.records||[];const metaHead=central?'<th>Parent Office</th><th>Sub-office</th>':'<th>Sub-office</th>';const head=metaHead+fields.map(f=>`<th>${esc(f.label)}</th>`).join('');const body=rows.map(row=>`<tr>${(central?`<td>${esc(row.parentOffice||'')}</td>`:'')+`<td>${esc(row.subOffice||'')}</td>`+fields.map(f=>`<td>${esc(row[f.key]??'')}</td>`).join('')}</tr>`).join('');const w=window.open('','_blank');if(!w){say('Allow pop-ups to open the print view.','error');return;}w.document.write(`<!doctype html><html><head><title>${esc(r.title)}</title><style>body{font:11px Arial;padding:18px;color:#111}h1{font-size:18px;margin:0 0 4px}p{font-size:10px;margin:3px 0 16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:5px;text-align:left;vertical-align:top;font-size:8px}th{background:#e9eef2} .sign{margin-top:45px;display:flex;justify-content:space-between}.sign div{width:30%;border-top:1px solid #333;padding-top:6px;text-align:center}@media print{button{display:none}}</style></head><body><h1>${esc(r.title||'8th CPC Compilation')}</h1><p>${esc(r.parentOffice|| (central?'All Offices':'Office'))} · Annexure ${esc(r.annexure)} · Printed ${new Date().toLocaleString('en-IN')} · All saved records</p><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table><div class="sign"><div>Prepared by</div><div>Checked by</div><div>Approved by</div></div><p style="margin-top:28px">Note: This compilation is generated from verified sub-office submissions. Obtain signatures on the printed copy before forwarding by email.</p><script>window.onload=()=>window.print();<\/script></body></html>`);w.document.close();say(`Compilation ready: ${rows.length} verified record(s). Print or save as PDF.`,'success');}
window.addEventListener('beforeunload',e=>{if(sharedBusy()||sharedUnsaved()){e.preventDefault();e.returnValue='';}});
document.addEventListener('input',e=>{const card=e.target.closest('[data-shared-annexure]');if(card&&e.target.matches('input,select,textarea')){updateSharedFieldStates(card.dataset.sharedAnnexure);updateSharedQuality(card.dataset.sharedAnnexure);scheduleSharedAutosave(card.dataset.sharedAnnexure);}});
document.addEventListener('change',e=>{const card=e.target.closest('[data-shared-annexure]');if(card&&e.target.matches('input,select,textarea')){if(e.target.matches('select[data-key="location"]')){const other=e.target.closest('[data-record]')?.querySelector('[data-key="locationOther"]');if(other){other.style.display=e.target.value==='Other (Specify City)'?'':'none';if(e.target.value!=='Other (Specify City)')other.value='';}}updateSharedQuality(card.dataset.sharedAnnexure);scheduleSharedAutosave(card.dataset.sharedAnnexure);}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;if(a==='create-entry')createLink('ENTRY',b.dataset.office);else if(a==='create-manage')createLink('MANAGE',b.dataset.office);else if(a==='revoke')revokeLink(b.dataset.link);else if(a==='restore-existing'){const row=links.find(l=>l.linkId===b.dataset.link);b.disabled=true;CPCWorkflowUI.restoreLinkToken(row,token=>jsonp('cpcSharedBootstrap',{token})).then(ok=>{if(ok){renderAdmin();say('Original link restored. No new link generated.','success');}}).catch(e=>say(e.message,'error')).finally(()=>{b.disabled=false;});}else if(a==='copy-existing'){const t=getStoredLinkToken(b.dataset.link);if(!t){say('This link token is not saved in this browser.','error');return;}const u=new URL('8cpc-shared.html',location.href);u.search='';u.searchParams.set('t',t);navigator.clipboard.writeText(u.href).then(()=>say('Active link copied.','success')).catch(()=>{const x=document.createElement('textarea');x.value=u.href;document.body.append(x);x.select();document.execCommand('copy');x.remove();say('Active link copied.','success');});}else if(a==='refresh')adminMode?initAdmin():refreshManager();else if(a==='central-compile')compile(true);else if(a==='office-compile')compile(false);else if(a==='mark-signed-sent')markSignedCopySent();else if(a==='admin-parent-compile')loadAdminParentCompilation();else if(a==='admin-parent-print')printAdminParentCompilation();else if(a==='central-all-view')loadAllAnnexureCompilation(true,false);else if(a==='central-verified-view')loadAllAnnexureCompilation(true,true);else if(a==='central-all-print')printAllAnnexures(true);else if(a==='admin-parent-all-view')loadAllAnnexureCompilation(false,false);else if(a==='admin-parent-verified-view')loadAllAnnexureCompilation(false,true);else if(a==='admin-parent-all-print')printAllAnnexures(false);else if(a==='shared-add-record'){const a=b.dataset.annexure;const rows=collectSharedRecords(a);rows.push({});sharedWorkspace[a].rows=rows;renderAllSharedAnnexures();}else if(a==='shared-remove-record'){const a=b.dataset.annexure;const rows=collectSharedRecords(a);rows.splice(Number(b.dataset.index),1);if(!rows.length)rows.push({});sharedWorkspace[a].rows=rows;renderAllSharedAnnexures();scheduleSharedAutosave(a);}else if(a==='shared-save')saveSharedAnnexure(b.dataset.annexure,false,false);else if(a==='shared-submit'){if(confirm('Submit Annexure '+b.dataset.annexure+' for parent-office review? Any later edit will return it to LIVE status.'))saveSharedAnnexure(b.dataset.annexure,true,false);}else if(a==='shared-reset-annexure'){const id=b.dataset.annexure,card=document.querySelector('[data-shared-annexure="'+id+'"]');if(!card)return;if(!confirm('Reset Annexure '+id+'? All entries in this annexure will be cleared and the blank form will be saved. This cannot be undone.'))return;const rows=collectSharedRecords(id);if(id==='N'){rows.forEach(row=>Object.keys(row).forEach(key=>{if(key!=='payLevel')row[key]='';}));}else{rows.forEach(row=>Object.keys(row).forEach(key=>row[key]=''));}sharedWorkspace[id].rows=rows.length?rows:[{}];sharedWorkspace[id].editRevision=(sharedWorkspace[id].editRevision||0)+1;sharedDirty[id]=true;renderAllSharedAnnexures();const note=document.querySelector('[data-shared-annexure="'+id+'"] [data-autosave-status]');if(note){note.className='notice';note.textContent='Form reset requested · saving cleared draft…';}saveSharedAnnexure(id,false,false,true);}else if(a==='shared-print-annexure')printSharedEntryReturn(b.dataset.annexure);else if(a==='shared-print-all')printSharedEntryReturn();else if(a==='entry-print-consolidated'){if(entryLastCompilation&&$('#entryCompiledResult')?.querySelector('[data-entry-compiled]'))printEntryCombinedCompilation(entryLastCompilation.compilation,entryLastCompilation.generated);else say('Refresh the consolidated figures before printing.','error');}else if(a==='view-submission')viewSubmission(b.dataset.id);else if(a==='view-audit-history')viewAuditHistory(b.dataset.id);else if(a==='close-detail')$('#detailPanel')?.remove();else if(a==='close-audit-history')$('#auditHistoryPanel')?.remove();});
init();
// No background polling: compilation loads on tab entry or explicit Refresh.
})();