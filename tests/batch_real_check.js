// Batch occurrence check on real patient folders, run LOCALLY (no browser, no network, nothing is written).
// Usage: node tests/batch_real_check.js <html> <folder with patient sub-folders> [GRCh37|GRCh38]
// Prints counts only. Patient folders are shown as P01, P02 …; sample IDs are never printed.
// Folders whose name starts with the codes in CHECK_SMN / CHECK_TWO_RUNS are flagged for the two specific checks.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const [html, root, build = "GRCh37"] = process.argv.slice(2);
const CHECK_SMN = (process.env.CHECK_SMN || "").toUpperCase(), CHECK_TWO = (process.env.CHECK_TWO_RUNS || "").toUpperCase();
const src = fs.readFileSync(html, "utf8").match(/<script>([\s\S]*?)<\/script>/)[1];

// minimal DOM stand-in: every element accepts any property; the controls used by build() keep their values
function el(init = {}) {
  const o = Object.assign({ value: "", checked: false, innerHTML: "", textContent: "", dataset: {}, style: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false } },
    querySelectorAll() { return [] }, querySelector() { return el() }, addEventListener() {}, insertAdjacentHTML() {},
    scrollIntoView() {}, setAttribute() {}, getAttribute() { return "0 0 1 1" }, click() {} }, init);
  return o;
}
function run(files) {
  const els = { "#build": el({ value: build }), "#fPass": el({ checked: true }), "#flank": el({ value: "1" }), "#fGene": el(), "#fType": el(), "#fPar": el(),
    "#fMulti": el(), "#fOz": el(), "#fCombo": el(), "input[name=xm]:checked": el({ value: "idx" }), "#showIds": el() };
  const document = { querySelector: s => els[s] || (els[s] = el()), querySelectorAll: () => [], addEventListener() {}, body: el(), documentElement: el(), createElement: () => el() };
  const ctx = { document, window: {}, matchMedia: () => ({ matches: false }), alert() {}, console, TextDecoder, Response, Blob, URL, setTimeout };
  vm.createContext(ctx);
  vm.runInContext(src + `;globalThis.__api={F,classify,build:()=>build(),get S(){return S},boTxt,BO,KNOWN};`, ctx);
  const api = ctx.__api;
  for (const f of files) api.F.push(api.classify(f.name, f.path, f.text));
  api.build();
  return api;
}
// hg19 / GRCh37 regions; converted roughly when GRCh38 is chosen is NOT done: use GRCh37 for hg19 data
const REG = [["SMN1/SMN2 (chr5)", "chr5", 69200000, 70400000], ["PSG cluster (chr19)", "chr19", 43200000, 43600000],
  ["LCE cluster (chr1)", "chr1", 152400000, 152800000], ["FCGR cluster (chr1)", "chr1", 161400000, 161700000]];
const READ = /\.(tsv|txt|csv|bed|bedgraph|bg|seg|vcf|cns|cnr|xcnv|calls|tab)$/i;
const dirs = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith(".")).map(d => d.name).sort();
let i = 0;
for (const d of dirs) {
  i++;
  const files = fs.readdirSync(path.join(root, d)).filter(n => !n.startsWith(".") && READ.test(n))
    .map(n => ({ name: n, path: d + "/" + n, text: fs.readFileSync(path.join(root, d, n), "utf8") }));
  if (!files.some(f => /batch/i.test(f.name))) continue;
  const api = run(files), S = api.S, D = d.toUpperCase();
  const tag = (CHECK_SMN && D.startsWith(CHECK_SMN) ? " [SMN check]" : "") + (CHECK_TWO && D.startsWith(CHECK_TWO) ? " [two-run check]" : "");
  console.log(`P${String(i).padStart(2, "0")}${tag}`);
  if (!S || !S.BB) { console.log("   no events or no batch file read"); continue; }
  S.BB.forEach(g => console.log(`   batch ${g.name}: ${g.samples.size} samples, proband ${g.nPro ? "found (" + g.how + ")" : "NOT found"}, ` +
    `${g.ex.size - g.nPro} other run(s) of the same person excluded, N = ${g.N}, beyond ${build} ends: ${g.beyond}`));
  const hi = S.K.filter(k => k.boMax != null && k.boMax > 0.05).length;
  console.log(`   events ${S.K.length}, seen in > 5 % of the batch: ${hi}`);
  for (const [lab, ch, s, e] of REG) S.K.filter(k => k.chrom === ch && k.end >= s && k.start <= e)
    .forEach(k => console.log(`   ${lab}: ${k.type} ${(k.size / 1000).toFixed(1)} kb, callers ${k.combo} → ${api.boTxt(k)}`));
}
