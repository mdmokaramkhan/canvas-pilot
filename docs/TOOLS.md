# Tool reference

Canvas Pilot exposes **76 MCP tools**. Every node is addressed by its Figma id (for example `12:345`; ids inside instances look like `I12:345;67:89`). Colours are 8-digit RGBA hex such as `#FB5824FF`.

Tips: `get-outline` and `find-nodes` give you ids. `export-node` lets the agent see its own result. `batch` runs many steps in one round trip.

## Session and files

Pick which open Figma file a session works on.

| Tool | What it does | Inputs |
|---|---|---|
| `list-files` | List the Figma files that have the Canvas Pilot plugin open, and which one this session targets. | — |
| `select-file` | Choose the Figma file this session sends commands to (by file name, part of it, or the id from list-files). Pass an empty string to clear. | **file** |
| `get-file-info` | The connected file's name, key and current page. | — |

## Read and inspect

Look at the document without changing it.

| Tool | What it does | Inputs |
|---|---|---|
| `get-outline` | Fast outline: pages (no pageId), or a page/node's children to a depth, with ids, names, types and bounds. | pageId, nodeId, depth |
| `get-pages` | Every page with its top-level layers, fully serialized (slow on big files; prefer get-outline). | — |
| `get-node-info` | Every property of one layer, with its children's ids and names. | **id** |
| `find-nodes` | Find layers by name, part of a name, type or text under a page/node. | rootId, name, nameContains, type, textContains, topLevelOnly, limit |
| `get-selection` | The layers the user has selected right now. | — |
| `get-all-components` | List every local component in the file (can be slow on big files; prefer find-nodes). | — |
| `get-component-set` | A component set's variants (ids, names) and property definitions; works on a variant too. | **id** |
| `get-styles` | List local text, paint, effect and grid styles (ids and names). | kind, nameContains |
| `get-variables` | List local variables (id, name, collection, type), optionally filtered. | collection, nameContains, limit |

## Review and export

Show results to the user and to the agent.

| Tool | What it does | Inputs |
|---|---|---|
| `export-node` | Export a layer as PNG/JPG/SVG/PDF to a file on this machine; PNG/JPG also come back as an image so you can look at it. | **id**, format, scale, maxSize, path, returnImage |
| `select-and-zoom` | Select layers in Figma, switch to their page and zoom to them so the user can see them. | **ids**, zoom |
| `set-current-page` | Switch the page shown in Figma. | **id** |
| `set-thumbnail` | Use a top-level frame as the file's cover thumbnail. | **id** |

## Create

Make new layers.

| Tool | What it does | Inputs |
|---|---|---|
| `create-frame` | Create a frame (a screen, card or container) at x/y with a size, inside an optional parent. | **x**, **y**, **width**, **height**, name, parentId |
| `create-rectangle` | Create a rectangle at x/y with a size, inside an optional parent. | **x**, **y**, **width**, **height**, name, parentId |
| `create-ellipse` | Create an ellipse/circle (arcs and donuts supported). | parentId, x, y, name, **width**, **height**, color, arcStart, arcEnd … |
| `create-line` | Create a line. | parentId, x, y, name, **length**, rotation, color, weight, dash |
| `create-text` | Create a text layer (font family, weight, size and RGBA colour). | **x**, **y**, **text**, fontSize, fontName, fontWeight, fontColor, name, parentId |
| `create-svg` | Create editable vectors from SVG markup. | parentId, x, y, name, **svg**, width, height |
| `create-image` | Create a rectangle filled with an image downloaded from a URL (upload-image takes a local file). | name, parentId, x, y, width, height, **url** |
| `upload-image` | Place a local image file (PNG/JPG/GIF/WebP) as a new rectangle, or into an existing node's fill (targetId). | **path**, parentId, x, y, name, width, height, targetId, scaleMode … |
| `create-instance` | Place an instance of a component (variant) id into a parent at x/y. | **componentId**, name, parentId, x, y |
| `create-page` | Create a new page, optionally at a position in the page list. | **name**, index |
| `create-section` | Create a canvas section. Move frames into it with set-parent-id; colour it with set-fill-color or set-gradient-fill. | **name**, **x**, **y**, **width**, **height**, parentId |
| `clone-node` | Duplicate a layer. The copy goes next to the original, or into parentId at x/y/index. | **id**, parentId, x, y, index, name |

## Text

| Tool | What it does | Inputs |
|---|---|---|
| `set-text` | Replace the characters of a text layer (fonts are loaded for you). | **id**, **text** |
| `set-text-style` | Change a text layer's font, size, line height, spacing, alignment, case, auto-resize or colour. | **id**, fontFamily, fontStyle, fontWeight, fontSize, lineHeight, letterSpacing, textAlignHorizontal, textAlignVertical … |

## Styles and design tokens

Link layers to your design system.

| Tool | What it does | Inputs |
|---|---|---|
| `apply-style` | Apply a local text/fill/stroke/effect/grid style by id or exact name. | **id**, **kind**, styleId, styleName |
| `bind-variable` | Bind (or unbind) a variable to a field: fills/strokes colour, size, radius, spacing, padding, opacity, font size… | **id**, **field**, variableId, variableName, collection, paintIndex, unbind |

## Appearance

| Tool | What it does | Inputs |
|---|---|---|
| `set-fill-color` | Replace a layer's fills with one solid RGBA colour (see set-fills for gradients and images). | **id**, **color** |
| `set-fills` | Replace all fills: solid, linear/radial gradient or image hash with scale mode; [] clears. | **id**, **fills** |
| `set-gradient-fill` | Fill a node with a linear or radial gradient. | **id**, type, angle, **stops** |
| `set-image-fill` | Put base64 image bytes into a node's fill (upload-image is usually easier). | **id**, **imageBase64**, scaleMode |
| `set-stroke-color` | Set a single solid stroke colour (see set-stroke for weight, dashes and sides). | **id**, **color** |
| `set-stroke` | Stroke colour, weight, alignment, dashes, caps/joins and per-side weights (remove: true clears). | **id**, color, weight, align, dash, cap, join, top, right … |
| `set-corner-radius` | Set the corner radius, or each corner separately. | **id**, **cornerRadius**, topLeftRadius, topRightRadius, bottomLeftRadius, bottomRightRadius |
| `set-effects` | Set a node's effects (drop/inner shadows, layer/background blur). | **id**, **effects** |
| `set-opacity` | Set a layer's opacity (0–1). | **id**, **opacity** |
| `set-blend-mode` | Set a layer's blend mode. | **id**, **mode** |
| `set-visible` | Show or hide a layer. | **id**, **visible** |
| `set-locked` | Lock or unlock a layer. | **id**, **locked** |

## Layout and position

| Tool | What it does | Inputs |
|---|---|---|
| `move-node` | Set a layer's x and y inside its parent. | **id**, **x**, **y** |
| `resize-node` | Set a layer's width and height (children are not scaled; see scale-node). | **id**, **width**, **height** |
| `scale-node` | Scale a node and its contents proportionally (like Figma's K scale tool). | **id**, **scale** |
| `rotate-node` | Set a node's rotation in degrees (Figma's rotation field), keeping its centre in place by default. | **id**, **angle**, aroundCenter |
| `set-layout` | Turn auto layout on/off and set direction, wrap, gap, padding, alignment and clipping. | **id**, **mode**, wrap, clip, itemSpacing, primaryAxisAlignItems, counterAxisAlignItems, paddingLeft, paddingRight … |
| `set-layout-sizing` | Auto-layout child sizing (fixed/hug/fill), min/max sizes, absolute positioning, grow, stretch. | **id**, horizontal, vertical, minWidth, maxWidth, minHeight, maxHeight, positioning, grow … |
| `set-constraints` | Set horizontal/vertical constraints. | **id**, horizontal, vertical |
| `reorder-node` | Move a layer to the front/back, one step, or to an index in its parent. | **id**, to, index |
| `set-parent-id` | Move a layer into another parent (frame, group, section or page); it goes on top. | **id**, **parentId** |
| `rename-node` | Rename a node or a page. Pass expectedName to rename only if the current name matches. | **id**, **name**, expectedName |

## Structure and shapes

| Tool | What it does | Inputs |
|---|---|---|
| `group-nodes` | Group layers that share a parent. | **ids**, name |
| `ungroup` | Ungroup a group. | **id** |
| `set-mask` | Make a layer a mask (or not). | **id**, **isMask** |
| `boolean-op` | Union, subtract, intersect or exclude shapes. | **ids**, **op**, name |
| `flatten` | Flatten layers into one vector. | **ids**, name |
| `delete-node` | Delete a layer or a page. | **id** |

## Components and instances

| Tool | What it does | Inputs |
|---|---|---|
| `create-component` | Create a component, or turn an existing frame into one. | **name**, parentId |
| `combine-as-variants` | Combine components into a component set (variants). Component names like 'Active=1' become the variant property. | **ids**, **name**, parentId |
| `add-component-property` | Add a text, boolean, instance-swap or variant property to a component or set. | **componentId**, **name**, **type**, **defaultValue** |
| `edit-component-property` | Rename a component property or change its default value. | **componentId**, **name**, **type**, **defaultValue**, preferredValues |
| `delete-component-property` | Remove a property from a component or component set. | **componentId**, **name** |
| `set-node-component-property-references` | Link a layer inside a component to a component property (e.g. its text to a TEXT property). | **id**, **componentPropertyReferences** |
| `set-instance-properties` | Set an instance's variant and component properties (text, boolean, instance swap). | **instanceId**, **properties** |
| `swap-component` | Swap an instance to another component/variant. | **id**, **componentId** |
| `reset-overrides` | Reset an instance's overrides. | **id** |
| `detach-instance` | Detach an instance into a frame. | **id** |

## Pages

| Tool | What it does | Inputs |
|---|---|---|
| `reorder-page` | Move a page to a position in the page list. | **id**, **index** |

## Prototype

| Tool | What it does | Inputs |
|---|---|---|
| `add-prototype-link` | Add a prototype interaction (click to navigate) between two nodes. | **nodeId**, **destinationId**, trigger, timeout, replace, navigation, transition, duration |
| `remove-reactions` | Remove prototype interactions from a layer (optionally its children). | **id**, recursive |
| `set-flow-start` | Add or remove a prototype flow starting point on the frame's page. | **nodeId**, name, remove |

## Speed

| Tool | What it does | Inputs |
|---|---|---|
| `batch` | Run many tool commands in one round trip inside Figma, in order. Use "$N.path" (e.g. "$0.id") to reuse an earlier result. | **operations**, stopOnError |
| `run-script` | Run JavaScript inside Figma with the full plugin API (async function body; `figma`, `args`, `log` in scope; return a JSON-able value). `figma.closePlugin` is blocked; `args.command` becomes `figma.command`. | code, file, args, timeoutMs |

**Bold** inputs are required.

## Batch example

```json
{
  "operations": [
    { "command": "create-frame",  "args": { "x": 0, "y": 0, "width": 390, "height": 844, "name": "Login" } },
    { "command": "create-text",   "args": { "parentId": "$0.id", "x": 24, "y": 120, "text": "Welcome back", "fontSize": 28, "fontName": "Inter", "fontWeight": 700 } },
    { "command": "apply-style",   "args": { "id": "$1.id", "kind": "text", "styleName": "Heading/H1" } },
    { "command": "bind-variable", "args": { "id": "$0.id", "field": "fills", "variableName": "bg/canvas" } }
  ]
}
```

`"$0.id"` is replaced with the `id` returned by operation 0.
