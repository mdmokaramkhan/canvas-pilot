import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";
import { createFigma, loadPlugin } from "./mock-figma.mjs";

let figma, run, node;
beforeEach(() => { ({ figma, run, node } = loadPlugin()); });

// create tools reply with either an object or a JSON string
const made = r => { assert.equal(r.isError, false, JSON.stringify(r.content)); return typeof r.content === "string" ? JSON.parse(r.content) : r.content; };
const frame = async (extra = {}) => node(made(await run("create-frame", { x: 0, y: 0, width: 200, height: 100, name: "Card", ...extra })).id);
const text = async (extra = {}) => node(made(await run("create-text", { x: 0, y: 0, text: "Hi", fontSize: 14, fontName: "Inter", fontWeight: 400, fontColor: "#000000FF", name: "Label", ...extra })).id);
const component = async () => node(made(await run("create-component", { name: "Button" })).id);
const succeeds = async (command, args) => { const r = await run(command, args); assert.equal(r.isError, false, JSON.stringify(r.content)); return r.content; };
const fails = async (command, args, message) => { const r = await run(command, args); assert.equal(r.isError, true); assert.match(JSON.stringify(r.content), message); };

// ---------- one-click button ----------
test("opening the plugin adds its button to the file once, using a command from the manifest", () => {
  const { relaunchButtons } = JSON.parse(readFileSync(new URL("../manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(Object.keys(figma.root.getRelaunchData()), relaunchButtons.map(b => b.command));
  figma.root.setRelaunchData = () => assert.fail("the file was written to again");
  loadPlugin(figma);
});
test("the plugin still works in a read-only file", async () => {
  const readOnly = createFigma();
  readOnly.root.setRelaunchData = () => { throw new Error("no edit access"); };
  assert.equal((await loadPlugin(readOnly).run("get-file-info")).isError, false);
});

// ---------- create ----------
test("create-frame sets position, size, name and parent", async () => {
  const parent = await frame();
  const child = await frame({ x: 5, y: 6, width: 30, height: 40, name: "Child", parentId: parent.id });
  assert.deepEqual([child.x, child.y, child.width, child.height, child.name, child.parent], [5, 6, 30, 40, "Child", parent]);
});
test("create-rectangle, create-section, create-page and create-line", async () => {
  assert.equal((await node(made(await run("create-rectangle", { x: 1, y: 2, width: 3, height: 4, name: "R" })).id)).width, 3);
  assert.equal((await node((await succeeds("create-section", { name: "S", x: 0, y: 0, width: 50, height: 60 })).id)).height, 60);
  assert.equal((await succeeds("create-page", { name: "First", index: 0 })).index, 0);
  assert.equal((await node((await succeeds("create-line", { length: 80, weight: 0 })).id)).strokeWeight, 0);
});
test("create-text loads the font and applies weight, size and colour", async () => {
  const t = await text({ fontWeight: 700, fontSize: 20, fontColor: "#FF000080" });
  assert.deepEqual([t.characters, t.fontSize, t.fontName.style], ["Hi", 20, "Bold"]);
  assert.equal(t.fills[0].color.r, 1);
  assert.equal(t.fills[0].opacity, 128 / 255);
});
test("create-text reports a font that isn't available", () =>
  fails("create-text", { x: 0, y: 0, text: "Hi", fontSize: 14, fontName: "Missing", fontWeight: 400, fontColor: "#000000FF", name: "L" }, /Error loading font/));

// ---------- text ----------
test("set-text and set-text-style", async () => {
  const t = await text();
  await succeeds("set-text", { id: t.id, text: "" });
  assert.equal(t.characters, "");
  await succeeds("set-text-style", { id: t.id, fontWeight: 600, fontSize: 18, textAlignHorizontal: undefined });
  assert.deepEqual([t.fontName.style, t.fontSize], ["Semi Bold", 18]);
  await fails("set-text", { id: (await frame()).id, text: "x" }, /Not a text layer/);
});

// ---------- layout ----------
test("set-layout applies spacing, padding, alignment, wrap and clip", async () => {
  const f = await frame();
  await succeeds("set-layout", { id: f.id, mode: "HORIZONTAL", wrap: true, clip: false, itemSpacing: 8, paddingLeft: 1, paddingRight: 2, paddingTop: 3, paddingBottom: 4, primaryAxisAlignItems: "CENTER" });
  assert.deepEqual([f.layoutMode, f.layoutWrap, f.clipsContent, f.itemSpacing, f.primaryAxisAlignItems], ["HORIZONTAL", "WRAP", false, 8, "CENTER"]);
  assert.deepEqual([f.paddingLeft, f.paddingRight, f.paddingTop, f.paddingBottom], [1, 2, 3, 4]);
});
test("set-layout can set spacing and padding back to 0", async () => {
  const f = await frame();
  const sides = ["itemSpacing", "paddingLeft", "paddingRight", "paddingTop", "paddingBottom"];
  const all = v => Object.fromEntries(sides.map(s => [s, v]));
  await succeeds("set-layout", { id: f.id, mode: "VERTICAL", ...all(8) });
  await succeeds("set-layout", { id: f.id, mode: "VERTICAL", ...all(0) });
  assert.deepEqual(sides.map(s => f[s]), [0, 0, 0, 0, 0]);
});
test("set-layout leaves out what wasn't passed", async () => {
  const f = await frame();
  await succeeds("set-layout", { id: f.id, mode: "HORIZONTAL", wrap: true, itemSpacing: 8, paddingLeft: 9 });
  await succeeds("set-layout", { id: f.id, mode: "HORIZONTAL" });
  assert.deepEqual([f.layoutWrap, f.itemSpacing, f.paddingLeft], ["WRAP", 8, 9]);
});
test("set-layout can turn wrap off, and accepts wrap: false on a vertical layout", async () => {
  const f = await frame();
  await succeeds("set-layout", { id: f.id, mode: "HORIZONTAL", wrap: true });
  await succeeds("set-layout", { id: f.id, mode: "HORIZONTAL", wrap: false });
  assert.equal(f.layoutWrap, "NO_WRAP");
  await succeeds("set-layout", { id: f.id, mode: "VERTICAL", wrap: false });
});
test("set-corner-radius can square off single corners", async () => {
  const f = await frame();
  await succeeds("set-corner-radius", { id: f.id, cornerRadius: 12, bottomLeftRadius: 0, bottomRightRadius: 0 });
  assert.deepEqual([f.topLeftRadius, f.topRightRadius, f.bottomLeftRadius, f.bottomRightRadius], [12, 12, 0, 0]);
  await succeeds("set-corner-radius", { id: f.id, cornerRadius: 12, topLeftRadius: 0, topRightRadius: 0 });
  assert.deepEqual([f.topLeftRadius, f.topRightRadius, f.bottomLeftRadius, f.bottomRightRadius], [0, 0, 12, 12]);
});

// ---------- appearance and structure ----------
test("colours, opacity 0, hidden and stroke weight 0", async () => {
  const f = await frame();
  await succeeds("set-fill-color", { id: f.id, color: "#00FF0000" });
  assert.equal(f.fills[0].opacity, 0);
  await succeeds("set-stroke", { id: f.id, color: "#000000FF", weight: 0 });
  await succeeds("set-opacity", { id: f.id, opacity: 0 });
  await succeeds("set-visible", { id: f.id, visible: false });
  assert.deepEqual([f.strokeWeight, f.opacity, f.visible], [0, 0, false]);
});
test("move, resize, rename, reparent, reorder, clone and delete", async () => {
  const a = await frame({ name: "A" }), b = await frame({ name: "B", parentId: a.id }), c = await frame({ name: "C", parentId: a.id });
  await succeeds("move-node", { id: b.id, x: 0, y: -5 });
  await succeeds("resize-node", { id: b.id, width: 10, height: 20 });
  assert.deepEqual([b.x, b.y, b.width, b.height], [0, -5, 10, 20]);
  await fails("rename-node", { id: b.id, name: "X", expectedName: "other" }, /Not renamed/);
  await succeeds("rename-node", { id: b.id, name: "B2" });
  await succeeds("reorder-node", { id: b.id, to: "front" });
  assert.deepEqual(a.children.map(n => n.name), ["C", "B2"]);
  const copy = await node((await succeeds("clone-node", { id: c.id, x: 0 })).id);
  assert.deepEqual([copy.parent, copy.x, a.children.indexOf(copy)], [a, 0, 1]);
  await succeeds("set-parent-id", { id: b.id, parentId: c.id });
  assert.equal(b.parent, c);
  await succeeds("delete-node", { id: c.id });
  assert.equal(await node(b.id), null);
});

// ---------- components ----------
test("boolean component properties keep a false default", async () => {
  const c = await component();
  const value = () => Object.values(c.componentPropertyDefinitions)[0].defaultValue;
  await succeeds("add-component-property", { componentId: c.id, name: "Icon", type: "BOOLEAN", defaultValue: "false" });
  assert.equal(value(), false);
  const name = Object.keys(c.componentPropertyDefinitions)[0];
  await succeeds("edit-component-property", { componentId: c.id, name, type: "BOOLEAN", defaultValue: "true" });
  assert.equal(value(), true);
  await succeeds("edit-component-property", { componentId: c.id, name, type: "BOOLEAN", defaultValue: "false" });
  assert.equal(value(), false);
});
test("create-instance places a copy of the component", async () => {
  const c = await component(), parent = await frame();
  const i = await node(made(await run("create-instance", { componentId: c.id, name: "I", x: 3, y: 0, parentId: parent.id })).id);
  assert.deepEqual([i.type, i.x, i.parent], ["INSTANCE", 3, parent]);
});

// ---------- failed creates leave nothing behind ----------
const box = { x: 0, y: 0, width: 10, height: 10, name: "N" };
const label = { x: 0, y: 0, text: "Hi", fontSize: 14, fontName: "Inter", fontWeight: 400, fontColor: "#000000FF", name: "L" };
const CREATE = {
  "create-frame": box, "create-rectangle": box, "create-section": box, "create-ellipse": box, "create-text": label, "create-component": { name: "C" },
  "create-line": { length: 10 }, "create-svg": { svg: "<svg/>" }, "create-image": { ...box, imageData: [1] }, "upload-image": { imageBase64: "AAAA" },
  "create-instance": { name: "I", x: 0, y: 0 }, "clone-node": {},
};
for (const [command, base] of Object.entries(CREATE)) test(`${command} removes its layer when the parent can't be used`, async () => {
  const c = await component(), instance = c.createInstance(), rectangle = figma.createRectangle(), parent = await frame();
  const args = { ...base, ...(command === "create-instance" ? { componentId: c.id } : command === "clone-node" ? { id: rectangle.id } : {}) };
  const layers = figma.root.findAll().length;
  await fails(command, { ...args, parentId: "9:9" }, /Parent node not found/);
  await fails(command, { ...args, parentId: rectangle.id }, /can't hold layers/);
  await fails(command, { ...args, parentId: instance.id }, /New parent is an instance/);
  assert.equal(figma.root.findAll().length, layers);
  await succeeds(command, { ...args, parentId: parent.id });
  assert.equal(parent.children.length, 1);
});
test("a bad size or font also leaves nothing behind", async () => {
  for (const command of ["create-frame", "create-rectangle", "create-section", "create-ellipse"]) await fails(command, { ...box, width: 0 }, /too small/);
  await fails("create-image", { ...box, width: 0, imageData: [1] }, /too small/);
  await fails("create-text", { ...label, fontName: "Missing" }, /Error loading font/);
  assert.equal(figma.root.findAll(n => n.type !== "PAGE").length, 0);
});

// ---------- batch and errors ----------
const f = { x: 0, y: 0, width: 10, height: 10, name: "F" };
test("batch passes earlier results on with $N.id", async () => {
  const r = await succeeds("batch", { operations: [{ command: "create-section", args: { ...f } }, { command: "rename-node", args: { id: "$0.id", name: "Renamed" } }] });
  assert.equal(r.count, 2);
  assert.equal((await node(r.results[0].content.id)).name, "Renamed");
});
test("batch stops at the first failure unless told not to", async () => {
  const operations = [{ command: "delete-node", args: { id: "9:9" } }, { command: "create-frame", args: f }];
  const stopped = await run("batch", { operations });
  assert.deepEqual([stopped.isError, stopped.content.failedAt, figma.currentPage.children.length], [true, 0, 0]);
  const kept = await run("batch", { operations, stopOnError: false });
  assert.deepEqual([kept.isError, kept.content.count, figma.currentPage.children.length], [false, 2, 1]);
});
test("missing layers, unknown commands and Figma errors come back as failures", async () => {
  for (const command of ["set-layout", "set-corner-radius", "move-node", "set-text", "get-node-info"]) await fails(command, { id: "9:9" }, /not found/i);
  await fails("no-such-tool", {}, /Tool not found/);
  await fails("resize-node", { id: (await frame()).id, width: 0, height: 10 }, /too small/);
});
