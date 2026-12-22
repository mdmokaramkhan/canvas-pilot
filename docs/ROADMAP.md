# Roadmap

Canvas Pilot is step one of a design-to-code pipeline run by agents.

```
 Phase 1  Canvas Pilot (this repo)        agents read and build in Figma: tokens, components, screens
 Phase 2  Design spec export              screens and components → structured, versioned spec (JSON)
 Phase 3  Agent workspace                 one place where design, spec and code agents share context
 Phase 4  Code agents                     spec → app code (Flutter / React), checked against the design
```

## Phase 1: Figma bridge ✅

- [x] MCP server with Streamable HTTP and stdio
- [x] Plugin with per-file routing and an activity log
- [x] 75 tools: read, create, style, tokens, layout, components, prototype, pages, images, export
- [x] `export-node` so agents can see what they built
- [x] `batch` for speed
- [ ] Published npm package (`npx canvas-pilot-server`)
- [x] Automated tests against a mock Figma API (core tools; extend `plugin/test/` as tools change)

## Phase 2: Design spec export

Goal: a coding agent should never have to guess from pixels.

- [ ] `export-spec` tool: for a frame or component set, emit a JSON tree with layout (auto layout, sizing, padding, gaps), text (style names), colours (variable names), component instances and their properties, and assets.
- [ ] Token export: variables and styles → JSON (W3C design-token format) for the codebase.
- [ ] Component inventory: every component set with variants and properties, mapped to code component names.
- [ ] Stable ids and change detection, so agents only rebuild what changed.

## Phase 3: Agent workspace

- [ ] A project config that links a Figma file, the spec folder and the code repository.
- [ ] Roles: **design agent** (builds in Figma), **spec agent** (exports and validates), **code agent** (implements).
- [ ] Shared context: tokens, component map, screen list, open tasks.
- [ ] Review loop: `export-node` screenshots next to app screenshots for visual diffing.

## Phase 4: Code agents

- [ ] Generators for Flutter and React that consume the spec plus component map.
- [ ] Visual checks: render the app screen and compare it with the Figma export.
- [ ] Pull-request flow: each screen becomes a reviewable change.
