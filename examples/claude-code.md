# Claude Code

```bash
claude mcp add --transport http canvas-pilot http://localhost:38450/mcp
```

Or in `.mcp.json` at your project root:

```json
{ "mcpServers": { "canvas-pilot": { "type": "http", "url": "http://localhost:38450/mcp" } } }
```
