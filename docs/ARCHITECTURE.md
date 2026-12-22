# Architecture

```mermaid
sequenceDiagram
    participant A as AI agent (MCP client)
    participant S as Canvas Pilot server
    participant U as Plugin window (UI iframe)
    participant M as Plugin main thread
    participant F as Figma document

    A->>S: tools/call set-text {id, text}
    S->>S: TaskManager: new task, timeout, session's target file
    S->>U: socket "start-task" (only to the target window)
    U->>M: postMessage START_TASK
    M->>F: Figma Plugin API (load fonts, set characters)
    M-->>U: TASK_FINISHED / TASK_FAILED
    U-->>S: socket "task-finished"
    S-->>A: tool result (JSON, or an image for export-node)
```

## Server (`server/`)

| File | Role |
|---|---|
| `index.ts`, `preflight.ts` | Load `.env`, pick the transport. In stdio mode all logs go to stderr. |
| `streamable-http.ts` | Express + Socket.IO on one port. One `McpServer` per MCP session; idle sessions close after `CANVAS_PILOT_SESSION_IDLE_MS`. |
| `stdio.ts` | Same core, one session, over stdin/stdout. |
| `server.ts` | `createCore()` (shared task queue and sockets) and `buildServer()` (registers every tool for one session). |
| `failure-log.ts` | Wraps the `tools/call` handler and appends every failure to `logs/failures.log`. |
| `task-manager.ts` | Tasks with ids, timeouts and an optional target window. `SessionTasks` stores the file a session selected. |
| `socket-manager.ts` | Tracks plugin windows (`register` carries the file name) and routes each task to exactly one window. Refuses when it can't decide safely. |
| `tools/*.ts` | One registration per tool. `extra.ts` registers most of the extended set from a table; `export-node` and `upload-image` do file I/O on the server. |
| `shared/types/` | Zod schemas. The server validates inputs with them, and the plugin imports the inferred types. |

## Plugin (`plugin/`)

| Part | Role |
|---|---|
| `ui/ui.tsx` | Socket connection, file registration, activity log. Forwards tasks to the main thread and results back. |
| `main/main.ts` | `HANDLERS` table: command name → implementation; `batch` runs the same table with `$N.path` references. Loads all pages once. |
| `main/tools/**` | Implementations using the Figma Plugin API (`documentAccess: dynamic-page`, so async getters are used). |
| `main/serialization/` | Turns nodes into JSON-safe objects; getters that throw are skipped. |
| `manifest.json` | Network access limited to `localhost:38450`. |

## Adding a tool

1. **Schema**: add a zod schema and type in `server/src/shared/types/params/extra/index.ts`.
2. **Server**: add a row `[name, description, Schema]` to the `SIMPLE` table in `server/src/tools/extra.ts` (or write a custom handler there if the server must do file or network work).
3. **Plugin**: implement `async (args) => ToolResult` in `plugin/main/tools/extra.ts` and add it to `EXTRA_HANDLERS`.
4. Add a test in `plugin/test/tools.test.mjs` and run `npm --prefix plugin test`. It runs the built plugin against a mock Figma.
5. Build both, restart the server, reopen the plugin, then run `npm run smoke`.

Rules of thumb:

- Return small objects (`id`, `name`, `type`, bounds). Agents chain on `id`.
- Use async APIs (`getNodeByIdAsync`, `setFillStyleIdAsync` and so on): the plugin runs with dynamic page loading.
- Load fonts before changing text (`loadFontsOf` helper).
- Wrap new layers in `buildLayer`, so a failed call removes them.
- Never put nodes on `figma.currentPage` by accident: always append to an explicit parent.
