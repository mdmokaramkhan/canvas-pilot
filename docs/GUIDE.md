# Canvas Pilot guide

## 1. Install

```bash
git clone <your repo url> canvas-pilot
cd canvas-pilot
npm run setup
```

`setup` installs dependencies for `server/` and `plugin/` and builds both. You need Node.js 20 or newer and the Figma **desktop** app (development plugins don't run in the browser).

## 2. Start the server

```bash
npm start
```

You should see:

```
Canvas Pilot is running · MCP endpoint http://localhost:38450/mcp · waiting for the Canvas Pilot plugin
```

Leave this terminal open. Every 30 s it prints which Figma files are connected and how many MCP sessions are open.

## 3. Add the plugin to Figma (once)

1. Figma → **Plugins → Development → Import plugin from manifest…**
2. Choose `plugin/manifest.json` from this repo.

## 4. Run the plugin in your file

Open the file, then **Plugins → Development → Canvas Pilot**. The window shows:

- **Connected** (green) once the server is running.
- **This file**: the file name and page the server sees.
- **Copy config**: copies the MCP client config.
- **Activity**: each command your agent runs, its time, and any error.

After the first run, the file has a **Canvas Pilot** button in the right panel on every page. It shows when nothing is selected, and one click opens the plugin. The button is saved in the file, so it needs edit access. One launch covers all pages of a file; Figma doesn't let a plugin start by itself.

Keep the window open while the agent works. You can open the plugin in several files at once (see section 6).

> After pulling changes or rebuilding the plugin, close the plugin window and start it again from **Plugins → Development** so Figma loads the new build.

## 5. Connect your agent

The endpoint is `http://localhost:38450/mcp` (Streamable HTTP). Ready-made configs are in [`examples/`](../examples).

**Claude Code**

```bash
claude mcp add --transport http canvas-pilot http://localhost:38450/mcp
```

**Cursor**: add to `.cursor/mcp.json`:

```json
{ "mcpServers": { "canvas-pilot": { "url": "http://localhost:38450/mcp" } } }
```

**Claude Desktop and other stdio-only clients**: let the client start the server:

```json
{
  "mcpServers": {
    "canvas-pilot": {
      "command": "node",
      "args": ["/absolute/path/to/canvas-pilot/server/dist/index.js"],
      "env": { "TRANSPORT": "stdio" }
    }
  }
}
```

Only one process can own port 38450, so don't run `npm start` at the same time as a stdio client.

**Plain HTTP / curl**: initialise a session, call tools, then close it:

```bash
curl -si -X POST http://localhost:38450/mcp -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1"}}}'
# read the mcp-session-id response header, send notifications/initialized, then tools/call …
curl -X DELETE http://localhost:38450/mcp -H 'mcp-session-id: <id>'
```

## 6. Working with several files

Each plugin window registers its file name. Commands go to **one** window:

| Open files | What happens |
|---|---|
| 0 | Commands fail with "No Figma plugin is connected". |
| 1 | Commands go to that file. |
| 2 or more | Commands are refused until the session calls `select-file`. |

```
list-files                      → shows every connected file and the one this session uses
select-file { "file": "Customer App" }   → part of the name, the full name, or the id from list-files
```

The choice belongs to the MCP session, so two agents can work on two different files at the same time.

## 7. Recommended agent workflow

1. **Orient**: `get-outline` (pages), then `get-outline { pageId, depth: 2 }` or `find-nodes`.
2. **Use the design system**: `get-styles`, `get-variables` and `get-component-set` to find tokens and components; build with `create-instance`, `apply-style` and `bind-variable` instead of raw hex values.
3. **Build in batches**: group related steps into one `batch` call.
4. **Check visually**: `export-node { id, scale: 0.5 }` returns the PNG to the agent.
5. **Show the user**: `select-and-zoom { ids: [...] }` moves Figma to the result.

Prompt examples:

- "Find every frame on the *Screens* page whose name starts with 'Login' and export them at 0.5×."
- "Create a 390×844 frame called *Profile*, add our SK/App Bar and SK/Profile Card instances, bind the background to `bg/canvas`, then show me."
- "Change all text layers containing 'Sign in' to 'Log in'."

## 8. Images

- `upload-image { path: "~/Pictures/hero.png", parentId, x, y, width }` places a local file (no web server needed). The height follows the image's aspect ratio when you give only a width.
- `upload-image { path, targetId, scaleMode: "FIT" }` puts the image into an existing layer's fill.
- `create-image { url }` downloads from a URL.

## 9. Troubleshooting

| Symptom | Fix |
|---|---|
| Plugin says **Offline** | Start the server (`npm start`). The plugin retries by itself. |
| "Tool not found in this plugin build" | The plugin window is running an old build. Close it and start it again from **Plugins → Development**. |
| "Several Figma files are connected" | Call `select-file`, or close the plugin in the other files. |
| "Task timed out" | Large reads can be slow on big files. Use `get-outline`/`find-nodes` instead of `get-pages`, or raise `CANVAS_PILOT_TIMEOUT_MS`. |
| Port 38450 in use | Another server (or a stdio client) is running. Stop it: `lsof -ti tcp:38450 \| xargs kill`. |
| Font errors on text tools | The font must be installed (or available in Figma). Use the exact style name, e.g. `Semi Bold`. |
| Shapes after `boolean-op` are grey | Figma gives boolean results a default fill; set it with `set-fills`. |

Every failed tool call is added to `server/logs/failures.log`, one JSON object per line: time, tool, error, arguments, duration and Figma file. Failed steps inside a `batch` get their own line, with the step number and command. Arguments can contain text from your designs, so check the file before you share it.

Run `npm run smoke` at any time to check the server and, if a file is connected, read its page list (read-only).
