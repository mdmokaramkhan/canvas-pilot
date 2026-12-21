# Changelog

## Unreleased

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
