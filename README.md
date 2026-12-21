<div align="center">

<img src="docs/assets/banner.svg" alt="Canvas Pilot: AI agents building in Figma" width="100%" />

<br /><br />

<img src="docs/assets/logo.svg" width="64" alt="Canvas Pilot robot" />

# Canvas Pilot

**Your friendly design robot for Figma 🤖**<br />
<sub>An MCP server and Figma plugin that let AI agents read, build and polish your designs, using your own components and tokens.</sub>

<br />

<a href="docs/GUIDE.md"><img alt="Guide" src="https://img.shields.io/badge/📘%20Guide-start%20here-FBE7EF?style=for-the-badge&labelColor=FFFFFF" /></a>
<a href="docs/TOOLS.md"><img alt="Tools" src="https://img.shields.io/badge/🧰%20Tools-75-E7EEFE?style=for-the-badge&labelColor=FFFFFF" /></a>
<a href="docs/ROADMAP.md"><img alt="Roadmap" src="https://img.shields.io/badge/🗺️%20Roadmap-design%20→%20code-E6F6DD?style=for-the-badge&labelColor=FFFFFF" /></a>

<img alt="MCP" src="https://img.shields.io/badge/MCP-HTTP%20·%20stdio-EFEFF1?style=flat-square" />
<img alt="Figma" src="https://img.shields.io/badge/Figma-plugin-EFEFF1?style=flat-square&logo=figma&logoColor=F24E1E" />
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-EFEFF1?style=flat-square&logo=typescript&logoColor=3178C6" />
<img alt="Node" src="https://img.shields.io/badge/Node-20+-EFEFF1?style=flat-square&logo=node.js&logoColor=339933" />
<img alt="License" src="https://img.shields.io/badge/license-Apache%202.0-EFEFF1?style=flat-square" />

<sub>Works with <b>Claude Code</b> · <b>Cursor</b> · <b>Claude Desktop</b> · any MCP client</sub>

</div>

<br />

## 🌸 What it does

> Design tools were built for hands. **Canvas Pilot gives your agent the controls**, and lets you watch.

Your agent calls tools such as `create-frame`, `create-instance`, `bind-variable` or `export-node`. The Canvas Pilot plugin carries them out live in the open Figma file, then sends back ids, data and **a picture of the result**, so the agent can check its own work.

<table>
<tr>
<td width="33%" valign="top">

<sub>🩷 <code>Design</code></sub>
### Builds like a designer 🎨
Frames, text, shapes, SVG, images, auto layout, effects, gradients, masks and boolean operations. All **75 tools** are in the [tool reference](docs/TOOLS.md).

</td>
<td width="33%" valign="top">

<sub>💙 <code>Tokens</code></sub>
### Speaks your design system 🧩
Places **component instances**, swaps variants, applies **text, paint and effect styles**, and binds fills, sizes and spacing to **variables**.

</td>
<td width="33%" valign="top">

<sub>💚 <code>Review</code></sub>
### Sees its own work 👀
`export-node` returns a PNG to the agent and saves PNG/JPG/SVG/PDF to disk. `select-and-zoom` shows you the result in Figma.

</td>
</tr>
<tr>
<td valign="top">

<sub>🤍 <code>Safety</code></sub>
### Safe with many files 🛡️
Each plugin window registers its file. With several files open, nothing runs until the session calls `select-file`.

</td>
<td valign="top">

<sub>💛 <code>Speed</code></sub>
### Fast by design ⚡
`batch` runs up to 500 steps in one round trip, with `"$0.id"` references between steps. Many agents can work at once, one session each.

</td>
<td valign="top">

<sub>💜 <code>Privacy</code></sub>
### Local and private 🔒
The server runs on your machine and the plugin only talks to `localhost`. No cloud, no keys, no uploads.

</td>
</tr>
</table>

<br />

## 🤖 Meet the plugin

A calm little window that sits next to your canvas: a robot that's awake when the server is up, happy while it works, and sleepy when it's offline.

<table>
<tr>
<td align="center" width="25%"><img src="docs/assets/plugin-home.png" alt="Home: connection, this file and session stats" /><br /><sub><b>Home</b> · connection and file</sub></td>
<td align="center" width="25%"><img src="docs/assets/plugin-activity.png" alt="Activity: every command with status and time" /><br /><sub><b>Activity</b> · search and filter</sub></td>
<td align="center" width="25%"><img src="docs/assets/plugin-offline.png" alt="Offline state with start instructions" /><br /><sub><b>Offline</b> · tells you what to run</sub></td>
<td align="center" width="25%"><img src="docs/assets/plugin-dark.png" alt="Dark theme" /><br /><sub><b>Dark</b> · follows Figma</sub></td>
</tr>
</table>

| Board | Shows |
|---|---|
| 🩷 **Connection** | Live or offline, the MCP endpoint, one-click **Copy MCP config** |
| 💙 **This file** | The file and page your agent is working on |
| 💚 **This session** | Commands, failures and average time |
| 🤍 **Recent activity** | Each command with ✓ Done / Failed / Running and its error, if any |

<br />

## 🧭 How it works

```mermaid
flowchart LR
    A["🤖 AI agent"] -- "MCP · HTTP or stdio" --> S["🛰️ Canvas Pilot server · :38450"]
    S -- "socket · one file per session" --> P["🧩 Canvas Pilot plugin"]
    P -- "Figma Plugin API" --> F["🎨 Your Figma file"]
    F -. "ids · data · PNG previews" .-> A
```

<br />

## 🚀 Quick start

> 🧰 **You need** Node.js 20+ and the Figma **desktop** app.

| Step | Do this |
|:-:|---|
| **1** 📦 | Install and build: `npm run setup` |
| **2** 🛰️ | Start the server and leave it running: `npm start` |
| **3** 🧩 | Figma → **Plugins → Development → Import plugin from manifest…** → `plugin/manifest.json` |
| **4** 🤖 | Open your file → **Plugins → Development → Canvas Pilot** → wait for 🟢 **Live** |
| **5** 🔌 | Connect your agent (the plugin's **Copy MCP config** button copies this config) |
| **6** 💬 | Ask: *"List the pages in my Figma file, then export the cover so you can see it."* |

```json
{ "mcpServers": { "canvas-pilot": { "type": "http", "url": "http://localhost:38450/mcp" } } }
```

<details>
<summary>⚡ <b>Claude Code</b>: one command</summary>

```bash
claude mcp add --transport http canvas-pilot http://localhost:38450/mcp
```
</details>

<details>
<summary>🖱️ <b>Cursor</b>: <code>.cursor/mcp.json</code></summary>

```json
{ "mcpServers": { "canvas-pilot": { "url": "http://localhost:38450/mcp" } } }
```
</details>

<details>
<summary>🖥️ <b>Claude Desktop</b> and other stdio clients</summary>

```json
{
  "mcpServers": {
    "canvas-pilot": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/canvas-pilot/server/dist/index.js"],
      "env": { "TRANSPORT": "stdio" }
    }
  }
}
```
</details>

📘 Full walkthrough, multi-file setup and troubleshooting: **[docs/GUIDE.md](docs/GUIDE.md)**

<br />

## 🧰 The toolbox

| | Board | Tools |
|:-:|---|---|
| 🔎 | **Read** | `get-outline` · `find-nodes` · `get-node-info` · `get-selection` · `get-styles` · `get-variables` · `get-component-set` · `get-all-components` · `get-pages` |
| 👀 | **Review** | `export-node` · `select-and-zoom` · `set-current-page` · `set-thumbnail` |
| ✏️ | **Create** | `create-frame` · `create-rectangle` · `create-ellipse` · `create-line` · `create-text` · `create-svg` · `create-image` · `upload-image` · `create-instance` · `create-page` · `create-section` · `clone-node` |
| 🔤 | **Text** | `set-text` · `set-text-style` |
| 🎯 | **Tokens** | `apply-style` · `bind-variable` |
| 🎨 | **Look** | `set-fills` · `set-fill-color` · `set-gradient-fill` · `set-image-fill` · `set-stroke` · `set-stroke-color` · `set-corner-radius` · `set-effects` · `set-opacity` · `set-blend-mode` · `set-visible` · `set-locked` |
| 📐 | **Layout** | `set-layout` · `set-layout-sizing` · `set-constraints` · `move-node` · `resize-node` · `scale-node` · `rotate-node` · `reorder-node` · `set-parent-id` · `rename-node` |
| 🧱 | **Structure** | `group-nodes` · `ungroup` · `set-mask` · `boolean-op` · `flatten` · `delete-node` |
| 🧩 | **Components** | `create-component` · `combine-as-variants` · `add-component-property` · `edit-component-property` · `delete-component-property` · `set-node-component-property-references` · `set-instance-properties` · `swap-component` · `reset-overrides` · `detach-instance` |
| ▶️ | **Prototype** | `add-prototype-link` · `remove-reactions` · `set-flow-start` |
| 🗂️ | **Files** | `list-files` · `select-file` · `get-file-info` · `reorder-page` |
| ⚡ | **Speed** | `batch` |

Inputs, descriptions and a batch example: **[docs/TOOLS.md](docs/TOOLS.md)**

<br />

## 💬 Prompts to try

| | Ask your agent |
|:-:|---|
| 🧭 | *"Outline the **Screens** page two levels deep and tell me which frames don't use our components."* |
| 🧩 | *"Build a 390×844 **Profile** screen from our components, bind the background to `bg/canvas`, then show me."* |
| 🔤 | *"Change every text layer that says 'Sign in' to 'Log in' and apply `Heading/H1` to page titles."* |
| 🖼️ | *"Export all frames named 'Store · 0x' at 0.5× and check that no text overlaps."* |
| 📦 | *"Wrap the final slides in a section called **Final**, sort them by name and zoom to it."* |

<br />

## 🗂️ Inside the repo

```text
canvas-pilot/
├── 🛰️ server/           MCP server · TypeScript · Express + Socket.IO · MCP SDK
│   └── src/
│       ├── tools/              one file per tool, plus extra.ts and session.ts
│       ├── shared/types/       zod schemas, shared with the plugin
│       ├── socket-manager.ts   plugin windows and routing by file
│       └── task-manager.ts     task queue, timeouts, per-session targets
├── 🤖 plugin/           Figma plugin
│   ├── main/                   tool implementations (runs in Figma)
│   └── ui/                     the plugin window (React · robot.tsx)
├── 🧪 scripts/          smoke test
├── 🔌 examples/         client configs
└── 📚 docs/             guide · tools · architecture · roadmap
```

| Command | What it does |
|---|---|
| `npm run setup` | 📦 Install and build server and plugin |
| `npm start` | 🛰️ Start the server on `:38450` |
| `npm run build` | 🔨 Build both |
| `npm run smoke` | 🧪 Check the server and the connected file (read-only) |
| `npm run start:stdio` | 🔌 Start in stdio mode |

<details>
<summary>⚙️ <b>Configuration</b> (<code>server/.env</code>)</summary>

| Variable | Default | Meaning |
|---|---|---|
| `TRANSPORT` | `streamable-http` | `streamable-http` or `stdio` |
| `CANVAS_PILOT_PORT` | `38450` | MCP endpoint and plugin socket port |
| `CANVAS_PILOT_TIMEOUT_MS` | `30000` | Time limit per command (`export-node` and `batch` get 120 s) |
| `CANVAS_PILOT_SESSION_IDLE_MS` | `1800000` | Close idle MCP sessions after this long |

</details>

<br />

## 🗺️ Roadmap

| | Phase | |
|:-:|---|---|
| ✅ | **1 · Canvas Pilot** | Agents read and build in Figma |
| ⏳ | **2 · Design spec export** | Screens and components → structured JSON spec and tokens |
| ⏳ | **3 · Agent workspace** | Design, spec and code agents share one context |
| ⏳ | **4 · Code agents** | Spec → app code, checked against the design |

More in **[docs/ROADMAP.md](docs/ROADMAP.md)** · How it's built: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

<br />

<div align="center">

<img src="docs/assets/logo.svg" width="40" alt="" />

**Canvas Pilot** · made for designers who ship with agents 🤖

<sub>Apache 2.0 · <a href="LICENSE">LICENSE</a> · <a href="NOTICE">NOTICE</a></sub>

</div>
