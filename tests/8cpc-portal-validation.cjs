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
assert.match(sharedHtml, /\.entry-main-tab:last-child\.active[\\s\\S]*linear-gradient/, 'The Compilation tab must have a distinct high-visibility active colour.');
assert.match(sharedHtml, /\.entry-main-tab:first-child[\\s\\S]*linear-gradient/, 'The Data Entry tab must have a distinct high-visibility colour.');
assert.match(html, /adgb8cpc-signatures/, 'The print report must include verification/signature fields.');


const adminScript = [...admin.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(x => x[1]).filter(x => x.trim());
assert(adminScript.length > 0, 'Administrator form script must be present.');
for (const source of adminScript) new Function(source);
assert.match(admin, /const chunks=\[fs\.slice\(0,9\),fs\.slice\(9,18\)\]/, 'Annexure N must print official 9 + 9 data-column pages.');
assert.match(admin, /Annexure Q \(cont\.\)/, 'Annexure Q final continuation sheet must be labelled as a continuation, not 13/12.');
assert.match(admin, /allLocs\.indexOf\(l\)\+1/, 'Annexure Q must preserve original PDF location column numbers.');
assert.match(admin, /No\. of Employee ≥30 Years\\' Qualifying Service \(11\)/, 'Annexure R must include the inclusive 30-years-or-more threshold.');
assert.match(admin, /HRA-X cities/, 'Annexure P must retain the official first-column heading.');
assert.doesNotMatch(admin, /<th>No\. of '\+escv\(f\.label\)/, 'Annexure O must not duplicate the No. of prefix.');
assert.match(shared, /const chunks=\[cols\.slice\(0,9\),cols\.slice\(9,18\)\]/, 'Shared Annexure N must follow the official 9 + 9 data-column pages.');
assert.match(shared, /allLocations\.indexOf\(loc\)\+1/, 'Shared Annexure Q must preserve original PDF location column numbers.');
assert.match(shared, /adgbCityPatterns\[name\.toLowerCase\(\)\]\?\.test\(v\)/, 'Annexure Q city matching must safely handle an unrecognised city-pattern key.');
assert.match(shared, /mangalore:\/mangalore\|mangaluru\/i/, 'Annexure Q must recognise Mangalore and Mangaluru.');
assert.match(shared, /kalaburgi:\/kalaburgi\|kalaburagi\|gulbarga\/i/, 'Annexure Q must recognise Kalaburgi variants.');
assert.match(shared, /Annexure Q \(cont\.\)/, 'Shared Annexure Q must retain the continuation sheet.');
assert.match(shared, /No\. of Employee ≥30 Years\\' Qualifying Service \(11\)/, 'Shared Annexure R must use the official inclusive 30-years-or-more threshold.');

console.log('8th CPC portal validation passed: placement, six-annexure integration, session handling, form-style compilation, quality checks, exports, print layout and shared-entry validation.');
