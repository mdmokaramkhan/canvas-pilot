import * as React from "react";
import ReactDOM from "react-dom/client";
import { io } from "socket.io-client";
import { emit, on } from "@create-figma-plugin/utilities";
import type { StartTaskHandler, TaskFinishedHandler, TaskFailedHandler } from "../main/types";
import { Robot } from "./robot";
import "./styles.css";

const PORT = 38450;
const ENDPOINT = `http://localhost:${PORT}/mcp`;
const MCP_CONFIG = JSON.stringify({ mcpServers: { "canvas-pilot": { type: "http", url: ENDPOINT } } }, null, 2);
const MAX_ITEMS = 300;

type FileInfo = { fileName: string; page: string; user?: string | null };
type Item = { id: string; command: string; state: "run" | "ok" | "bad"; started: number; ms?: number; error?: string };
type Stats = { total: number; done: number; failed: number; ms: number };
type View = "overview" | "activity";

// ---------- small icons (stroke, 18px) ----------
const I = {
  back: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>,
  search: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>,
  filter: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 5h18l-7 8.5V19l-4 2v-7.5L3 5Z" /></svg>,
  copy: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>,
  more: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>,
  refresh: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" /></svg>,
  clear: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M9 7V5h6v2M7 7l1 13h8l1-13" /></svg>,
  open: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>,
};

function copy(text: string) {
  // navigator.clipboard is blocked inside plugin iframes
  const t = document.createElement("textarea");
  t.value = text;
  document.body.appendChild(t);
  t.select();
  try { document.execCommand("copy"); } finally { document.body.removeChild(t); }
}
const fmt = (ms?: number) => (ms === undefined ? "–" : ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`);
const short = (e: any) => (typeof e === "string" ? e : JSON.stringify(e ?? "")).replace(/^"|"$/g, "").slice(0, 180);

function Board({ tone, title, children, actions }: { tone: string; title: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <section className={`board ${tone}`}>
      <div className="board-head"><div className="board-title">{title}</div>{actions}</div>
      <div className="card">{children}</div>
    </section>
  );
}

function StatusTag({ state }: { state: Item["state"] }) {
  if (state === "ok") return <span className="tag green">Done ✓</span>;
  if (state === "bad") return <span className="tag red">Failed</span>;
  return <span className="tag amber">Running…</span>;
}

function demoData(): { file: FileInfo; items: Item[] } {
  const now = Date.now();
  const rows: [string, Item["state"], number, string?][] = [
    ["export-node", "run", 0], ["select-and-zoom", "ok", 74], ["bind-variable", "ok", 61], ["set-text", "ok", 92],
    ["create-instance", "bad", 40, "Component not found: 677:530750"], ["create-frame", "ok", 118], ["find-nodes", "ok", 342], ["get-outline", "ok", 156],
  ];
  return {
    file: { fileName: "SampurnaKart - Customer App", page: "App/Play Store Images", user: "Mukrram" },
    items: rows.map(([command, state, ms, error], i) => ({ id: `d${i}`, command, state, started: now - i * 9000, ...(state === "run" ? {} : { ms }), ...(error ? { error } : {}) })),
  };
}

function App() {
  const demo = location.hash.startsWith("#demo");
  const [connected, setConnected] = React.useState(demo && !location.hash.includes("offline"));
  const [file, setFile] = React.useState<FileInfo | null>(demo ? demoData().file : null);
  const [items, setItems] = React.useState<Item[]>(demo ? demoData().items : []);
  // Totals live apart from the list, which only keeps the last MAX_ITEMS
  const [stats, setStats] = React.useState<Stats>(() => {
    const done = items.filter(i => i.ms !== undefined);
    return { total: items.length, done: done.length, failed: items.filter(i => i.state === "bad").length, ms: done.reduce((a, i) => a + (i.ms || 0), 0) };
  });
  const [view, setView] = React.useState<View>(demo && location.hash.includes("activity") ? "activity" : "overview");
  const [query, setQuery] = React.useState("");
  const [failedOnly, setFailedOnly] = React.useState(false);

  React.useEffect(() => {
    if (demo) return;
    const socket = io(`ws://localhost:${PORT}`, { transports: ["websocket", "polling"], upgrade: true, rememberUpgrade: false });
    // The server sends each command to one file, so tell it which file this window is.
    const offInfo = on("FILE_INFO", (info: FileInfo) => { setFile(info); if (socket.connected) socket.emit("register", info); });
    socket.on("connect", () => { setConnected(true); emit("GET_FILE_INFO"); });
    socket.on("disconnect", () => setConnected(false));
    const startedAt = new Map<string, number>();
    socket.on("start-task", (task: any) => {
      const started = Date.now();
      startedAt.set(task.id, started);
      setStats(s => ({ ...s, total: s.total + 1 }));
      setItems(l => [{ id: task.id, command: task.command, state: "run" as const, started }, ...l].slice(0, MAX_ITEMS));
      emit<StartTaskHandler>("START_TASK", { taskId: task.id, command: task.command, args: task.args });
    });
    const done = (ok: boolean) => (t: TaskFinishedHandler | TaskFailedHandler) => {
      socket.emit(ok ? "task-finished" : "task-failed", t);
      const ms = Date.now() - (startedAt.get(t.taskId) ?? Date.now());
      startedAt.delete(t.taskId);
      setStats(s => ({ ...s, done: s.done + 1, failed: s.failed + (ok ? 0 : 1), ms: s.ms + ms }));
      setItems(l => l.map(i => (i.id === t.taskId
        ? { ...i, state: ok ? ("ok" as const) : ("bad" as const), ms, ...(ok ? {} : { error: short(t.content) }) }
        : i)));
    };
    const offOk = on<TaskFinishedHandler>("TASK_FINISHED", done(true));
    const offBad = on<TaskFailedHandler>("TASK_FAILED", done(false));
    emit("GET_FILE_INFO");
    return () => { offInfo(); offOk(); offBad(); socket.close(); };
  }, []);

  const failed = items.filter(i => i.state === "bad").length;
  const avg = stats.done ? Math.round(stats.ms / stats.done) : undefined;
  const busy = stats.total > stats.done;
  const q = query.trim().toLowerCase();
  const shown = items.filter(i => (!failedOnly || i.state === "bad") && (!q || i.command.includes(q) || (i.error || "").toLowerCase().includes(q)));
  const copyConfig = () => { copy(MCP_CONFIG); emit("NOTIFY", "MCP config copied"); };

  const activity = (limit?: number) => (
    <Board tone="grey" title={limit ? "Recent activity" : "All activity"} actions={<>
      {limit ? <button title="Open activity" onClick={() => setView("activity")}>{I.open}</button> : null}
      <button title="Clear" onClick={() => setItems([])}>{I.clear}</button>
    </>}>
      <div className="tags"><span className="tag">Commands 🧰</span>{failed > 0 && <span className="tag red">{failed} failed</span>}</div>
      {shown.length === 0 ? (
        <p className="empty">{items.length ? "Nothing matches your search." : <>No commands yet.<br /><b>Ask your agent</b> to read or change this file 🤖</>}</p>
      ) : (
        <div className="rows">
          {shown.slice(0, limit ?? shown.length).map(i => (
            <div className="row" key={i.id}>
              <span className="cmd" title={i.command}>{i.command}</span>
              <StatusTag state={i.state} />
              <span className="ms">{i.state === "run" ? "…" : fmt(i.ms)}</span>
              {i.error && <span className="err" title={i.error}>{i.error}</span>}
            </div>
          ))}
        </div>
      )}
    </Board>
  );

  return (
    <div className="app">
      <header className="profile">
        <div className="avatar">
          <Robot size={34} mood={!connected ? "offline" : busy ? "busy" : "online"} />
          <span className={`pip ${connected ? "on" : ""}`} />
        </div>
        <div>
          <div className="name">Canvas Pilot</div>
          <div className="email">{connected ? "localhost:" + PORT + " · ready" : "waiting for the server"}</div>
        </div>
        <button className="icon-btn" title="Copy MCP config" onClick={copyConfig}>{I.copy}</button>
      </header>

      <div className="toolbar">
        <div className="crumbs">
          {view === "activity" ? <button className="back" onClick={() => setView("overview")}>{I.back}</button> : null}
          <button className={`tab ${view === "overview" ? "active" : ""}`} onClick={() => setView("overview")}>Home</button>
          <span className="dim">/</span>
          <button className={`tab ${view === "activity" ? "active" : ""}`} onClick={() => setView("activity")}>Activity</button>
        </div>
        <div className="tools">
          <label className="search">{I.search}<input value={query} placeholder="Search a command" onChange={e => { setQuery(e.target.value); if (e.target.value) setView("activity"); }} /></label>
          <button className={`chip-btn ${failedOnly ? "on" : ""}`} onClick={() => { setFailedOnly(f => !f); setView("activity"); }}>{I.filter}Failed</button>
        </div>
      </div>

      <main className="boards">
        {view === "overview" ? (
          <>
            <Board tone="pink" title="Connection" actions={<><button title="Copy MCP config" onClick={copyConfig}>{I.copy}</button><button title="Reconnect" onClick={() => location.reload()}>{I.refresh}</button></>}>
              <div className="tags">
                <span className="tag pink">Server 🛰️</span>
                {connected ? <span className="tag green">Live 🟢</span> : <span className="tag">Offline 💤</span>}
              </div>
              {connected ? (
                <>
                  <h2>Agent link is on 🤖</h2>
                  <p>Your MCP client can reach this file at</p>
                  <p><span className="hl">{ENDPOINT}</span></p>
                </>
              ) : (
                <>
                  <h2>Waiting for the server 😴</h2>
                  <p>Start Canvas Pilot and this window connects by itself:</p>
                  <p><span className="hl">cd server &amp;&amp; npm start</span></p>
                </>
              )}
              <div className="actions"><button className="pill-btn primary" onClick={copyConfig}>Copy MCP config</button></div>
            </Board>

            <Board tone="blue" title="This file" actions={<button title="Refresh" onClick={() => emit("GET_FILE_INFO")}>{I.refresh}</button>}>
              <div className="tags"><span className="tag blue">Figma 🎨</span><span className="tag">Page 📄</span></div>
              <h2>{file?.fileName ?? "…"}</h2>
              <p>Page · <span className="hl blue">{file?.page ?? "…"}</span></p>
              <p>Commands from your agent run here while this window is open.</p>
            </Board>

            <Board tone="green" title="This session">
              <div className="tags"><span className="tag green">Stats 📈</span></div>
              <div className="stats">
                <div><b>{stats.total}</b><span>Commands</span></div>
                <div className={stats.failed ? "bad" : ""}><b>{stats.failed}</b><span>Failed</span></div>
                <div><b>{fmt(avg)}</b><span>Avg time</span></div>
              </div>
            </Board>

            {activity(5)}
          </>
        ) : activity()}
      </main>

      <footer className="foot"><span>Keep this window open while your agent works</span><span>v1.0</span></footer>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<App />);
