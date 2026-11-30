const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('adgb-8cpc-consolidated.js', 'utf8');
const sharedHtml = fs.readFileSync('8cpc-shared.html', 'utf8');
const shared = fs.readFileSync('8cpc-shared.js', 'utf8');
const admin = fs.readFileSync('8cpc.html', 'utf8');

function count(source, pattern) {
  return (source.match(pattern) || []).length;
}

assert.equal(count(html, /id="adgb8cpcConsolidated"/g), 1, 'The consolidated panel must exist exactly once.');
assert(html.indexOf('id="adgb8cpcConsolidated"') < html.indexOf('<section id="adgbControlPanel"'), 'The consolidated panel must remain outside the hidden Admin Control Centre.');
for (const id of ['adgb8cpcLoad', 'adgb8cpcExport', 'adgb8cpcFieldGuide', 'adgb8cpcPrint', 'adgb8cpcResult', 'adgb8cpcQuality', 'adgb8cpcStatus']) {
  assert.equal(count(html, new RegExp('id="' + id + '"', 'g')), 1, 'Expected exactly one ' + id + ' control.');
}
assert.match(html, /adgb-8cpc-consolidated\.js\?v=1\.4\.0/, 'Main page must load the current consolidated script.');
assert.match(app, /const ANNEXURES=\['L','N','O','P','Q','R'\]/, 'All six annexures must load in the prescribed order.');
assert.match(app, /cpcSharedCentralCompilation/, 'Compilation must use the existing authenticated central backend action.');
assert.match(app, /adgbPortalSessionTokenV1512/, 'Compilation must use the portal session key.');
assert.match(app, /function renderRecord[\s\S]*class="groups"[\s\S]*class="compiled-value/, 'Read-only compilation must preserve form-style field groups and values.');
assert.match(app, /No saved records for this annexure\. No values have been inferred or filled\./, 'Empty annexures must not create phantom records.');
assert.match(app, /Mandatory-field completeness/, 'The quality panel must measure mandatory-field completeness.');
assert.match(app, /Potential duplicate rows/, 'The quality panel must flag potential duplicates.');
assert.match(app, /function exportCsv/, 'Detailed CSV export must be present.');
assert.match(app, /function exportFieldGuide/, 'Official field-guide export must be present.');
assert.match(app, /function printReport/, 'Complete PDF print action must be present.');
assert.match(app, /if\(\/\^\[\\u0000-\\u0020\]\*\[=\+\\-@\]\/\.test\(s\)\)/, 'CSV formula protection must be present.');
assert.match(shared, /function updateSharedQuality/, 'The shared entry link must show live completeness feedback.');
assert.match(shared, /action:submit\?'cpcSharedSubmit':'cpcSharedSaveDraft'/, 'Shared entry must support formal submission separately from autosave.');
assert.match(shared, /data-action="shared-save"/, 'Shared annexures provide Save now without requiring verification.');
assert.doesNotMatch(shared, />Submit for review<\/button>/, 'CPC shared forms must not require a separate review action.');
assert.match(shared, /if\(sharedSaveTimers\[a\]\)\{clearTimeout\(sharedSaveTimers\[a\]\);delete sharedSaveTimers\[a\];\}/, 'Any explicit save cancels its pending autosave timer before sending data.');
assert.match(shared, /sharedSaveAgain\[a\]=\{silent:silent,submit:submit,allowEmpty:allowEmpty\}/, 'A submission queued behind an in-flight save must retain its submit intent.');
assert.match(shared, /saveSharedAnnexure\(a,!!again\.submit,!!again\.silent,!!again\.allowEmpty\)/, 'Queued saves must replay with their original action and flags.');
assert.match(shared, /function getOfficialSharedFields\(fields,annexureId\)[\s\S]*annexureId==='P'\?visible\.filter\(f=>\['city5_position','city5_hra'\]/, 'Shared entry, print and compilation must show only Bengaluru HRA-X fields for Karnataka.');
assert.match(shared, /Person in Position in Bengaluru \(11\)/, 'Shared Annexure P must retain official Bengaluru column 11.');
assert.match(shared, /No\. of Person drawing HRA in Bengaluru \(12\)/, 'Shared Annexure P must retain official Bengaluru column 12.');
const portalIndex = fs.readFileSync('index.html', 'utf8');
const fallbackOfficeBlock = portalIndex.match(/const FALLBACK_OFFICES=\[([\s\S]*?)\];/);
assert(fallbackOfficeBlock, 'Portal fallback office registry must exist.');
const fallbackOfficeIds = [...fallbackOfficeBlock[1].matchAll(/id:'([^']+)'/g)].map(x => x[1]);
assert.deepEqual(fallbackOfficeIds, ['CEB','CEHAL','SEPD','SEMYSORE','SEHUBLI'], 'The currently published portal fallback registry must retain its five configured office IDs in order.');
assert.match(admin, /\['L','N','O','P','Q','R'\]/, 'Admin compilation and complete export must retain all six annexures.');
assert.match(admin, /parentOfficeId:selectedOffice==='ALL'\?'':selectedOffice/, 'Admin compilation must send the selected office scope to the authenticated backend.');
assert.match(admin, /if\(state\.boot\?\.user\?\.role!=='ADMIN'\)/, 'All-office Excel export must be restricted to administrators.');
assert.match(shared, /aria-required="true"/, 'Required fields must be exposed to assistive technology.');
assert.match(sharedHtml, /\.shared-quality-status\.quality-review/, 'The shared-link quality state must be styled.');
assert.match(sharedHtml, /\.entry-main-tab\[data-entry-tab="compilation"\]\.active[\s\S]*linear-gradient/, 'The Compilation tab must have a distinct high-visibility active colour.');
assert.match(sharedHtml, /\.entry-main-tab\[data-entry-tab="data"\][\s\S]*linear-gradient/, 'The Data Entry tab must have a distinct high-visibility colour.');
assert.match(html, /adgb8cpc-signatures/, 'The print report must include verification/signature fields.');


const adminScript = [...admin.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).filter(x => x.trim());
assert(adminScript.length > 0, 'Administrator form script must be present.');
for (const source of adminScript) new Function(source);
assert.match(admin, /const chunks=\[fs\.slice\(0,9\),fs\.slice\(9,18\)\]/, 'Annexure N must print official 9 + 9 data-column pages.');
assert(admin.includes('Annexure Q — Karnataka'), 'Authenticated print must use Karnataka-only Annexure Q.');
assert(admin.includes('Karnataka Mysuru (44)') && admin.includes('Karnataka (Sum of Column (44) to (49)) (50)'), 'Official Karnataka column numbers must be retained.');
assert.match(admin, /No\. of Employees ≥30 Years\\' Qualifying Service \(11\)/, 'Annexure R must include the inclusive 30-years-or-more threshold.');
assert(shared.includes('<th>HRA-X cities</th>'), 'Annexure P must retain the official first-column heading.');
assert(admin.includes("['payLevel','city5_position','city5_hra']"), 'Annexure P must retain the pay-level key and only Bengaluru count fields.');
assert.match(admin, /Person in Position in Bengaluru \(11\)/, 'Annexure P must preserve official Bengaluru column 11.');
assert.match(admin, /No\. of Person drawing HRA in Bengaluru \(12\)/, 'Annexure P must preserve official Bengaluru column 12.');
assert.match(admin, /Karnataka-only view: Bengaluru is the Karnataka HRA-X city/, 'Annexure P must explain why non-Karnataka HRA-X cities are excluded.');
assert.doesNotMatch(admin, /<th>No\. of '\+escv\(f\.label\)/, 'Annexure O must not duplicate the No. of prefix.');
assert.match(shared, /const chunks=\[cols\.slice\(0,9\),cols\.slice\(9,18\)\]/, 'Shared Annexure N must follow the official 9 + 9 data-column pages.');
assert.match(shared, /allLocations\.indexOf\(loc\)\+1/, 'Shared Annexure Q must preserve original PDF location column numbers.');
assert.match(shared, /adgbCityPatterns\[name\.toLowerCase\(\)\]\?\.test\(v\)/, 'Annexure Q city matching must safely handle an unrecognised city-pattern key.');
assert.match(shared, /mangalore:\/mangalore\|mangaluru\/i/, 'Annexure Q must recognise Mangalore and Mangaluru.');
assert.match(shared, /kalaburgi:\/kalaburgi\|kalaburagi\|gulbarga\/i/, 'Annexure Q must recognise Kalaburgi variants.');
assert.match(shared, /Annexure Q \(cont\.\)/, 'Shared Annexure Q must retain the continuation sheet.');
assert.match(shared, /No\. of Employees ≥30 Years\\' Qualifying Service \(11\)/, 'Shared Annexure R must use the official inclusive 30-years-or-more threshold.');


assert.match(admin, /function xlsxZipStore\(files\)/, 'The Excel export must package a genuine Open XML ZIP workbook.');
assert.match(admin, /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/, 'The workbook must use the official XLSX MIME type.');
assert.match(admin, /ADGB_8CPC_All_Six_Annexures_Official\.xlsx/, 'The consolidated workbook must be downloaded with an .xlsx extension.');
assert.doesNotMatch(admin, /ADGB_8CPC_All_Six_Annexures_Consolidated\.xls['"]/, 'The old XML Spreadsheet .xls export must not remain.');
assert.match(admin, /function printCompilation\(\)\{\s*if\(!state\.compile\|\|!state\.boot\?\.user\)return;/, 'Print requires authenticated state but permits empty records.');
assert.doesNotMatch(admin, /function printCompilation\(\)\{if\(!state\.compile\|\|!state\.compile\.records\?\.length\)/, 'Printing must not be blocked when an annexure has no saved rows.');
assert.match(admin, /Designation: <span class="designation-blank"><\/span>/, 'The printed designation field must remain blank for manual completion.');
assert.match(shared, /Designation: <span class="designation-blank"><\/span>/, 'Shared office print copies must leave designation blank.');
assert(admin.includes("pages.push(makePage(table(th,tr,'matrix'),'Annexure Q — Karnataka'))"), 'Blank Karnataka Q must still render all pay-level rows.');

// Execute the XLSX package builder with six synthetic annexures and inspect the ZIP entries.
const vm = require('node:vm');
const builderStart = admin.indexOf('function xmlEscape(');
const builderEnd = admin.indexOf('async function exportAllAnnexuresExcel()', builderStart);
assert(builderStart >= 0 && builderEnd > builderStart, 'XLSX builder source must be available for a runtime package test.');
const builderContext = {
  TextEncoder, DataView, Uint8Array,
  buildCompilationTotals: () => [{ payLevel: 'Level 1', amount: 12 }]
};
const officialLabelsStart=admin.indexOf('const OFFICIAL_FIELD_LABELS');
const officialLabelsEnd=admin.indexOf('};',officialLabelsStart)+2;
vm.runInNewContext(admin.slice(officialLabelsStart,officialLabelsEnd)+'\n'+admin.slice(builderStart, builderEnd), builderContext);
const sampleResults = ['L','N','O','P','Q','R'].map(annexure => ({
  annexure,
  fields: [{ key: 'amount', label: 'Amount', type: 'number' },{key:'label',label:'Description',type:'text'}],
  records: [{ parentOffice: 'ADG(B)', subOffice: 'Bengaluru', amount: 12,label:'Pay Level 12 & <office> – Karnataka'}, {parentOffice:'CE(B)',subOffice:'Unit 2',amount:0,label:'=1+1'}, {parentOffice:'CE(B)',subOffice:'Unit 3',amount:'',label:'blank'}]
}));
const xlsxBytes = builderContext.buildAllAnnexuresExcelWorkbook(sampleResults,false);
assert.equal(xlsxBytes[0], 0x50, 'XLSX archive must start with ZIP signature P.');
assert.equal(xlsxBytes[1], 0x4b, 'XLSX archive must start with ZIP signature K.');
let zipOffset = 0;
const zipEntries = new Map();
while (zipOffset + 30 < xlsxBytes.length) {
  const view = new DataView(xlsxBytes.buffer, xlsxBytes.byteOffset + zipOffset);
  if (view.getUint32(0, true) !== 0x04034b50) break;
  const nameLength = view.getUint16(26, true), extraLength = view.getUint16(28, true);
  const size = view.getUint32(18, true);
  const name = new TextDecoder().decode(xlsxBytes.slice(zipOffset + 30, zipOffset + 30 + nameLength));
  const dataStart = zipOffset + 30 + nameLength + extraLength;
  zipEntries.set(name, new TextDecoder().decode(xlsxBytes.slice(dataStart, dataStart + size)));
  zipOffset = dataStart + size;
}
assert(zipEntries.has('[Content_Types].xml'), 'XLSX must contain its content-type manifest.');
assert(zipEntries.has('xl/workbook.xml'), 'XLSX must contain a workbook definition.');
assert(zipEntries.has('xl/styles.xml'), 'XLSX must contain workbook styles.');
for (let i = 1; i <= 6; i++) assert(zipEntries.has('xl/worksheets/sheet' + i + '.xml'), 'XLSX must contain worksheet ' + i + '.');
assert.match(zipEntries.get('xl/workbook.xml'), /Annexure L[\s\S]*Annexure R/, 'XLSX workbook must contain all six annexure tabs in order.');
assert.match(zipEntries.get('xl/worksheets/sheet1.xml'), /Parent Office/, 'XLSX worksheets must preserve office grouping columns.');
assert.equal(builderContext.xmlEscape('ADG(B) 2026 & <Office>'), 'ADG(B) 2026 &amp; &lt;Office&gt;', 'Production XML escaping must preserve valid letters and digits.');
assert.equal(builderContext.xmlEscape('A\u0000B\u000BC\uFFFE'), 'ABC', 'Invalid XML characters must be removed.');
assert.match(zipEntries.get('xl/workbook.xml'), /<bookViews><workbookView activeTab="0"\/><\/bookViews><sheets>/, 'Frozen worksheet panes require a workbook view.');
for(let i=1;i<=6;i++){
 const xml=zipEntries.get('xl/worksheets/sheet'+i+'.xml');
 assert(xml.indexOf('</sheetData>')<xml.indexOf('<autoFilter')&&xml.indexOf('<autoFilter')<xml.indexOf('<mergeCells'), 'Worksheet child element sequence must follow Open XML schema.');
 assert.match(xml, /Pay Level 12 &amp; &lt;office&gt; – Karnataka/, 'Valid Unicode and labels must be preserved.');
 assert.match(xml, /<c r="D6" t="n"><v>12<\/v><\/c>/);
 assert.match(xml, /<c r="D7" t="n"><v>0<\/v><\/c>/);
 assert.match(xml, /<c r="D8"\/>/);
 assert.match(xml, /<c r="E7" t="inlineStr"><is><t xml:space="preserve">=1\+1<\/t>/,'Formula-like text must remain literal text.');
}
if(process.env.CPC_XLSX_TEST_FILE)fs.writeFileSync(process.env.CPC_XLSX_TEST_FILE,xlsxBytes);


console.log('8th CPC portal validation passed: placement, six-annexure integration, session handling, form-style compilation, quality checks, exports, print layout and shared-entry validation.');

assert.match(shared, /Official: verified only/, 'Administrator must have a separate official verified-only compilation action.');
assert.match(shared, /Monitoring: all statuses/, 'Administrator must retain an all-status monitoring compilation action.');
assert.match(shared, /verifiedOnly\}/, 'Compilation requests must pass the explicit verified-only filter to the backend.');
assert.match(shared, /submissionStatus\|\|'LIVE'/, 'Monitoring compilation must expose each submission status.');
assert.match(shared, /OFFICIAL VERIFIED COMPILATION/, 'Verified-only reports must be explicitly labelled as official verified compilation.');
assert.match(shared, /No \'\+\(verifiedOnly\?\'verified\':\'saved\'\)\+\' records/, 'Empty annexures must retain printable headings in verified-only mode.');

assert.match(shared, /statusTag\(r\.status\|\|'LIVE'\)/, 'Central submissions dashboard must display the actual backend workflow status, not a hard-coded LIVE label.');
assert.match(shared, /<th>Submitted At<\/th>/, 'Central submissions dashboard must show the formal submission timestamp.');

assert.match(shared, /Previous parent-office review/, 'Sub-office entry must retain and display the previous parent-office review remark after return/edit/resubmission.');
assert.match(shared, /Status: '\+esc\(status\)/, 'Sub-office annexure heading must show the actual workflow status.');

assert(shared.includes("name:'Karnataka Mysuru (44)',short:'Mysuru',no:44"), 'Annexure Q must preserve the full official PDF heading for column 44.');
assert(shared.includes("name:'Karnataka (Sum of Column (44) to (49)) (50)',short:'Karnataka Total',no:50"), 'Annexure Q must preserve the full official PDF heading for column 50.');
assert.match(shared, /renderSharedQGrid\(rows\)/,'Annexure Q entry must use the Karnataka matrix, not generic location records.');
assert.match(shared, /data-q-level.*data-q-location/,'Annexure Q matrix cells must save Pay Level and location together.');

assert.match(shared, /raw=String\(r\.employeesDrawingHra\?\?''\)\.trim\(\)/, 'Blank legacy Annexure Q counts must remain blank, not be coerced to zero.');
assert.match(shared, /a==='N'\|\|a==='Q'\|\|a==='P'\?'':/, 'Annexures N, P and Q matrix forms must not show the generic Add Record action.');

assert.match(shared, /<th>Latest review remark<\/th>/, 'Monitoring compilation must display the latest parent-office review remark.');
assert.match(shared, /<th>Version<\/th>/, 'Monitoring compilation must display the submission version.');
assert.match(shared, /<th>Submitted at<\/th>/, 'Monitoring compilation must display the formal submission timestamp.');
assert.match(shared, /<th>Latest Review Remark<\/th>/, 'Printed monitoring compilation must include the latest review remark.');

assert.match(shared, /@page\{size:A4 landscape;margin:10mm\}/, 'The six-annexure compilation print view must use compact A4 landscape pages.');

assert.match(shared, /data-action=\"view-audit-history\"/, 'Central administrator submissions must provide an audit-history action.');
assert.match(shared, /action:'cpcSharedAuditHistory'/, 'Audit-history viewer must call the dedicated backend action.');
assert.match(shared, /chronological record of saves, submissions and parent-office decisions/, 'Audit-history panel must explain the event timeline.');

assert(shared.includes("name:'Karnataka Mysuru (44)',short:'Mysuru',no:44"), 'Annexure Q must show the exact PDF heading for column 44.');
assert(shared.includes("name:'Karnataka Mangaluru (45)',short:'Mangaluru',no:45"), 'Annexure Q must show the exact PDF heading for column 45.');
assert(shared.includes("name:'Karnataka Kalaburagi (46)',short:'Kalaburagi',no:46"), 'Annexure Q must show the exact PDF heading for column 46.');
assert(shared.includes("name:'Karnataka Hubli-Dharwad (47)',short:'Hubli-Dharwad',no:47"), 'Annexure Q must show the exact PDF heading for column 47.');
assert(shared.includes("name:'Karnataka Belagavi (48)',short:'Belagavi',no:48"), 'Annexure Q must show the exact PDF heading for column 48.');
assert(shared.includes("name:'Karnataka Other than these cities (49)',short:'Other than these cities',no:49"), 'Annexure Q must show the exact PDF heading for column 49.');
assert(shared.includes("name:'Karnataka (Sum of Column (44) to (49)) (50)',short:'Karnataka Total',no:50"), 'Annexure Q must show the exact PDF heading for column 50.');

assert.match(shared, /function renderSharedPGrid/, 'Annexure P must render a Karnataka-specific Pay Level matrix.');
assert.match(shared, /if\(a==='P'\)\{return \[\.\.\.card\.querySelectorAll\('\[data-p-level\]\[data-p-field\]'\)\]/, 'Annexure P matrix values must serialize to the existing backend field keys.');

assert(shared.includes("label:'Person in Position in Bengaluru (11)'"), 'Annexure P must retain the exact official PDF wording for Bengaluru column 11.');
assert(shared.includes("label:'No. of Person drawing HRA in Bengaluru (12)'"), 'Annexure P must retain the exact official PDF wording for Bengaluru column 12.');
assert(shared.includes('<th>HRA-X cities</th>'), 'Annexure P must retain the official first-column heading.');
assert.match(shared, /data-p-level=.*data-p-field=/, 'Annexure P must expose editable Pay Level matrix cells.');
assert(shared.includes(`<th rowspan="2">Pay Level</th><th colspan="7">Karnataka</th></tr><tr>'+Q_KARNATAKA_COLUMNS.map(c=>'<th>'+esc(c.name)+'</th>').join('')`), 'Annexure Q must show the PDF grouped Karnataka heading and all seven individual Karnataka column headings.');
assert(shared.includes("name:'Karnataka (Sum of Column (44) to (49)) (50)'"), 'Annexure Q column 50 heading must match the PDF wording exactly.');
assert(shared.includes("function renderSharedQPrintTable(rows)"), 'Annexure Q print output must preserve the Karnataka grouped heading and columns 44–50.');
assert(shared.includes("a==='P'?renderSharedPPrintTable(collectSharedRecords('P')):a==='Q'?renderSharedQPrintTable(collectSharedRecords('Q')):renderOfficialAnnexureTable(a,rows,fields)"), 'Annexure P and Q print must use their Karnataka PDF-aligned tables.');

assert.match(shared, /function renderSharedPPrintTable\(rows\)/, 'Annexure P print must use the Karnataka Bengaluru-only PDF columns.');
assert.match(shared, /a==='P'\?renderSharedPPrintTable\(collectSharedRecords\('P'\)\)/, 'Annexure P print must not fall back to the national HRA-X city schema.');
assert.match(shared, /\(Sum of Column \(44\) to \(49\)\) \(50\)/, 'Annexure Q must print the official serial 50 total heading verbatim.');
assert(shared.includes("name:'Karnataka (Sum of Column (44) to (49)) (50)'"), 'Annexure Q must retain the full serial 50 heading rather than a grouped replacement.');

assert.match(shared, /class="q-matrix-input q-total-input" type="text" readonly/, 'Annexure Q column 50 must use the same visible input style as the other columns while remaining calculated and read-only.');
assert.match(shared, /el\.value=v===undefined\?'':String\(v\)/, 'Annexure Q column 50 must update as a visible field when source counts change.');
assert.match(shared, /function validateSharedMatrixForSubmit\(a\)/, 'Annexures P and Q must validate numeric matrix cells before formal submission.');
assert.match(shared, /if\(submit&&!validateSharedMatrixForSubmit\(a\)\)return;/, 'Invalid Annexure P/Q numeric values must block formal submission before the backend request.');
assert.match(shared, /Enter a whole number zero or greater\./, 'Matrix validation must clearly explain the permitted numeric format.');

assert.match(shared, /if\(a==='Q'&&isAdgbBengaluruWorkspace\(\)\)return renderSharedQPrintTable\(rows\);/, 'Shared O/o ADG(B) consolidated and print Q output must use the fixed Karnataka PDF columns 44–50, not the legacy national city list.');

assert.equal((shared.match(/const col=Q_KARNATAKA_COLUMNS\.find\(c=>c\.aliases\.some\(a=>a\.toLowerCase\(\)===city\.toLowerCase\(\)\)\);/g)||[]).length, 2, 'Legacy non-Karnataka locations must not be silently rolled into column 49 in either the grid or print output.');

assert.match(shared, /central&&r\.annexure==='Q'\?renderSharedQPrintTable\(rows\)/, 'Central six-annexure compilation must use the Karnataka columns 44–50 matrix for Annexure Q.');
assert.match(shared, /central&&r\.annexure==='P'\?renderSharedPPrintTable\(rows\)/, 'Central six-annexure compilation must use the Karnataka HRA city matrix for Annexure P.');
assert.match(shared, /const reportBody=specialMatrix\?/, 'Central six-annexure print must render the special Karnataka matrices instead of the legacy national city list.');

assert.match(shared, /let total=0,hasValue=false;const cells=Q_KARNATAKA_COLUMNS\.map/, 'Annexure Q print must leave column 50 blank when no city counts are entered, rather than displaying misleading zero totals.');
assert.match(shared, /hasValue\?total:''/, 'Annexure Q print total must appear only when at least one source city cell has a value.');
assert.match(shared, /official-annexure-table\.annexure-Q th:not\(:first-child\).*width:12%/, 'Annexure Q print must allocate fixed widths to all six Karnataka city columns and total column.');
assert.match(shared, /official-annexure-table\.annexure-P th:not\(:first-child\).*width:31%/, 'Annexure P print must allocate readable widths to the two Bengaluru HRA columns.');

const printStart=admin.indexOf('function printOfficialCpc(');
const printEnd=admin.indexOf('async function viewAllSixAnnexures(',printStart);
const renderPrint=new Function('esc','OFFICIAL_COLUMN_NUMBERS','OFFICIAL_FIELD_LABELS',admin.slice(printStart,printEnd)+';return printOfficialCpc;')(v=>String(v??''),{},{});
const qRows=[{payLevel:'Level 5',location:'Mysore',employeesDrawingHra:2},{payLevel:'Level 5',location:'Belagavi',employeesDrawingHra:0},{payLevel:'Level 5',location:'Other than these cities',employeesDrawingHra:3}];
const qReport=renderPrint({annexure:'Q',fields:[],records:qRows},'ADG(B) consolidated',true).pages;
assert(qReport.includes('<td>2</td><td></td><td></td><td></td><td>0</td><td>3</td><td>5</td>'),'Q total must preserve blank and explicit zero, and sum only official cells.');
assert(!qReport.includes('Gomti'),'Obsolete city headers must not reappear.');
const emptyQ=renderPrint({annexure:'Q',fields:[{key:'location'}],records:[]},'ADG(B) consolidated',true).pages;
assert(emptyQ.includes('Level 18')&&emptyQ.includes('(50)'),'Blank Q report must retain full matrix.');
assert(!emptyQ.includes('<td>0</td>'),'Blank Q report must not invent zero values.');

// Progress tracker: authorisation, missing units, explicit empty returns and duplicate headers.
const progressStart=admin.indexOf('function buildOfficeProgress(');
const progressEnd=admin.indexOf('function progressSnapshot(',progressStart);
const progressModel=new Function(admin.slice(progressStart,progressEnd)+';return buildOfficeProgress;')();
const progressBoot={user:{role:'ADMIN'},offices:[{id:'A',name:'Office A',subOffices:['Unit 1','Unit 2']},{id:'B',name:'Office B',subOffices:['Unit 1']}],access:[],submissions:[{parentOfficeId:'A',subOffice:'Unit 1',annexure:'L',rowCount:1},{parentOfficeId:'A',subOffice:'Unit 1',annexure:'N',rowCount:0},{parentOfficeId:'A',subOffice:'Unit 1',annexure:'Q',rowCount:2},{parentOfficeId:'A',subOffice:'Unit 1',annexure:'Q',rowCount:3},{parentOfficeId:'B',subOffice:'Unit 1',annexure:'O',rowCount:4},{parentOfficeId:'A',subOffice:'Historical unit',annexure:'R',rowCount:2}]};
const progressAll=progressModel(progressBoot);
assert.equal(progressAll.expected,18);
assert.equal(progressAll.saved,2);
assert.equal(progressAll.unmatched,1);
assert.deepEqual(progressAll.rows[0].cells.map(c=>c.status),['SAVED','EMPTY','PENDING','PENDING','CONFLICT','PENDING']);
const progressRestricted=progressModel({...progressBoot,user:{role:'OFFICE'},access:[{parentOfficeId:'A',subOffice:'Unit 2',accessRole:'ENTRY'}]});
assert.equal(progressRestricted.expected,6);
assert.equal(progressRestricted.saved,0);
const progressReviewer=progressModel({...progressBoot,user:{role:'OFFICE'},access:[{parentOfficeId:'B',accessRole:'REVIEWER'}]});
assert.equal(progressReviewer.expected,6);
assert.equal(progressReviewer.saved,1);
assert.equal(progressReviewer.unmatched,0);

assert.match(admin, /if\(tab==='projects'\)loadProjectWorkspace\(\)/,'Project Centre must load when opened.');
assert.match(admin, /projectFeatures=r\.features\|\|\{\}/,'Project features must be capability gated for old backends.');
assert.match(admin, /projectFormProvisionStorage/,'Dedicated project provisioning action must be available.');
assert.match(admin, /p\.status==='ARCHIVED'\?'ACTIVE':'ARCHIVED'/,'Project lifecycle must support reactivation.');
assert.match(admin, /if\(projectSaving\|\|projectLoading\)return/,'Duplicate project saves must be blocked while a save is in flight.');
assert.match(admin, /request!==projectRecordRequest\|\|\$\('pfProjectSelect'\)\.value!==p/,'Project records must not cross project selections.');
assert.match(admin, /projectId:\$\('pfProjectSelect'\)\.value,recordId:id/,'Project-specific review must use the dedicated storage identity.');
assert.match(admin, /if\(allSaved&&!projectFeatures\.allSavedExport\)return/,'Expanded export must not run against unsupported backend.');

const lStart=shared.indexOf('function consolidateEntryL('),lEnd=shared.indexOf('function entryConsolidatedTable(',lStart);
const lConsolidate=new Function(shared.slice(lStart,lEnd)+';return consolidateEntryL;')();
const lFields=['cadreName','postName','payLevel','rrYear','sanctionedStrength','inPosition','vacantOver5Years'].map(key=>({key}));
const lRows=[{cadreName:'Engineering',postName:'AE',payLevel:'Level 7',rrYear:'2020',sanctionedStrength:3,inPosition:0},{cadreName:'Engineering',postName:'AE',payLevel:'Level 7',rrYear:'2020',sanctionedStrength:4,inPosition:2},{cadreName:'Engineering',postName:'AE',payLevel:'Level 7',rrYear:'2021',sanctionedStrength:5}];
const lMerged=lConsolidate(lRows,lFields);assert.equal(lMerged.length,2);assert.equal(lMerged[0].sanctionedStrength,7);assert.equal(lMerged[0].inPosition,2);assert.equal(lMerged[0].vacantOver5Years,undefined);assert.equal(lMerged[1].sanctionedStrength,5);
assert(shared.includes("print.dataset.action=data?'shared-print-all':'entry-print-consolidated'"),'Toolbar must print the visible workspace.');
assert(shared.includes('const records=entryConsolidatedTable(a.id,rows,fields)'),'Main office print and view must share the same consolidation.');

const officialSamples=[
 {annexure:'L',fields:[],records:[{cadreName:'Engineering',postName:'AE',payLevel:'Level 7',sanctionedStrength:3,inPosition:0},{cadreName:'Engineering',postName:'AE',payLevel:'Level 7',sanctionedStrength:4,inPosition:2}]},
 {annexure:'N',fields:[],records:[{payLevel:'Level 1',r1h1_2324:2,r1h1_2425:0},{payLevel:'Level 1',r1h1_2324:3}]},
 {annexure:'O',fields:[],records:[]},
 {annexure:'P',fields:[],records:[{payLevel:'Level 1',city5_position:4,city5_hra:2,city0_hra:100}]},
 {annexure:'Q',fields:[],records:[{payLevel:'Level 1',location:'Mysuru',employeesDrawingHra:4},{payLevel:'Level 1',location:'Mysore',employeesDrawingHra:3},{payLevel:'Level 1',location:'Belagavi',employeesDrawingHra:0},{payLevel:'Level 1',location:'Other than these cities',employeesDrawingHra:2}]},
 {annexure:'R',fields:[],records:[{payLevel:'Level 1','20to30Macp1':3,'20to30Macp2':1}]}
];
const officialModel=officialSamples.map(x=>builderContext.officialExcelLayout(x));
assert.deepEqual(Array.from(officialModel,x=>x.columns.length),[32,19,12,3,8,13]);
assert.equal(officialModel[0].rows[0].sanctionedStrength,7);
assert.equal(officialModel[0].rows[0].inPosition,2);
assert.equal(officialModel[1].rows[0].r1h1_2324,5);
assert.equal(officialModel[2].rows.length,25);
assert.equal(officialModel[4].rows[0].q0,7);
assert.equal(officialModel[4].rows[0].q4,0);
assert.equal(officialModel[4].rows[0].qTotal,9);
assert.equal(officialModel[4].rows[1].qTotal,undefined);
assert(officialModel[5].columns[9].label.includes('2nd MACP (9)'));
assert(officialModel[5].columns[10].label.includes('3rd MACP (10)'));
assert.throws(()=>builderContext.officialExcelLayout({annexure:'Q',records:[{payLevel:'Level 1',location:'Unknown',employeesDrawingHra:4}]}),/unmapped/);
if(process.env.CPC_XLSX_TEST_FILE)fs.writeFileSync(process.env.CPC_XLSX_TEST_FILE.replace(/\.xlsx$/,'-official.xlsx'),builderContext.buildAllAnnexuresExcelWorkbook(officialSamples));

assert.match(shared,/generation!==sharedLoadGeneration\|\|\$\('#subOffice'\)\?\.value!==sub/,'Stale office loads must be ignored.');
assert.match(shared,/w\.office!==sub\|\|sub!==sharedOffice\|\|w\.error/,'Saves must use the loaded office identity and block unreadable forms.');
assert.match(shared,/if\(sharedBusy\(\)\)\{selector\.value=sharedOffice/,'Switching offices while a save is in flight must be blocked.');
assert.match(shared,/window\.addEventListener\('beforeunload'/,'Pending edits must warn before leaving.');

async function testSharedOfficeRace(){
 const start=shared.indexOf('async function loadOwn()'),end=shared.indexOf('function collectSharedRecords(',start);
 const factory=new Function('assert',`
  const selector={value:'Unit A'},status={},host={};
  const nodes={'#subOffice':selector,'#currentStatus':status,'#allAnnexures':host};
  let sharedLoadGeneration=0,sharedOffice='',sharedWorkspace={},sharedDirty={},rendered=[];
  const $=x=>nodes[x],ctx={schemas:{L:{}}},token='synthetic';
  const requests=[];const post=payload=>new Promise(resolve=>requests.push({payload,resolve}));
  const sharedBusy=()=>false,sharedUnsaved=()=>false,confirm=()=>true,say=()=>{};
  const renderAllSharedAnnexures=()=>rendered.push(sharedWorkspace.L.office);
 `+shared.slice(start,end)+`
 return async function(){
  const a=loadOwn();selector.value='Unit B';const b=loadOwn();
  requests[1].resolve({ok:true,submission:{rows:[{cadreName:'B'}]}});await b;
  requests[0].resolve({ok:true,submission:{rows:[{cadreName:'A'}]}});await a;
  assert.deepEqual(rendered,['Unit B']);assert.equal(sharedWorkspace.L.rows[0].cadreName,'B');
 };
 `);
 await factory(assert)();
}
testSharedOfficeRace().then(()=>console.log('Shared office race simulation passed.')).catch(e=>{console.error(e);process.exitCode=1;});

assert.match(shared,/wfCall\('submitUnit'/,'Shared links must submit six annexures in one action.');
assert.match(admin,/adminWFCall\('submitUnit'/,'Authenticated entry must submit six annexures in one action.');
assert.match(sharedHtml,/cpc-workflow-ui\.js/,'Shared page must load the submission interface.');
assert.match(admin,/cpc-workflow-ui\.js/,'Administrator page must load the submission interface.');
assert.match(shared,/mode:wfMode==='LIVE_DRAFTS'\?'LIVE_DRAFTS':'OFFICIAL'/,'Shared compilation requests must distinguish drafts and submitted returns.');

assert.match(shared,/if\(ctx\.workflowEnabled!==true\)\{CPCWorkflowUI\.waiting/,'Missing or inactive backend must show a disabled submission control, not silently hide it.');
assert.match(admin,/if\(state\.boot\?\.workflowEnabled!==true\)\{CPCWorkflowUI\.waiting/,'Administrator entry must explain inactive or missing backend workflow capability.');
assert.match(shared,/if\(ctx\.workflowEnabled===true\)\{wfShowProgress\(\);\}/,'Management links must open the office progress register when active.');

assert.match(admin,/<div id="entryAnnexures"><\/div><div id="adminWFUnit"><\/div>/,'Authenticated formal submission follows all annexures.');
assert.equal((shared.match(/<div id="allAnnexures"><div class="notice">[^<]*<\/div><\/div><div id="wfUnit"><\/div>/g)||[]).length,2,'Both shared entry and headquarters entry place formal submission after all annexures.');

assert.match(shared,/<div id="entryCompiledResult"><\/div><div id="wfParentFinal"><\/div>/,'Management formal submission follows the complete consolidated report.');
assert.match(shared,/submitAfterCompilation:true/,'Progress directs management users to compilation instead of immediately submitting.');
assert.match(admin,/submitAfterCompilation:true/,'Signed-in progress directs reviewers to the full official compilation.');
assert.match(admin,/parts\.join\(''\)\+\(canSubmit\?/,'Signed-in main-office submission appears after all six annexures.');

const workflowWindow={};
new Function('window',fs.readFileSync('cpc-workflow-ui.js','utf8'))(workflowWindow);
const workflowUI=workflowWindow.CPCWorkflowUI;
const readyOffice={id:'CEB',status:'PENDING',total:2,submitted:2,locked:false,orphans:[],units:[{name:'HQ',status:'SUBMITTED',eventId:'event-1'},{name:'D1',status:'SUBMITTED',eventId:'event-2'}]};
assert(workflowUI.parentReady(readyOffice),'Every unit with a valid submission event enables formal submission after review.');
assert(!workflowUI.parentReady({...readyOffice,submitted:1}),'Pending reporting units block submission.');
assert(!workflowUI.parentReady({...readyOffice,locked:true}),'Already submitted office cannot be submitted again.');
assert(!workflowUI.parentReady({...readyOffice,orphans:[{unit:'old'}]}),'Directory conflicts block submission.');
assert.notEqual(workflowUI.parentSnapshot(readyOffice),workflowUI.parentSnapshot({...readyOffice,units:[readyOffice.units[0],{...readyOffice.units[1],eventId:'new-event'}]}),'Changed submission events require a fresh consolidated review.');

assert.match(admin,/id="existingLinksTable"/,'Access Control must display the existing backend link register directly.');
assert.match(admin,/if\(tab==='access'\)\{renderAccessList\(\);loadExistingLinks\(\);\}/,'Entering Access Control reloads issued links.');
assert.match(admin,/post\('cpcAdminSharedLinksList'/,'Existing link list uses the read-only administrator register.');
assert.match(shared,/data-action="restore-existing"/,'Dedicated link control supports restoring an original token without rotating it.');
assert.equal(workflowUI.extractLinkToken('https://saradasutar.github.io/ADG-B-Report-Portal/8cpc-shared.html?t='+'a'.repeat(64)),'a'.repeat(64));
assert.equal(workflowUI.extractLinkToken('https://example.com/8cpc-shared.html?t='+'a'.repeat(64)),'');
const expiry=new Date(Date.now()+86400000).toISOString(),linkRow={status:'ACTIVE',type:'ENTRY',parentOfficeId:'CEB',expiresAt:expiry};
assert(workflowUI.linkMatches(linkRow,{ok:true,kind:'ENTRY',parentOffice:{id:'CEB'},linkExpiresAt:new Date(expiry).getTime()}),'Restoration checks parent, kind and exact active expiry.');
assert(!workflowUI.linkMatches(linkRow,{ok:true,kind:'MANAGE',parentOffice:{id:'CEB'},linkExpiresAt:new Date(expiry).getTime()}),'Management token cannot restore an entry link.');
assert(!workflowUI.linkMatches({...linkRow,status:'REVOKED'},{ok:true,kind:'ENTRY',parentOffice:{id:'CEB'},linkExpiresAt:new Date(expiry).getTime()}),'Revoked links are never restored.');
