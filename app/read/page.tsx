"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LETTERS, ESSAYS, MODEL_BY_ID, paragraphs } from "@/data/models";
import { structureMarks, vocabMarks, structureCounts, structureColour, STRUCTURE_BY_ID, type Mark } from "@/lib/marks";
import { useProgress } from "@/lib/store";
import type { ModelText } from "@/lib/types";

type Kind = "letter" | "essay";
type HL = "structures" | "words" | "plain";

export default function ReadPage() {
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (id && MODEL_BY_ID[id]) setOpenId(id);
    const onPop = () => setOpenId(new URLSearchParams(window.location.search).get("id"));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const open = (id: string | null) => {
    const url = id ? `/read?id=${id}` : "/read";
    window.history.pushState(null, "", url);
    setOpenId(id);
    window.scrollTo(0, 0);
  };

  const model = openId ? MODEL_BY_ID[openId] : null;
  return model ? <Reader m={model} open={open} /> : <Library open={open} />;
}

/* ───────────────────────── list ───────────────────────── */

function Library({ open }: { open: (id: string) => void }) {
  const { p } = useProgress();
  const [kind, setKind] = useState<Kind>("letter");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [unread, setUnread] = useState(false);

  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("kind");
    if (k === "essay" || k === "letter") setKind(k);
  }, []);

  const pool = kind === "letter" ? LETTERS : ESSAYS;
  const types = [...new Set(pool.map((m) => m.type))];
  const list = pool.filter(
    (m) =>
      (!type || m.type === type) &&
      (!unread || !p.read[m.id]) &&
      (!q || (m.title + " " + m.prompt).toLowerCase().includes(q.toLowerCase())),
  );
  const readCount = pool.filter((m) => p.read[m.id]).length;

  return (
    <main className="wrap stack">
      <div className="row between">
        <h1 style={{ margin: 0 }}>Read model answers</h1>
        <span className="small muted">{readCount}/{pool.length} read</span>
      </div>
      <p className="muted small" style={{ margin: 0 }}>
        Band 8–9 style answers to real-style questions. Read them actively: notice how each paragraph is built, which structures appear and which words make it sound natural.
      </p>
      <div className="chips">
        <button className={`chip ${kind === "letter" ? "on" : ""}`} onClick={() => { setKind("letter"); setType(""); }}>Task 1 letters ({LETTERS.length})</button>
        <button className={`chip ${kind === "essay" ? "on" : ""}`} onClick={() => { setKind("essay"); setType(""); }}>Task 2 essays ({ESSAYS.length})</button>
        <button className={`chip ${unread ? "on" : ""}`} onClick={() => setUnread(!unread)}>Unread only</button>
      </div>
      <div className="chips">
        <button className={`chip ${!type ? "on" : ""}`} onClick={() => setType("")}>All types</button>
        {types.map((t) => (
          <button key={t} className={`chip ${type === t ? "on" : ""}`} onClick={() => setType(t)}>{t}</button>
        ))}
      </div>
      <input type="search" placeholder="Search topic, e.g. “hotel”, “traffic”" value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="stack">
        {list.map((m) => (
          <button key={m.id} className="card readitem" onClick={() => open(m.id)}>
            <div className="row between" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <div style={{ textAlign: "left" }}>
                <b>{m.title}</b>
                <div className="small muted" style={{ marginTop: 2 }}>{firstLine(m.prompt)}</div>
              </div>
              {p.read[m.id] ? <span className="ok small">✓</span> : null}
            </div>
            <div className="row small" style={{ marginTop: 8 }}>
              <span className={`tag ${m.kind === "letter" ? "t1" : "t2"}`}>{m.type}</span>
              <span className="muted">{m.words} words</span>
            </div>
          </button>
        ))}
        {list.length === 0 && <p className="muted">Nothing matches.</p>}
      </div>
    </main>
  );
}

const firstLine = (s: string) => {
  const l = s.split("\n")[0];
  return l.length > 120 ? l.slice(0, 117) + "…" : l;
};

/* ───────────────────────── reader ───────────────────────── */

function Reader({ m, open }: { m: ModelText; open: (id: string | null) => void }) {
  const { p, update } = useProgress();
  const [hl, setHl] = useState<HL>("structures");
  const [only, setOnly] = useState<string>("");
  const [picked, setPicked] = useState<Mark | null>(null);
  const [hideText, setHideText] = useState(false);

  const paras = useMemo(() => paragraphs(m), [m]);
  const counts = useMemo(() => structureCounts(m.text), [m]);
  const vocabCount = useMemo(() => new Set(vocabMarks(m.text).map((x) => x.key)).size, [m]);
  const pool = m.kind === "letter" ? LETTERS : ESSAYS;
  const idx = pool.findIndex((x) => x.id === m.id);
  const prev = pool[idx - 1];
  const next = pool[idx + 1];
  const isRead = !!p.read[m.id];

  useEffect(() => { setOnly(""); setPicked(null); setHideText(false); }, [m.id]);

  const toggleRead = () =>
    update((pp) => {
      const r = { ...pp.read };
      if (r[m.id]) delete r[m.id];
      else r[m.id] = Date.now();
      return { ...pp, read: r };
    });

  const promptLines = m.prompt.split("\n");

  return (
    <main className="wrap stack">
      <button className="chip" style={{ alignSelf: "flex-start" }} onClick={() => open(null)}>← All {m.kind === "letter" ? "letters" : "essays"}</button>

      <div>
        <div className="row small" style={{ marginBottom: 6 }}>
          <span className={`tag ${m.kind === "letter" ? "t1" : "t2"}`}>{m.kind === "letter" ? `Task 1 · ${m.type}` : `Task 2 · ${m.type}`}</span>
          <span className="muted">{m.words} words · {idx + 1}/{pool.length}</span>
        </div>
        <h1 style={{ marginBottom: 0 }}>{m.title}</h1>
      </div>

      <div className="card prompt small">
        <div className="muted" style={{ fontWeight: 600, marginBottom: 4 }}>Question</div>
        {promptLines.map((l, i) =>
          l.startsWith("- ") ? <div key={i} style={{ paddingLeft: 12 }}>• {l.slice(2)}</div> : <div key={i} style={{ marginBottom: 4 }}>{l}</div>,
        )}
        <button className="chip" style={{ marginTop: 10 }} onClick={() => setHideText(!hideText)}>
          {hideText ? "Show model answer" : "Plan it yourself first (hide answer)"}
        </button>
      </div>

      {!hideText && (
        <>
          <div className="chips">
            <button className={`chip ${hl === "structures" ? "on" : ""}`} onClick={() => { setHl("structures"); setPicked(null); }}>Structures ({counts.length})</button>
            <button className={`chip ${hl === "words" ? "on" : ""}`} onClick={() => { setHl("words"); setPicked(null); }}>Band-7 words ({vocabCount})</button>
            <button className={`chip ${hl === "plain" ? "on" : ""}`} onClick={() => { setHl("plain"); setPicked(null); }}>Plain</button>
          </div>

          {hl === "structures" && counts.length > 0 && (
            <div className="chips" style={{ flexWrap: "wrap" }}>
              {counts.map(({ id, n }) => (
                <button key={id} className={`chip legend c${structureColour(id)} ${only === id ? "on" : ""}`} onClick={() => setOnly(only === id ? "" : id)}>
                  {STRUCTURE_BY_ID[id].name} ×{n}
                </button>
              ))}
            </div>
          )}

          <article className="card modeltext">
            {paras.map((para, i) => (
              <Para key={i} text={para} hl={hl} only={only} onPick={setPicked} picked={picked} />
            ))}
          </article>

          {picked && (
            <div className="card pickbar small">
              <div className="row between" style={{ flexWrap: "nowrap" }}>
                <b>{picked.label}</b>
                <button className="chip" onClick={() => setPicked(null)} aria-label="Close">✕</button>
              </div>
              <div className={hl === "structures" ? "pattern" : ""} style={{ marginTop: 6 }}>{picked.note}</div>
              {hl === "structures" && (
                <div className="row" style={{ marginTop: 8 }}>
                  <Link className="chip" href={`/learn#${picked.key}`}>Learn it</Link>
                  <Link className="chip" href={`/practice?mode=guided&s=${picked.key}`}>Practise it</Link>
                </div>
              )}
            </div>
          )}

          <div className="card small">
            <b>Read it like an examiner</b>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {m.kind === "letter" ? (
                <>
                  <li>Find the sentence that states the purpose. Is it in the first line?</li>
                  <li>Match each paragraph to one bullet point in the question.</li>
                  <li>Check the register: greeting, sign-off, contractions{m.type === "Informal" ? " (used here)" : " (avoided here)"}.</li>
                </>
              ) : (
                <>
                  <li>Underline the thesis (the writer&rsquo;s position) in the introduction.</li>
                  <li>Find each body paragraph&rsquo;s topic sentence and its supporting example.</li>
                  <li>Notice how the conclusion repeats the position in new words.</li>
                </>
              )}
            </ul>
          </div>
        </>
      )}

      <div className="row">
        <button className={`btn ${isRead ? "good" : "primary"}`} style={{ flex: 1 }} onClick={toggleRead}>{isRead ? "✓ Read" : "Mark as read"}</button>
        <Link className="btn" href={`/type?src=models&id=${m.id}`}>Type it</Link>
        <Link className="btn" href={`/type?src=models&id=${m.id}&mode=memory`}>Recall it</Link>
      </div>
      <div className="row between">
        {prev ? <button className="btn" onClick={() => open(prev.id)}>← Previous</button> : <span />}
        {next ? <button className="btn" onClick={() => open(next.id)}>Next →</button> : <span />}
      </div>
    </main>
  );
}

function Para({ text, hl, only, onPick, picked }: { text: string; hl: HL; only: string; onPick: (m: Mark) => void; picked: Mark | null }) {
  const marks = useMemo(
    () => (hl === "structures" ? structureMarks(text, only || undefined) : hl === "words" ? vocabMarks(text) : []),
    [text, hl, only],
  );
  const lines = (t: string, k: string) =>
    t.split("\n").map((l, i, arr) => (
      <span key={k + i}>{l}{i < arr.length - 1 && <br />}</span>
    ));
  const out: React.ReactNode[] = [];
  let pos = 0;
  marks.forEach((mk, i) => {
    if (mk.s > pos) out.push(lines(text.slice(pos, mk.s), `t${i}`));
    const cls = hl === "structures" ? `mk c${structureColour(mk.key)}` : "vk";
    const on = picked && picked.s === mk.s && picked.key === mk.key ? " picked" : "";
    out.push(
      <span key={`m${i}`} className={cls + on} title={`${mk.label}: ${mk.note}`} onClick={() => onPick(mk)} role="button" tabIndex={0}>
        {text.slice(mk.s, mk.e)}
      </span>,
    );
    pos = mk.e;
  });
  if (pos < text.length) out.push(lines(text.slice(pos), "end"));
  return <p>{out}</p>;
}

