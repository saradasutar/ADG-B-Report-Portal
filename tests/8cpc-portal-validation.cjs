const fs = require('node:fs');
const assert = require('node:assert/strict');

const html = fs.readFileSync('index.html', 'utf8');
const app = fs.readFileSync('adgb-8cpc-consolidated.js', 'utf8');
const sharedHtml = fs.readFileSync('8cpc-shared.html', 'utf8');
const shared = fs.readFileSync('8cpc-shared.js', 'utf8');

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
assert(app.includes('if(/^[\u0000-\u0020]*[=+\-@]/.test(s))'), 'CSV formula protection must be present.');
assert.match(shared, /function updateSharedQuality/, 'The shared entry link must show live completeness feedback.');
assert.match(shared, /aria-required="true"/, 'Required fields must be exposed to assistive technology.');
assert.match(sharedHtml, /\.shared-quality-status\.quality-review/, 'The shared-link quality state must be styled.');
assert.match(html, /adgb8cpc-signatures/, 'The print report must include verification/signature fields.');

console.log('8th CPC portal validation passed: placement, six-annexure integration, session handling, form-style compilation, quality checks, exports, print layout and shared-entry validation.');
