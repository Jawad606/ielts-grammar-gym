import { EXERCISES } from "../data/exercises.ts";
import { STRUCTURES, STRUCTURE_BY_ID, uses, detectStructures } from "../data/structures.ts";
import { checkAccuracy, checkSignOff } from "../data/errorRules.ts";
import { LETTERS, ESSAYS } from "../data/models.ts";
import { detectStructures as ds } from "../data/structures.ts";

let fail = 0;
console.log("exercises:", EXERCISES.length, "structures:", STRUCTURES.length);
const ids = new Set<string>();
for (const e of EXERCISES) {
  if (ids.has(e.id)) { console.log("DUP", e.id); fail++; }
  ids.add(e.id);
  const s = STRUCTURE_BY_ID[e.structureId];
  if (!s) { console.log("NO STRUCT", e.id); fail++; continue; }
  if (!uses(s, e.model)) { console.log("NOT DETECTED", e.id, "|", e.model); fail++; }
  const issues = checkAccuracy(e.model, e.ctx !== "T1I");
  if (issues.length) { console.log("LINT", e.id, issues.map((i) => `${i.id}:"${i.match}"`).join(", "), "|", e.model); fail++; }
}
for (const s of STRUCTURES) {
  const n = EXERCISES.filter((e) => e.structureId === s.id).length;
  if (n !== 20) { console.log("COUNT", s.id, n); fail++; }
  for (const ex of s.examples) if (!uses(s, ex)) { console.log("EXAMPLE NOT DETECTED", s.id, ex); fail++; }
  if (s.detect.some((r) => r.test(s.mistake.wrong)) && false) {}
}
// model letters & essays
console.log("letters:", LETTERS.length, "essays:", ESSAYS.length);
if (LETTERS.length !== 50 || ESSAYS.length !== 50) { console.log("MODEL COUNT"); fail++; }
for (const m of [...LETTERS, ...ESSAYS]) {
  const min = m.kind === "letter" ? 150 : 250;
  if (m.words < min) { console.log("SHORT", m.id, m.words); fail++; }
  const formal = !(m.kind === "letter" && m.type === "Informal");
  const issues = [...checkAccuracy(m.text, formal), ...(m.kind === "letter" ? checkSignOff(m.text) : [])];
  if (issues.length) { console.log("LINT", m.id, m.title, issues.map((i) => `${i.id}:"${i.match}"`).join(", ")); fail++; }
}
const words = [...LETTERS, ...ESSAYS].map((m) => m.words);
const range = (k: string) => { const w = [...LETTERS, ...ESSAYS].filter((m) => m.kind === k).map((m) => m.words); return `${Math.min(...w)}-${Math.max(...w)}`; };
console.log("letter words", range("letter"), "essay words", range("essay"), "avg structures/essay", (ESSAYS.reduce((a, e) => a + ds(e.text).length, 0) / ESSAYS.length).toFixed(1));

// false-positive stats
const fp: Record<string, number> = {};
for (const e of EXERCISES) for (const d of detectStructures(e.model)) if (d !== e.structureId) fp[d] = (fp[d] || 0) + 1;
console.log("also-detected counts:", JSON.stringify(fp));
console.log(fail ? `FAIL ${fail}` : "ALL OK");
process.exit(fail ? 1 : 0);
