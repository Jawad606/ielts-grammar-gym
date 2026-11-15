import { STRUCTURES, STRUCTURE_BY_ID } from "../data/structures.ts";
import { VOCAB } from "../data/vocab.ts";

export type Mark = { s: number; e: number; key: string; label: string; note: string };

function dedupe(marks: Mark[]): Mark[] {
  marks.sort((a, b) => a.s - b.s || b.e - a.e);
  const out: Mark[] = [];
  let end = -1;
  for (const m of marks) {
    if (m.s >= end) {
      out.push(m);
      end = m.e;
    }
  }
  return out;
}

/** Mark the "trigger" part of each grammar structure found in a paragraph. */
export function structureMarks(text: string, only?: string): Mark[] {
  const marks: Mark[] = [];
  for (const st of STRUCTURES) {
    if (only && st.id !== only) continue;
    for (const re of st.detect) {
      const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = g.exec(text)) && guard++ < 20) {
        if (m[0].length === 0) { g.lastIndex++; continue; }
        let s = m.index;
        let e = m.index + m[0].length;
        while (s < e && /[\s.,;!?]/.test(text[s])) s++;
        while (e > s && /[\s,;]/.test(text[e - 1])) e--;
        if (e - s > 48) {
          // keep only the first few words: the trigger of the structure
          let cut = s, words = 0;
          while (cut < e && words < 4) { if (text[cut] === " ") words++; cut++; }
          e = Math.min(e, cut - 1 > s ? cut - 1 : e);
        }
        if (e > s) marks.push({ s, e, key: st.id, label: st.name, note: st.pattern });
      }
    }
  }
  return dedupe(marks);
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const VOCAB_RES = VOCAB.filter((v) => !v.word.includes("/")).map((v) => {
  const single = !/\s/.test(v.word);
  const body = esc(v.word).replace(/\\?'/g, "['’]");
  return { v, re: new RegExp(`\\b${body}${single ? "(?:s|es|d|ed|ing|ly)?" : ""}\\b`, "gi") };
});

/** Mark band-7 vocabulary from the word gallery. */
export function vocabMarks(text: string): Mark[] {
  const marks: Mark[] = [];
  for (const { v, re } of VOCAB_RES) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      marks.push({ s: m.index, e: m.index + m[0].length, key: v.word, label: v.word, note: `${v.meaning}${v.instead ? ` · instead of "${v.instead}"` : ""}` });
    }
  }
  return dedupe(marks);
}

export function structureCounts(text: string): { id: string; n: number }[] {
  const c: Record<string, number> = {};
  for (const m of structureMarks(text)) c[m.key] = (c[m.key] ?? 0) + 1;
  return Object.entries(c).map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n);
}

export const structureColour = (id: string) => STRUCTURES.findIndex((s) => s.id === id) % 8;
export { STRUCTURE_BY_ID };
