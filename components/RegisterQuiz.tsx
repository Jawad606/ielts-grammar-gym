"use client";
import { useEffect, useMemo, useState } from "react";
import { VOCAB, REGISTER_NOTE } from "@/data/vocab";
import type { Vocab } from "@/lib/types";

type Reg = "informal" | "formal" | "academic";

const INFORMAL_TOPICS = ["Letters: informal & friendly", "Letters: invitations, thanks & news"];

/** Where an item belongs. C2 items carry it explicitly; others are inferred from their topic. */
function registerOf(v: Vocab): Reg | null {
  if (v.register) return v.register;
  if (INFORMAL_TOPICS.includes(v.topic)) return "informal";
  if (v.use === "T1") return "formal";
  if (v.use === "T2") return "academic";
  return null;
}

const CHOICES: { key: "informal" | "formal" | "essay"; label: string }[] = [
  { key: "informal", label: "Informal letter" },
  { key: "formal", label: "Formal letter" },
  { key: "essay", label: "Essay" },
];

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export default function RegisterQuiz() {
  const pool = useMemo(() => VOCAB.map((v) => ({ v, reg: registerOf(v) })).filter((x): x is { v: Vocab; reg: Reg } => !!x.reg), []);
  const [order, setOrder] = useState<typeof pool>([]);
  const [k, setK] = useState(0);
  const [answer, setAnswer] = useState<null | "informal" | "formal" | "essay">(null);
  const [score, setScore] = useState({ n: 0, ok: 0 });

  useEffect(() => {
    // weight the deck towards C2 items, which is where register mistakes hurt most
    const c2 = pool.filter((x) => x.v.level === "C2");
    const rest = shuffle(pool.filter((x) => x.v.level !== "C2")).slice(0, 60);
    setOrder(shuffle([...c2, ...rest]));
  }, [pool]);

  const item = order[k];
  if (!item) return null;

  const verdict = (a: "informal" | "formal" | "essay") => {
    if (item.reg === "informal") return a === "informal" ? "right" : "wrong";
    if (item.reg === "formal") return a === "formal" ? "right" : a === "essay" ? "ok" : "wrong";
    return a === "essay" ? "right" : a === "formal" ? "ok" : "wrong";
  };

  const choose = (a: "informal" | "formal" | "essay") => {
    if (answer) return;
    setAnswer(a);
    const v = verdict(a);
    setScore((s) => ({ n: s.n + 1, ok: s.ok + (v === "wrong" ? 0 : 1) }));
  };

  const next = () => {
    setAnswer(null);
    setK((n) => (n + 1 >= order.length ? 0 : n + 1));
  };

  const v = answer ? verdict(answer) : null;
  const best = item.reg === "informal" ? "an informal letter" : item.reg === "formal" ? "a formal letter" : "an essay";

  return (
    <div className="stack">
      <p className="small muted" style={{ margin: 0 }}>
        Using the right words in the wrong place costs Lexical Resource marks. Decide where each word or idiom belongs.
        <span style={{ float: "right" }}>{score.ok}/{score.n}</span>
      </p>
      <div className="card flash" style={{ cursor: "default" }}>
        <div className="small muted">Where would you use this?</div>
        <h2 style={{ fontSize: "1.5rem", margin: "8px 0" }}>{item.v.word}</h2>
        <div className="small muted">{item.v.meaning}</div>
      </div>
      <div className="grid2" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        {CHOICES.map((c) => {
          const cls = !answer ? "" : c.key === answer ? (v === "wrong" ? "bad" : "good") : verdict(c.key) === "right" ? "good" : "";
          return (
            <button key={c.key} className={`btn ${cls}`} onClick={() => choose(c.key)} disabled={!!answer && c.key !== answer && verdict(c.key) !== "right"}>
              {c.label}
            </button>
          );
        })}
      </div>
      {answer && (
        <div className="card stack" style={{ gap: 6 }}>
          <div className={v === "wrong" ? "no" : "ok"}>
            {v === "right" ? "✓ Right" : v === "ok" ? `✓ Acceptable, but it fits best in ${best}` : `✗ Best in ${best}`}
          </div>
          {item.v.register && <div className="small">{REGISTER_NOTE[item.v.register]}</div>}
          <div className="model small">{item.v.example}</div>
          {item.v.instead && <div className="small muted">Use it instead of <span className="wrong">{item.v.instead}</span></div>}
          <button className="btn primary" onClick={next}>Next →</button>
        </div>
      )}
    </div>
  );
}
