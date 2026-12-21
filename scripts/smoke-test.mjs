#!/usr/bin/env node
// Smoke test for a running Canvas Pilot server.
//   node scripts/smoke-test.mjs                 # checks the server on localhost:38450
//   node scripts/smoke-test.mjs --port 38451    # another port
//   node scripts/smoke-test.mjs --dump tools.json   # also save the tool list (used to regenerate docs/TOOLS.md)
// With the plugin open in a file it also reads the file name and the page list (read-only).

import { writeFileSync } from "node:fs";

const arg = (name, fallback) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : fallback; };
const port = Number(arg("--port", process.env.CANVAS_PILOT_PORT || 38450));
const url = `http://localhost:${port}/mcp`;
const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };

async function rpc(session, body) {
  const res = await fetch(url, { method: "POST", headers: session ? { ...headers, "mcp-session-id": session } : headers, body: JSON.stringify(body) });
  const sid = res.headers.get("mcp-session-id") || session;
  const text = await res.text();
  const line = text.split("\n").find(l => l.startsWith("data: "));
  return { sid, data: line ? JSON.parse(line.slice(6)) : null };
}
const parse = (t) => { try { let v = JSON.parse(t); return typeof v === "string" ? JSON.parse(v) : v; } catch { return {}; } };
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => { console.log(`  ✗ ${m}`); process.exitCode = 1; };

console.log(`Canvas Pilot smoke test → ${url}`);
let sid;
try {
  ({ sid } = await rpc(null, { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "smoke-test", version: "1" } } }));
} catch (e) {
  bad(`server not reachable (${e.message}). Start it with: cd server && npm start`);
  process.exit(1);
}
await rpc(sid, { jsonrpc: "2.0", method: "notifications/initialized" });
ok(`session ${sid.slice(0, 8)}…`);

const { data: list } = await rpc(sid, { jsonrpc: "2.0", id: 2, method: "tools/list" });
const tools = list?.result?.tools || [];
tools.length > 0 ? ok(`${tools.length} tools`) : bad("no tools returned");
const dump = arg("--dump");
if (dump) {
  writeFileSync(dump, JSON.stringify(tools.map(t => ({ name: t.name, description: t.description || "", params: Object.keys(t.inputSchema?.properties || {}), required: t.inputSchema?.required || [] })), null, 1));
  ok(`tool list saved to ${dump}`);
}

const call = async (name, args = {}) => {
  const { data } = await rpc(sid, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } });
  const r = data?.result || {};
  return { isError: r.isError, text: r.content?.[0]?.text || "" };
};
const files = await call("list-files");
const parsed = parse(files.text || "{}");
if (!parsed.files?.length) {
  console.log("  · no Figma file connected (open the Canvas Pilot plugin to test the plugin side)");
} else {
  ok(`connected files: ${parsed.files.map(f => f.fileName).join(", ")}`);
  if (parsed.files.length === 1) {
    const info = await call("get-file-info");
    info.isError ? bad(`get-file-info: ${info.text}`) : ok(`get-file-info: ${info.text.slice(0, 120)}`);
    const outline = await call("get-outline");
    outline.isError ? bad(`get-outline: ${outline.text}`) : ok(`get-outline: ${parse(outline.text).pages?.length ?? "?"} pages`);
  } else {
    console.log("  · several files open: skipping plugin calls (use select-file in your client)");
  }
}
await fetch(url, { method: "DELETE", headers: { "mcp-session-id": sid } });
ok("session closed");
console.log(process.exitCode ? "Smoke test FAILED" : "Smoke test passed");
