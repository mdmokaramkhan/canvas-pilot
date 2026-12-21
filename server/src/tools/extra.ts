import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import type { TaskRunner, TaskResult } from "../task-manager.js";
import { safeToolProcessor } from "./safe-tool-processor.js";
import * as S from "../shared/types/params/extra/index.js";

const LONG = 120000;
// [tool name, description, schema, timeout ms]
const SIMPLE: [string, string, any, number?][] = [
    ["get-outline", "Fast outline: pages (no pageId), or a page/node's children to a depth, with ids, names, types and bounds.", S.GetOutlineParamsSchema],
    ["find-nodes", "Find layers by name, part of a name, type or text under a page/node.", S.FindNodesParamsSchema, 60000],
    ["get-styles", "List local text, paint, effect and grid styles (ids and names).", S.GetStylesParamsSchema],
    ["get-variables", "List local variables (id, name, collection, type), optionally filtered.", S.GetVariablesParamsSchema],
    ["get-component-set", "A component set's variants (ids, names) and property definitions; works on a variant too.", S.GetComponentSetParamsSchema],
    ["get-file-info", "The connected file's name, key and current page.", S.GetFileInfoParamsSchema],
    ["set-text", "Replace the characters of a text layer (fonts are loaded for you).", S.SetTextParamsSchema],
    ["set-text-style", "Change a text layer's font, size, line height, spacing, alignment, case, auto-resize or colour.", S.SetTextStyleParamsSchema],
    ["apply-style", "Apply a local text/fill/stroke/effect/grid style by id or exact name.", S.ApplyStyleParamsSchema],
    ["bind-variable", "Bind (or unbind) a variable to a field: fills/strokes colour, size, radius, spacing, padding, opacity, font size…", S.BindVariableParamsSchema],
    ["set-opacity", "Set a layer's opacity (0–1).", S.SetOpacityParamsSchema],
    ["set-visible", "Show or hide a layer.", S.SetVisibleParamsSchema],
    ["set-locked", "Lock or unlock a layer.", S.SetLockedParamsSchema],
    ["set-blend-mode", "Set a layer's blend mode.", S.SetBlendModeParamsSchema],
    ["set-stroke", "Stroke colour, weight, alignment, dashes, caps/joins and per-side weights (remove: true clears).", S.SetStrokeParamsSchema],
    ["set-fills", "Replace all fills: solid, linear/radial gradient or image hash with scale mode; [] clears.", S.SetFillsParamsSchema],
    ["set-layout-sizing", "Auto-layout child sizing (fixed/hug/fill), min/max sizes, absolute positioning, grow, stretch.", S.SetLayoutSizingParamsSchema],
    ["set-constraints", "Set horizontal/vertical constraints.", S.SetConstraintsParamsSchema],
    ["reorder-node", "Move a layer to the front/back, one step, or to an index in its parent.", S.ReorderNodeParamsSchema],
    ["group-nodes", "Group layers that share a parent.", S.GroupNodesParamsSchema],
    ["ungroup", "Ungroup a group.", S.UngroupParamsSchema],
    ["set-mask", "Make a layer a mask (or not).", S.SetMaskParamsSchema],
    ["create-ellipse", "Create an ellipse/circle (arcs and donuts supported).", S.CreateEllipseParamsSchema],
    ["create-line", "Create a line.", S.CreateLineParamsSchema],
    ["create-svg", "Create editable vectors from SVG markup.", S.CreateSvgParamsSchema],
    ["boolean-op", "Union, subtract, intersect or exclude shapes.", S.BooleanOpParamsSchema],
    ["flatten", "Flatten layers into one vector.", S.FlattenParamsSchema],
    ["detach-instance", "Detach an instance into a frame.", S.DetachInstanceParamsSchema],
    ["swap-component", "Swap an instance to another component/variant.", S.SwapComponentParamsSchema],
    ["reset-overrides", "Reset an instance's overrides.", S.ResetOverridesParamsSchema],
    ["select-and-zoom", "Select layers in Figma, switch to their page and zoom to them so the user can see them.", S.SelectAndZoomParamsSchema],
    ["set-current-page", "Switch the page shown in Figma.", S.SetCurrentPageParamsSchema],
    ["set-thumbnail", "Use a top-level frame as the file's cover thumbnail.", S.SetThumbnailParamsSchema],
    ["reorder-page", "Move a page to a position in the page list.", S.ReorderPageParamsSchema],
    ["remove-reactions", "Remove prototype interactions from a layer (optionally its children).", S.RemoveReactionsParamsSchema],
    ["set-flow-start", "Add or remove a prototype flow starting point on the frame's page.", S.SetFlowStartParamsSchema],
    ["set-image-fill", "Put base64 image bytes into a node's fill (upload-image is usually easier).", S.SetImageFillParamsSchema],
    ["batch", 'Run many tool commands in one round trip inside Figma, in order. Use "$N.path" (e.g. "$0.id") to reuse an earlier result.', S.BatchParamsSchema, LONG],
];

const out = (o: any, isError = false): CallToolResult => ({ content: [{ type: "text", text: typeof o === "string" ? o : JSON.stringify(o) }], isError });

export function registerExtraTools(server: McpServer, tasks: TaskRunner) {
    for (const [name, desc, schema, timeoutMs] of SIMPLE) {
        server.tool(name, desc, schema.shape, async (params: any) =>
            await safeToolProcessor<any>(tasks.runTask<TaskResult, any>(name, params, { timeoutMs })));
    }

    // export-node: plugin returns base64; write it to disk and hand PNG/JPG back as an image
    server.tool("export-node", "Export a layer as PNG/JPG/SVG/PDF to a file on this machine; PNG/JPG also come back as an image so you can look at it.",
        S.ExportNodeParamsSchema.shape, async (p: S.ExportNodeParams) => {
            const r = await tasks.runTask<TaskResult, any>("export-node", p, { timeoutMs: LONG });
            if (r.isError) return out(r.content, true);
            const { base64, format, name, width, height, svg } = r.content;
            const ext = (format || "PNG").toLowerCase().replace("jpg", "jpg");
            const safe = String(name || p.id).replace(/[^\w.-]+/g, "_").slice(0, 80);
            const file = p.path || path.join(os.homedir(), "Downloads", "canvas-pilot-exports", `${safe}-${p.id.replace(/[:;]/g, "-")}.${ext}`);
            fs.mkdirSync(path.dirname(file), { recursive: true });
            if (svg !== undefined) fs.writeFileSync(file, svg); else fs.writeFileSync(file, Buffer.from(base64, "base64"));
            const content: CallToolResult["content"] = [{ type: "text", text: JSON.stringify({ path: file, format, width, height, bytes: fs.statSync(file).size }) }];
            if ((format === "PNG" || format === "JPG") && p.returnImage !== false && base64 && base64.length < 6_000_000)
                content.push({ type: "image", data: base64, mimeType: format === "PNG" ? "image/png" : "image/jpeg" });
            return { content, isError: false };
        });

    // run-script: run JavaScript inside the plugin (code inline or from a local file)
    server.tool("run-script", "Run JavaScript inside Figma with the full plugin API (async; `figma`, `args`, `log` in scope; return a JSON-able value). Pass `code` or a local `file`. Scripts cannot close the plugin.",
        S.RunScriptParamsSchema.shape, async (p: S.RunScriptParams) => {
            let code = p.code;
            if (p.file) {
                const file = p.file.startsWith("~") ? path.join(os.homedir(), p.file.slice(1)) : p.file;
                if (!fs.existsSync(file)) return out(`File not found: ${file}`, true);
                code = fs.readFileSync(file, "utf8");
            }
            if (!code) return out("Pass `code` or `file`.", true);
            return await safeToolProcessor<any>(tasks.runTask<TaskResult, any>("run-script", { code, args: p.args ?? null }, { timeoutMs: p.timeoutMs ?? LONG }));
        });

    // upload-image: read a local file and send its bytes (no web server needed)
    server.tool("upload-image", "Place a local image file (PNG/JPG/GIF/WebP) as a new rectangle, or into an existing node's fill (targetId).",
        S.UploadImageParamsSchema.shape, async (p: S.UploadImageParams) => {
            let file = p.path.startsWith("~") ? path.join(os.homedir(), p.path.slice(1)) : p.path;
            if (!fs.existsSync(file)) return out(`File not found: ${file}`, true);
            const imageBase64 = fs.readFileSync(file).toString("base64");
            return await safeToolProcessor<any>(tasks.runTask<TaskResult, any>("upload-image", { ...p, path: undefined, imageBase64 }, { timeoutMs: LONG }));
        });
}
