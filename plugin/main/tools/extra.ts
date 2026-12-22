// Extended tool set: read/review, text & styles, variables, layer appearance, structure, pages, images.
// Every handler takes the tool's args and returns a ToolResult. Registered in main.ts (HANDLERS).
import { ToolResult } from "./tool-result";
import { convertToRGBA } from "utils/color-conversion";
import { getFontStyle } from "utils/get-font-style";
import { buildLayer, getParent } from "utils/build-layer";

const ok = (content: any): ToolResult => ({ isError: false, content });
const fail = (content: any): ToolResult => ({ isError: true, content });
const rgba = (hex: string) => { const c = convertToRGBA(hex as any); return { r: c.r, g: c.g, b: c.b, a: c.a ?? 1 }; };
const solid = (hex: string): SolidPaint => { const c = rgba(hex); return { type: "SOLID", color: { r: c.r, g: c.g, b: c.b }, opacity: c.a }; };
async function node(id: string): Promise<any> { const n = await figma.getNodeByIdAsync(id); if (!n) throw new Error(`Node not found: ${id}`); return n; }
const pageOf = (n: BaseNode | null): PageNode | null => { while (n && n.type !== "PAGE") n = n.parent; return n as PageNode | null; };
const brief = (n: any) => {
    const o: any = { id: n.id, name: n.name, type: n.type };
    if ("x" in n) { o.x = Math.round(n.x); o.y = Math.round(n.y); o.width = Math.round(n.width); o.height = Math.round(n.height); }
    if (n.type === "TEXT") o.text = String(n.characters).slice(0, 80);
    if ("children" in n) o.childCount = n.children.length;
    if (n.visible === false) o.visible = false;
    return o;
};
function gradientTransform(angle = 0): Transform {
    const r = angle * Math.PI / 180, cos = Math.cos(r), sin = Math.sin(r);
    return [[cos, sin, 0.5 - 0.5 * cos - 0.5 * sin], [-sin, cos, 0.5 + 0.5 * sin - 0.5 * cos]];
}
function paintFrom(p: any): Paint {
    if (p.type === "SOLID") { const s: any = solid(p.color || "#000000FF"); if (p.opacity !== undefined) s.opacity = p.opacity; if (p.visible === false) s.visible = false; return s; }
    if (p.type === "IMAGE") return { type: "IMAGE", imageHash: p.imageHash, scaleMode: p.scaleMode || "FILL", ...(p.opacity !== undefined ? { opacity: p.opacity } : {}) } as ImagePaint;
    const stops = (p.stops || []).map((s: any) => ({ position: s.position, color: rgba(s.color) }));
    return { type: p.type, gradientTransform: p.type === "GRADIENT_RADIAL" ? [[1, 0, 0], [0, 1, 0]] : gradientTransform(p.angle || 0), gradientStops: stops, ...(p.opacity !== undefined ? { opacity: p.opacity } : {}) } as GradientPaint;
}
async function place(n: SceneNode, a: any) {
    if (a.parentId) (await getParent(a.parentId)).appendChild(n);
    if (a.x !== undefined) n.x = a.x; if (a.y !== undefined) n.y = a.y; if (a.name) n.name = a.name;
}
async function loadFontsOf(t: TextNode) {
    const len = t.characters.length;
    const fonts = len ? t.getRangeAllFontNames(0, len) : [t.fontName as FontName];
    for (const f of fonts) if (f && (f as any) !== figma.mixed) await figma.loadFontAsync(f);
}

// ---------------- read / review ----------------
async function getOutline(a: any) {
    if (!a.pageId && !a.nodeId) return ok({ file: figma.root.name, currentPage: figma.currentPage.id, pages: figma.root.children.map(p => ({ id: p.id, name: p.name })) });
    const root: any = await node(a.nodeId || a.pageId);
    if (root.type === "PAGE") await root.loadAsync();
    const depth = a.depth || 1;
    const walk = (n: any, d: number): any => { const o = brief(n); if ("children" in n && d < depth) o.children = n.children.map((c: any) => walk(c, d + 1)); return o; };
    return ok({ ...brief(root), children: (root.children || []).map((c: any) => walk(c, 1)) });
}
async function findNodes(a: any) {
    const root: any = a.rootId ? await node(a.rootId) : figma.currentPage;
    if (root.type === "PAGE") await root.loadAsync();
    const types = a.type ? (Array.isArray(a.type) ? a.type : [a.type]) : null;
    const nc = a.nameContains?.toLowerCase(), tc = a.textContains?.toLowerCase();
    const test = (n: any) => (!types || types.includes(n.type)) && (!a.name || n.name === a.name) && (!nc || n.name.toLowerCase().includes(nc))
        && (!tc || (n.type === "TEXT" && String(n.characters).toLowerCase().includes(tc)));
    const pool: any[] = a.topLevelOnly ? (root.children || []) : root.findAll(test);
    const found = (a.topLevelOnly ? pool.filter(test) : pool).slice(0, a.limit || 50);
    return ok({ count: found.length, nodes: found.map(brief) });
}
async function getStyles(a: any) {
    const k = a.kind || "all", nc = a.nameContains?.toLowerCase();
    const f = (l: any[]) => l.filter(s => !nc || s.name.toLowerCase().includes(nc)).map(s => ({ id: s.id, name: s.name, ...(s.fontName ? { font: s.fontName, size: s.fontSize } : {}) }));
    const o: any = {};
    if (k === "all" || k === "text") o.text = f(await figma.getLocalTextStylesAsync());
    if (k === "all" || k === "paint") o.paint = f(await figma.getLocalPaintStylesAsync());
    if (k === "all" || k === "effect") o.effect = f(await figma.getLocalEffectStylesAsync());
    if (k === "all" || k === "grid") o.grid = f(await figma.getLocalGridStylesAsync());
    return ok(o);
}
async function getVariables(a: any) {
    const cols = await figma.variables.getLocalVariableCollectionsAsync();
    const byId: any = {}; cols.forEach(c => byId[c.id] = c);
    const nc = a.nameContains?.toLowerCase();
    const vars = (await figma.variables.getLocalVariablesAsync()).filter(v => (!a.collection || byId[v.variableCollectionId]?.name === a.collection) && (!nc || v.name.toLowerCase().includes(nc)));
    return ok({ collections: cols.map(c => ({ id: c.id, name: c.name, modes: c.modes.map(m => m.name), count: c.variableIds.length })), variables: vars.slice(0, a.limit || 300).map(v => ({ id: v.id, name: v.name, collection: byId[v.variableCollectionId]?.name, type: v.resolvedType })), total: vars.length });
}
async function getComponentSet(a: any) {
    let n: any = await node(a.id);
    if (n.type === "COMPONENT" && n.parent?.type === "COMPONENT_SET") n = n.parent;
    if (n.type !== "COMPONENT_SET" && n.type !== "COMPONENT") return fail(`${n.type} is not a component or set`);
    let defs: any = {}; try { defs = n.componentPropertyDefinitions; } catch (e) { }
    const props = Object.fromEntries(Object.entries(defs).map(([k, v]: any) => [k, { type: v.type, default: v.defaultValue, options: v.variantOptions }]));
    return ok({ id: n.id, name: n.name, type: n.type, page: pageOf(n)?.name, properties: props, variants: n.type === "COMPONENT_SET" ? n.children.map((c: any) => ({ id: c.id, name: c.name, width: Math.round(c.width), height: Math.round(c.height) })) : [] });
}
async function exportNode(a: any) {
    const n: any = await node(a.id); const format = a.format || "PNG";
    if (format === "SVG") { const svg = await n.exportAsync({ format: "SVG_STRING" }); return ok({ format, name: n.name, svg, width: n.width, height: n.height }); }
    const settings: any = { format };
    if (format !== "PDF") settings.constraint = a.maxSize ? { type: n.width >= n.height ? "WIDTH" : "HEIGHT", value: a.maxSize } : { type: "SCALE", value: a.scale || 1 };
    const bytes = await n.exportAsync(settings);
    return ok({ format, name: n.name, width: Math.round(n.width), height: Math.round(n.height), base64: figma.base64Encode(bytes) });
}
async function getFileInfo() { return ok({ fileName: figma.root.name, fileKey: (figma as any).fileKey ?? null, currentPage: { id: figma.currentPage.id, name: figma.currentPage.name } }); }

// ---------------- text, styles, variables ----------------
async function setText(a: any) {
    const t: any = await node(a.id); if (t.type !== "TEXT") return fail("Not a text layer");
    await loadFontsOf(t); t.characters = a.text; return ok(brief(t));
}
async function setTextStyle(a: any) {
    const t: any = await node(a.id); if (t.type !== "TEXT") return fail("Not a text layer");
    await loadFontsOf(t);
    if (a.fontFamily || a.fontStyle || a.fontWeight) {
        const cur = t.fontName === figma.mixed ? { family: "Inter", style: "Regular" } : t.fontName;
        const f = { family: a.fontFamily || cur.family, style: a.fontStyle || (a.fontWeight ? getFontStyle(a.fontWeight) : cur.style) };
        await figma.loadFontAsync(f); t.fontName = f;
    }
    if (a.fontSize !== undefined) t.fontSize = a.fontSize;
    if (a.lineHeight !== undefined) t.lineHeight = a.lineHeight === "AUTO" ? { unit: "AUTO" } : typeof a.lineHeight === "number" ? { unit: "PIXELS", value: a.lineHeight } : { unit: "PERCENT", value: a.lineHeight.percent };
    if (a.letterSpacing !== undefined) t.letterSpacing = typeof a.letterSpacing === "number" ? { unit: "PIXELS", value: a.letterSpacing } : { unit: "PERCENT", value: a.letterSpacing.percent };
    for (const k of ["textAlignHorizontal", "textAlignVertical", "textAutoResize", "textCase", "textDecoration"]) if (a[k] !== undefined) t[k] = a[k];
    if (a.width !== undefined) { if (t.textAutoResize === "WIDTH_AND_HEIGHT") t.textAutoResize = "HEIGHT"; t.resize(a.width, t.height); }
    if (a.color) t.fills = [solid(a.color)];
    return ok(brief(t));
}
async function findStyle(kind: string, id?: string, name?: string): Promise<any> {
    if (id) { const s = await figma.getStyleByIdAsync(id); if (s) return s; }
    const list: any[] = kind === "text" ? await figma.getLocalTextStylesAsync() : kind === "effect" ? await figma.getLocalEffectStylesAsync() : kind === "grid" ? await figma.getLocalGridStylesAsync() : await figma.getLocalPaintStylesAsync();
    const s = list.find(x => x.name === name); if (!s) throw new Error(`No local ${kind} style "${name || id}"`); return s;
}
async function applyStyle(a: any) {
    const n: any = await node(a.id); const s = await findStyle(a.kind, a.styleId, a.styleName);
    if (a.kind === "text") { if (n.type !== "TEXT") return fail("Not a text layer"); await loadFontsOf(n); await figma.loadFontAsync(s.fontName); await n.setTextStyleIdAsync(s.id); }
    else if (a.kind === "fill") await n.setFillStyleIdAsync(s.id);
    else if (a.kind === "stroke") await n.setStrokeStyleIdAsync(s.id);
    else if (a.kind === "effect") await n.setEffectStyleIdAsync(s.id);
    else await n.setGridStyleIdAsync(s.id);
    return ok({ id: n.id, style: s.name });
}
async function bindVariable(a: any) {
    const n: any = await node(a.id);
    let v: any = null;
    if (!a.unbind) {
        if (a.variableId) v = await figma.variables.getVariableByIdAsync(a.variableId);
        else {
            const cols = await figma.variables.getLocalVariableCollectionsAsync();
            const col = a.collection ? cols.find(c => c.name === a.collection) : null;
            v = (await figma.variables.getLocalVariablesAsync()).find(x => x.name === a.variableName && (!col || x.variableCollectionId === col.id));
        }
        if (!v) return fail(`Variable not found: ${a.variableName || a.variableId}`);
    }
    if (a.field === "fills" || a.field === "strokes") {
        const paints = [...(n[a.field] === figma.mixed ? [] : n[a.field])]; const i = a.paintIndex || 0;
        if (!paints[i] || paints[i].type !== "SOLID") paints[i] = solid("#000000FF");
        paints[i] = figma.variables.setBoundVariableForPaint(paints[i], "color", v);
        n[a.field] = paints;
    } else {
        if (n.type === "TEXT" && ["fontSize", "fontFamily", "fontStyle", "fontWeight", "lineHeight", "letterSpacing", "characters"].includes(a.field)) await loadFontsOf(n);
        n.setBoundVariable(a.field, v);
    }
    return ok({ id: n.id, field: a.field, variable: v ? v.name : null });
}

// ---------------- appearance & layout ----------------
const setProp = (k: string) => async (a: any) => { const n: any = await node(a.id); n[k] = a[k === "blendMode" ? "mode" : k]; return ok(brief(n)); };
async function setStroke(a: any) {
    const n: any = await node(a.id);
    if (a.remove) { n.strokes = []; return ok(brief(n)); }
    if (a.color) n.strokes = [solid(a.color)];
    if (a.weight !== undefined) n.strokeWeight = a.weight;
    if (a.align) n.strokeAlign = a.align; if (a.dash) n.dashPattern = a.dash; if (a.cap) n.strokeCap = a.cap; if (a.join) n.strokeJoin = a.join;
    for (const [k, f] of [["top", "strokeTopWeight"], ["right", "strokeRightWeight"], ["bottom", "strokeBottomWeight"], ["left", "strokeLeftWeight"]]) if (a[k] !== undefined) n[f] = a[k];
    return ok(brief(n));
}
async function setFills(a: any) { const n: any = await node(a.id); n.fills = a.fills.map(paintFrom); return ok({ id: n.id, fills: a.fills.length }); }
async function setLayoutSizing(a: any) {
    const n: any = await node(a.id);
    if (a.positioning) n.layoutPositioning = a.positioning;
    if (a.horizontal) n.layoutSizingHorizontal = a.horizontal; if (a.vertical) n.layoutSizingVertical = a.vertical;
    for (const k of ["minWidth", "maxWidth", "minHeight", "maxHeight"]) if (a[k] !== undefined) n[k] = a[k];
    if (a.grow !== undefined) n.layoutGrow = a.grow; if (a.alignSelf) n.layoutAlign = a.alignSelf;
    return ok(brief(n));
}
async function setConstraints(a: any) { const n: any = await node(a.id); n.constraints = { horizontal: a.horizontal || n.constraints.horizontal, vertical: a.vertical || n.constraints.vertical }; return ok({ id: n.id, constraints: n.constraints }); }
async function reorderNode(a: any) {
    const n: any = await node(a.id); const p = n.parent; const i = p.children.indexOf(n); const last = p.children.length - 1;
    const to = a.index !== undefined ? a.index : a.to === "front" ? last : a.to === "back" ? 0 : a.to === "forward" ? Math.min(last, i + 1) : a.to === "backward" ? Math.max(0, i - 1) : i;
    p.insertChild(to, n); return ok({ id: n.id, index: p.children.indexOf(n) });
}

// ---------------- structure, shapes, instances ----------------
async function nodes(ids: string[]) { return Promise.all(ids.map(node)); }
async function groupNodes(a: any) {
    const ns = await nodes(a.ids); const p = ns[0].parent;
    if (ns.some((n: any) => n.parent !== p)) return fail("All layers must share a parent");
    const g = figma.group(ns, p, Math.min(...ns.map((n: any) => p.children.indexOf(n)))); if (a.name) g.name = a.name; return ok(brief(g));
}
async function ungroup(a: any) { const n: any = await node(a.id); const kids = figma.ungroup(n); return ok(kids.map(brief)); }
async function setMask(a: any) { const n: any = await node(a.id); n.isMask = a.isMask; return ok(brief(n)); }
async function createEllipse(a: any) {
    return buildLayer(figma.createEllipse(), async e => {
        e.resize(a.width, a.height); if (a.color) e.fills = [solid(a.color)];
        if (a.arcStart !== undefined || a.arcEnd !== undefined || a.innerRadius !== undefined) e.arcData = { startingAngle: (a.arcStart || 0) * Math.PI / 180, endingAngle: (a.arcEnd ?? 360) * Math.PI / 180, innerRadius: a.innerRadius || 0 };
        await place(e, { name: "Ellipse", ...a }); return ok(brief(e));
    });
}
async function createLine(a: any) {
    return buildLayer(figma.createLine(), async l => {
        l.resize(a.length, 0); l.strokes = [solid(a.color || "#000000FF")]; l.strokeWeight = a.weight ?? 1;
        if (a.dash) l.dashPattern = a.dash; if (a.rotation) l.rotation = a.rotation; await place(l, { name: "Line", ...a }); return ok(brief(l));
    });
}
async function createSvg(a: any) {
    return buildLayer(figma.createNodeFromSvg(a.svg), async f => {
        await place(f, { name: "SVG", ...a });
        if (a.width && a.height) f.resize(a.width, a.height); else if (a.width) f.rescale(a.width / f.width);
        return ok(brief(f));
    });
}
async function booleanOp(a: any) {
    const ns = await nodes(a.ids); const p = ns[0].parent;
    const fn: any = { UNION: figma.union, SUBTRACT: figma.subtract, INTERSECT: figma.intersect, EXCLUDE: figma.exclude }[a.op as string];
    const b = fn.call(figma, ns, p); if (a.name) b.name = a.name; return ok(brief(b));
}
async function flatten(a: any) { const ns = await nodes(a.ids); const v = figma.flatten(ns, ns[0].parent); if (a.name) v.name = a.name; return ok(brief(v)); }
async function detachInstance(a: any) { const n: any = await node(a.id); if (n.type !== "INSTANCE") return fail("Not an instance"); return ok(brief(n.detachInstance())); }
async function swapComponent(a: any) { const n: any = await node(a.id); const c: any = await node(a.componentId); if (c.type !== "COMPONENT") return fail("componentId must be a COMPONENT (variant), not a set"); n.swapComponent(c); return ok(brief(n)); }
async function resetOverrides(a: any) { const n: any = await node(a.id); n.resetOverrides(); return ok(brief(n)); }

// ---------------- pages, review, prototype ----------------
async function selectAndZoom(a: any) {
    const ns: any[] = await nodes(a.ids); const pg = pageOf(ns[0]);
    if (pg && pg !== figma.currentPage) await figma.setCurrentPageAsync(pg);
    figma.currentPage.selection = ns.filter(n => pageOf(n) === figma.currentPage);
    if (a.zoom !== false) figma.viewport.scrollAndZoomIntoView(ns);
    return ok({ page: figma.currentPage.name, selected: figma.currentPage.selection.length });
}
async function setCurrentPage(a: any) { const p: any = await node(a.id); if (p.type !== "PAGE") return fail("Not a page"); await figma.setCurrentPageAsync(p); return ok({ id: p.id, name: p.name }); }
async function setThumbnail(a: any) { const n: any = await node(a.id); await figma.setFileThumbnailNodeAsync(n); return ok({ id: n.id, name: n.name }); }
async function reorderPage(a: any) { const p: any = await node(a.id); if (p.type !== "PAGE") return fail("Not a page"); figma.root.insertChild(Math.min(a.index, figma.root.children.length - 1), p); return ok({ id: p.id, index: figma.root.children.indexOf(p) }); }
async function removeReactions(a: any) {
    const n: any = await node(a.id); const all = a.recursive && "findAll" in n ? [n, ...n.findAll((x: any) => "reactions" in x)] : [n];
    let c = 0; for (const x of all) if ("setReactionsAsync" in x && x.reactions?.length) { await x.setReactionsAsync([]); c++; }
    return ok({ cleared: c });
}
async function setFlowStart(a: any) {
    const n: any = await node(a.nodeId); const p: any = pageOf(n);
    const rest = p.flowStartingPoints.filter((f: any) => f.nodeId !== n.id);
    p.flowStartingPoints = a.remove ? rest : [...rest, { nodeId: n.id, name: a.name || n.name }];
    return ok({ page: p.name, flows: p.flowStartingPoints });
}

// ---------------- images ----------------
async function imageFill(n: any, b64: string, scaleMode = "FILL") {
    const img = figma.createImage(figma.base64Decode(b64)); n.fills = [{ type: "IMAGE", imageHash: img.hash, scaleMode }]; return img;
}
async function setImageFill(a: any) { const n: any = await node(a.id); await imageFill(n, a.imageBase64, a.scaleMode); return ok(brief(n)); }
async function uploadImage(a: any) {
    if (a.targetId) { const n: any = await node(a.targetId); await imageFill(n, a.imageBase64, a.scaleMode); return ok(brief(n)); }
    const img = figma.createImage(figma.base64Decode(a.imageBase64)); const size = await img.getSizeAsync();
    return buildLayer(figma.createRectangle(), async r => {
        const w = a.width || (a.height ? size.width * a.height / size.height : size.width), h = a.height || (a.width ? size.height * a.width / size.width : size.height);
        r.resize(w, h); r.fills = [{ type: "IMAGE", imageHash: img.hash, scaleMode: a.scaleMode || "FILL" }]; if (a.radius) r.cornerRadius = a.radius;
        await place(r, { name: "Image", ...a }); return ok({ ...brief(r), imageSize: size });
    });
}

// ---------------- scripting ----------------
// Runs an async function body with `figma` (closePlugin disabled, `command` from args.command), `args` and `log`.
const toJSONable = (v: any) => { if (v === undefined) return null; try { return JSON.parse(JSON.stringify(v)); } catch (e) { return String(v); } };
async function runScript(a: any) {
    const logs: string[] = [];
    const log = (...xs: any[]) => { if (logs.length < 500) logs.push(xs.map(x => typeof x === "string" ? x : JSON.stringify(toJSONable(x))).join(" ")); };
    const command = a.args && typeof a.args === "object" && "command" in a.args ? a.args.command : "";
    // Proxy an empty object (not figma itself): figma's own properties are locked, and a Proxy may not change locked values
    const f = new Proxy({} as any, {
        get(_t, k) {
            if (k === "closePlugin") return (m?: string) => log("closePlugin blocked" + (m ? ": " + m : ""));
            if (k === "command") return command;
            const v = (figma as any)[k];
            return typeof v === "function" ? v.bind(figma) : v;
        },
        set(_t, k, v) { (figma as any)[k] = v; return true; },
        has(_t, k) { return k in (figma as any); },
    });
    try {
        const fn = new Function("figma", "args", "log", `"use strict"; return (async () => {\n${a.code}\n})();`);
        const result = await fn(f, a.args ?? null, log);
        return ok({ result: toJSONable(result), logs });
    } catch (e: any) {
        return fail({ error: String((e && e.message) || e), stack: String((e && e.stack) || ""), logs });
    }
}

export const EXTRA_HANDLERS: Record<string, (a: any) => Promise<ToolResult>> = {
    "get-outline": getOutline, "find-nodes": findNodes, "get-styles": getStyles, "get-variables": getVariables, "get-component-set": getComponentSet,
    "export-node": exportNode, "get-file-info": getFileInfo,
    "set-text": setText, "set-text-style": setTextStyle, "apply-style": applyStyle, "bind-variable": bindVariable,
    "set-opacity": setProp("opacity"), "set-visible": setProp("visible"), "set-locked": setProp("locked"), "set-blend-mode": setProp("blendMode"),
    "set-stroke": setStroke, "set-fills": setFills, "set-layout-sizing": setLayoutSizing, "set-constraints": setConstraints, "reorder-node": reorderNode,
    "group-nodes": groupNodes, "ungroup": ungroup, "set-mask": setMask, "create-ellipse": createEllipse, "create-line": createLine, "create-svg": createSvg,
    "boolean-op": booleanOp, "flatten": flatten, "detach-instance": detachInstance, "swap-component": swapComponent, "reset-overrides": resetOverrides,
    "select-and-zoom": selectAndZoom, "set-current-page": setCurrentPage, "set-thumbnail": setThumbnail, "reorder-page": reorderPage,
    "remove-reactions": removeReactions, "set-flow-start": setFlowStart, "set-image-fill": setImageFill, "upload-image": uploadImage,
    "run-script": runScript,
};
