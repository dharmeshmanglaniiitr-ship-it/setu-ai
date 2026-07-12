import { useEffect, useMemo, useState } from "react";
import "./observability.css";

type Step = { agent:string; name:string; status:string; startedAt:number; endedAt:number; input?:unknown; output?:unknown; error?:string };
type Run = { publicId:string; task:string; agent:string; channel:string; status:string; startedAt:number; endedAt:number; durationMs:number; input?:unknown; output?:unknown; error?:string; steps:Step[]; tokens?:number; costUsd?:number };

const pretty = (value: unknown) => JSON.stringify(value ?? {}, null, 2);
const time = (value:number) => new Date(value).toLocaleString();

export default function Observability() {
  const [runs,setRuns] = useState<Run[]>([]);
  const [selected,setSelected] = useState<string>("");
  const [filter,setFilter] = useState("all");
  const [search,setSearch] = useState("");
  const [error,setError] = useState("");
  async function load(){ try { const r=await fetch("/api/observability/runs?limit=200"); if(!r.ok) throw new Error("Could not load traces"); const d=await r.json() as {runs:Run[]}; setRuns(d.runs); setSelected(s=>s||d.runs[0]?.publicId||""); } catch(e){setError(e instanceof Error?e.message:"Could not load traces");}}
  useEffect(()=>{load(); const id=window.setInterval(load,10000); return()=>window.clearInterval(id)},[]);
  const agents=useMemo(()=>["all",...new Set(runs.map(r=>r.agent))],[runs]);
  const visible=runs.filter(r=>(filter==="all"||r.agent===filter)&&`${r.publicId} ${r.task} ${r.agent} ${pretty(r.input)} ${pretty(r.output)}`.toLowerCase().includes(search.toLowerCase()));
  const run=runs.find(r=>r.publicId===selected)||visible[0];
  const success=runs.filter(r=>r.status==="success").length;
  const avg=runs.length?Math.round(runs.reduce((s,r)=>s+r.durationMs,0)/runs.length):0;
  return <div className="obs-shell">
    <header className="obs-nav"><a href="/">← Setu AI</a><div><b>Run Observatory</b><span>Live agent traces</span></div><button onClick={load}>Refresh</button></header>
    <main className="obs-main">
      <section className="obs-hero"><div><span className="obs-kicker">L3 · OBSERVABILITY</span><h1>See exactly what every agent did.</h1><p>Persistent, ordered traces across audits, lead capture, Telegram, checkout and payment events.</p></div><div className="obs-stats"><article><b>{runs.length}</b><span>Captured runs</span></article><article><b>{runs.length?Math.round(success/runs.length*100):0}%</b><span>Success rate</span></article><article><b>{avg}ms</b><span>Avg latency</span></article><article><b>{new Set(runs.flatMap(r=>r.steps.map(s=>s.agent))).size}</b><span>Agent roles</span></article></div></section>
      {error&&<p className="obs-error">{error}</p>}
      <section className="obs-workspace">
        <aside className="run-list"><div className="run-tools"><input aria-label="Search runs" placeholder="Search run, task, input…" value={search} onChange={e=>setSearch(e.target.value)}/><select aria-label="Filter by agent" value={filter} onChange={e=>setFilter(e.target.value)}>{agents.map(a=><option key={a}>{a}</option>)}</select></div>{visible.map(r=><button key={r.publicId} className={r.publicId===run?.publicId?"active":""} onClick={()=>setSelected(r.publicId)}><span className={`run-dot ${r.status}`}/><div><b>{r.task}</b><small>{r.agent} · {r.channel}</small><small>{time(r.startedAt)}</small></div><strong>{r.durationMs}ms</strong></button>)}{!visible.length&&<p className="empty">No matching runs yet. Trigger a fresh audit.</p>}</aside>
        <section className="trace-view">{run?<><div className="trace-head"><div><span className={`trace-status ${run.status}`}>{run.status}</span><h2>{run.task}</h2><code>{run.publicId}</code></div><dl><div><dt>Manager</dt><dd>{run.agent}</dd></div><div><dt>Channel</dt><dd>{run.channel}</dd></div><div><dt>Started</dt><dd>{time(run.startedAt)}</dd></div><div><dt>Duration</dt><dd>{run.durationMs}ms</dd></div></dl></div><div className="io-grid"><article><span>Run input</span><pre>{pretty(run.input)}</pre></article><article><span>Run output</span><pre>{pretty(run.output)}</pre></article></div><h3 className="timeline-title">Ordered agent steps</h3><div className="timeline">{run.steps.map((s,i)=><article key={`${s.name}-${i}`}><div className={`step-node ${s.status}`}>{i+1}</div><div className="step-card"><div><span>{s.agent}</span><strong>{s.endedAt-s.startedAt}ms</strong></div><h3>{s.name}</h3>{s.error&&<p className="step-error">{s.error}</p>}<details open><summary>Inputs & outputs</summary><div className="step-io"><div><span>Input</span><pre>{pretty(s.input)}</pre></div><div><span>Output</span><pre>{pretty(s.output)}</pre></div></div></details></div></article>)}</div></>:<div className="trace-empty">Run an audit to create the first trace.</div>}</section>
      </section>
    </main>
  </div>
}
