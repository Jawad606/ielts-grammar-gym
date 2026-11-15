import type { ModelText } from "../lib/types.ts";
import { LETTERS1 } from "./models/letters1.ts";
import { LETTERS2 } from "./models/letters2.ts";
import { LETTERS3 } from "./models/letters3.ts";
import { LETTERS4 } from "./models/letters4.ts";
import { LETTERS5 } from "./models/letters5.ts";
import { ESSAYS1 } from "./models/essays1.ts";
import { ESSAYS2 } from "./models/essays2.ts";
import { ESSAYS3 } from "./models/essays3.ts";
import { ESSAYS4 } from "./models/essays4.ts";
import { ESSAYS5 } from "./models/essays5.ts";

const count = (t: string) => t.split(/\s+/).filter(Boolean).length;

export const LETTERS: ModelText[] = [...LETTERS1, ...LETTERS2, ...LETTERS3, ...LETTERS4, ...LETTERS5].map(
  ([type, title, prompt, text], i) => ({ id: `L${String(i + 1).padStart(2, "0")}`, kind: "letter", type, title, prompt, text, words: count(text) }),
);

export const ESSAYS: ModelText[] = [...ESSAYS1, ...ESSAYS2, ...ESSAYS3, ...ESSAYS4, ...ESSAYS5].map(
  ([type, title, prompt, text], i) => ({ id: `E${String(i + 1).padStart(2, "0")}`, kind: "essay", type, title, prompt, text, words: count(text) }),
);

export const MODELS: ModelText[] = [...LETTERS, ...ESSAYS];
export const MODEL_BY_ID: Record<string, ModelText> = Object.fromEntries(MODELS.map((m) => [m.id, m]));

/** Paragraphs of a model (skips greeting / sign-off lines for letters). */
export function paragraphs(m: ModelText): string[] {
  return m.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}
export function typeableParagraphs(m: ModelText): string[] {
  return paragraphs(m).filter((p) => p.split(/\s+/).length >= 8).map((p) => p.replace(/\s*\n\s*/g, " "));
}
