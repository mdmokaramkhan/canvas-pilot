# Changelog

## Unreleased

- The plugin's **This session** stats count every command; they used to stop at 300, the length of the activity list. Clearing the list no longer resets them.
- After its first run in a file, the plugin adds a **Canvas Pilot** button to the right panel (nothing selected), so opening it again takes one click.
- Failed tool calls are logged to `server/logs/failures.log`, one JSON object per line, including failed steps inside a `batch`.
- Fixed values of `0` and `false` being ignored: spacing, padding and `wrap: false` in `set-layout`, single corners in `set-corner-radius`, `weight` in `create-line`, and `false` defaults for boolean component properties.
- Tools that create layers no longer leave a stray layer behind when they fail. `create-image` now reports a missing parent instead of using the current page.
- The plugin's core tools are tested against a mock Figma (`npm --prefix plugin test`).
- New tool `run-script`: runs JavaScript inside Figma with the full plugin API (`figma`, `args`, `log` in scope), from inline `code` or a local `file`; `args.command` is exposed as `figma.command`, `figma.closePlugin` is blocked so the plugin stays connected, timeout up to 15 min (default 2 min). Returns the script's JSON result and its logs.

## 1.0.0

First release of Canvas Pilot.

- MCP server (Streamable HTTP and stdio) and Figma plugin.
- One MCP server per session; idle sessions close automatically.
- Plugin windows register their file; commands go to exactly one file, and `select-file` is required when several are open.
- 75 tools: read and inspect, create, text, styles and variables, appearance, layout, structure and shapes, components and instances, pages, prototype, images, export, batch.
- `export-node` writes PNG/JPG/SVG/PDF and returns images to the agent.
- `upload-image` places local files without a web server.
- Plugin window in a soft notebook style: robot avatar with live status, Home / Activity views, command search and a Failed filter, pastel boards for Connection, This file, This session and Recent activity, light and dark themes.
