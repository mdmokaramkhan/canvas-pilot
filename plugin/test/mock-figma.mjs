// A small in-memory Figma for tests. It copies the rules that catch real bugs (fonts must be loaded,
// unknown properties throw, wrap needs a horizontal layout) and nothing about rendering.
// shortcut: only what the tested tools use, add members here when a new test needs them
import { readFileSync } from "node:fs";

const MIXED = Symbol("figma.mixed");
const CORNERS = ["topLeftRadius", "topRightRadius", "bottomLeftRadius", "bottomRightRadius"];

const BOX = { x: 0, y: 0, width: 100, height: 100, rotation: 0, visible: true, locked: false, opacity: 1, blendMode: "PASS_THROUGH", layoutSizingHorizontal: "FIXED", layoutSizingVertical: "FIXED" };
const PAINT = { fills: [], strokes: [], strokeWeight: 1, strokeAlign: "INSIDE", dashPattern: [], effects: [] };
const RADII = Object.fromEntries(CORNERS.map(c => [c, 0]));
const LAYOUT = { layoutMode: "NONE", layoutWrap: "NO_WRAP", clipsContent: true, itemSpacing: 0, paddingLeft: 0, paddingRight: 0, paddingTop: 0, paddingBottom: 0, primaryAxisAlignItems: "MIN", counterAxisAlignItems: "MIN" };
const PROPS = {
  DOCUMENT: {}, PAGE: { selection: [] }, SECTION: { ...BOX, fills: [] },
  RECTANGLE: { ...BOX, ...PAINT, ...RADII },
  FRAME: { ...BOX, ...PAINT, ...RADII, ...LAYOUT }, COMPONENT: { ...BOX, ...PAINT, ...RADII, ...LAYOUT }, INSTANCE: { ...BOX, ...PAINT, ...RADII, ...LAYOUT },
  TEXT: { ...BOX, ...PAINT, characters: "", fontSize: 12, fontName: { family: "Inter", style: "Regular" }, textAutoResize: "WIDTH_AND_HEIGHT" },
  ELLIPSE: { ...BOX, ...PAINT, arcData: null },
  LINE: { ...BOX, ...PAINT, height: 0 },
};
const PARENTS = ["DOCUMENT", "PAGE", "SECTION", "FRAME", "COMPONENT", "INSTANCE"];
const NEEDS_FONT = ["characters", "fontSize", "fontName", "textAutoResize"];

export function createFigma() {
  const byId = new Map(), fonts = new Set();
  let nextId = 1;
  const fontKey = f => `${f.family}/${f.style}`;

  function make(type, parent) {
    const id = `${type === "DOCUMENT" ? 0 : 1}:${nextId++}`;
    const data = structuredClone(PROPS[type]);
    const node = { id, type, name: type[0] + type.slice(1).toLowerCase(), parent: null };
    for (const key of Object.keys(data)) Object.defineProperty(node, key, {
      enumerable: true,
      get: () => data[key],
      set(value) {
        if (value === undefined) throw new Error(`in set_${key}: undefined is not allowed`);
        if (key === "width" || key === "height") throw new Error(`${key} is read-only, use resize`);
        if (key === "layoutWrap" && data.layoutMode !== "HORIZONTAL") throw new Error("in set_layoutWrap: layoutMode must be HORIZONTAL");
        if (type === "TEXT" && NEEDS_FONT.includes(key) && !fonts.has(fontKey(key === "fontName" ? value : data.fontName))) throw new Error(`in set_${key}: unloaded font`);
        data[key] = value;
        if (key === "layoutMode" && value !== "HORIZONTAL") data.layoutWrap = "NO_WRAP";
      },
    });
    if ("topLeftRadius" in data) Object.defineProperty(node, "cornerRadius", {
      enumerable: true,
      get: () => new Set(CORNERS.map(c => data[c])).size === 1 ? data.topLeftRadius : MIXED,
      set(value) { for (const c of CORNERS) data[c] = value; },
    });
    if (PARENTS.includes(type)) {
      node.children = [];
      node.appendChild = child => node.insertChild(node.children.length, child);
      node.insertChild = (index, child) => {
        if (type === "INSTANCE") throw new Error("Cannot move node. New parent is an instance");
        detach(child); node.children.splice(index, 0, child); child.parent = node;
      };
      node.findAll = (test = () => true) => node.children.flatMap(c => [...(test(c) ? [c] : []), ...(c.findAll?.(test) ?? [])]);
    }
    if ("width" in data) {
      node.resize = node.resizeWithoutConstraints = (w, h) => {
        if (!(w >= 0.01) || !(h >= (type === "LINE" ? 0 : 0.01))) throw new Error("in resize: size is too small");
        data.width = w; data.height = h;
      };
    }
    if (type === "DOCUMENT") {
      let relaunch = {};
      node.getRelaunchData = () => relaunch;
      node.setRelaunchData = v => { relaunch = v; };
    }
    if (type === "PAGE") node.loadAsync = async () => {};
    if (type === "TEXT") node.getRangeAllFontNames = () => [data.fontName];
    if (type === "COMPONENT") {
      const defs = {};
      node.key = `key-${id}`;
      Object.defineProperty(node, "componentPropertyDefinitions", { enumerable: true, get: () => defs });
      const check = (t, v) => { if (typeof v !== (t === "BOOLEAN" ? "boolean" : "string")) throw new Error(`Expected a ${t} default, got ${typeof v}`); };
      node.addComponentProperty = (name, t, defaultValue) => { check(t, defaultValue); const key = `${name}#${nextId++}`; defs[key] = { type: t, defaultValue }; return key; };
      node.editComponentProperty = (key, v) => {
        if (!defs[key]) throw new Error(`No property ${key}`);
        if (v.defaultValue !== undefined) { check(defs[key].type, v.defaultValue); defs[key].defaultValue = v.defaultValue; }
        return key;
      };
      node.createInstance = () => { const i = make("INSTANCE", figma.currentPage); i.componentProperties = structuredClone(defs); i.resize(data.width, data.height); return i; };
    }
    node.clone = () => {
      const copy = make(type, figma.currentPage);
      copy.name = node.name;
      Object.assign(byId.get(copy.id)._data, structuredClone(data));
      for (const c of node.children ?? []) copy.appendChild(c.clone());
      return copy;
    };
    node.remove = () => { detach(node); (function forget(n) { byId.delete(n.id); n.children?.forEach(forget); })(node); };
    Object.defineProperty(node, "_data", { value: data });
    // like Figma, assigning a property the node doesn't have throws
    if (type !== "INSTANCE") Object.preventExtensions(node);
    byId.set(id, node);
    parent?.appendChild(node);
    return node;
  }
  function detach(n) { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = null; }

  const root = make("DOCUMENT");
  const figma = {
    root, mixed: MIXED, currentPage: make("PAGE", root),
    ui: { postMessage() {}, onmessage: null }, showUI() {}, on() {}, notify() {},
    getNodeByIdAsync: async id => byId.get(id) ?? null,
    loadAllPagesAsync: async () => {},
    loadFontAsync: async f => { if (f.family === "Missing") throw new Error(`The font "${f.family} ${f.style}" could not be loaded`); fonts.add(fontKey(f)); },
    base64Decode: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
    createImage: () => ({ hash: "hash", getSizeAsync: async () => ({ width: 40, height: 20 }) }),
    createPage: () => make("PAGE", root),
  };
  for (const [fn, type] of Object.entries({ createFrame: "FRAME", createRectangle: "RECTANGLE", createText: "TEXT", createSection: "SECTION", createComponent: "COMPONENT", createLine: "LINE", createEllipse: "ELLIPSE", createNodeFromSvg: "FRAME" }))
    figma[fn] = () => make(type, figma.currentPage);
  return figma;
}

/** Runs the built plugin against a fresh mock. `run` sends a command exactly like the plugin window does. */
export function loadPlugin(figma = createFigma()) {
  const code = readFileSync(new URL("../dist/main.js", import.meta.url), "utf8");
  new Function("figma", "__html__", "console", code)(figma, "", { log() {}, error() {} });
  let task = 0;
  const run = (command, args = {}) => new Promise(resolve => {
    const taskId = String(++task);
    figma.ui.postMessage = ([, reply]) => {
      if (reply.taskId !== taskId) return;
      // a real reply crosses postMessage, so compare plain JSON
      const content = JSON.parse(JSON.stringify(reply.content));
      resolve({ isError: reply.isError, content });
    };
    figma.ui.onmessage(["START_TASK", { taskId, command, args }]);
  });
  return { figma, run, node: id => figma.getNodeByIdAsync(id) };
}
