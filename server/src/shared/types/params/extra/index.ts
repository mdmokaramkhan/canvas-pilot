import z from "zod";

const Id = z.string().regex(/^[\w-]*:[\w;:-]*$/).describe("Node id (page:node)");
const Ids = z.array(Id).min(1);
const Hex = z.string().regex(/^#([0-9a-fA-F]{8})$/).describe("RGBA hex, e.g. #FB5824FF");
const ParentPos = { parentId: Id.optional().describe("Parent frame/section/page (default: current page)"), x: z.number().optional(), y: z.number().optional(), name: z.string().optional() };

// ---------- read / review ----------
export const GetOutlineParamsSchema = z.object({
    pageId: Id.optional().describe("Page to outline. Omit to list pages only (fast, no page loading)"),
    nodeId: Id.optional().describe("Outline below this node instead of a page"),
    depth: z.number().int().min(1).max(6).optional().describe("Levels of children (default 1)"),
});
export const FindNodesParamsSchema = z.object({
    rootId: Id.optional().describe("Search under this page/node (default: current page)"),
    name: z.string().optional().describe("Exact layer name"),
    nameContains: z.string().optional().describe("Case-insensitive part of the name"),
    type: z.union([z.string(), z.array(z.string())]).optional().describe("Node type(s), e.g. FRAME, TEXT, INSTANCE"),
    textContains: z.string().optional().describe("Text layers whose characters contain this (case-insensitive)"),
    topLevelOnly: z.boolean().optional().describe("Only direct children of the root"),
    limit: z.number().int().min(1).max(500).optional(),
});
export const GetStylesParamsSchema = z.object({ kind: z.enum(["all", "text", "paint", "effect", "grid"]).optional(), nameContains: z.string().optional() });
export const GetVariablesParamsSchema = z.object({ collection: z.string().optional(), nameContains: z.string().optional(), limit: z.number().int().min(1).max(2000).optional() });
export const GetComponentSetParamsSchema = z.object({ id: Id.describe("Component set, component or variant id") });
export const ExportNodeParamsSchema = z.object({
    id: Id, format: z.enum(["PNG", "JPG", "SVG", "PDF"]).optional().describe("Default PNG"),
    scale: z.number().min(0.05).max(4).optional().describe("PNG/JPG scale (default 1)"),
    maxSize: z.number().optional().describe("Fit the longer side to this many px instead of scale"),
    path: z.string().optional().describe("File to write (default ~/Downloads/canvas-pilot-exports/…)"),
    returnImage: z.boolean().optional().describe("Also return the PNG/JPG to the caller as an image (default true)"),
});
export const GetFileInfoParamsSchema = z.object({});

// ---------- text, styles, variables ----------
export const SetTextParamsSchema = z.object({ id: Id, text: z.string() });
export const SetTextStyleParamsSchema = z.object({
    id: Id, fontFamily: z.string().optional(), fontStyle: z.string().optional().describe("e.g. Bold, Semi Bold"), fontWeight: z.number().optional(),
    fontSize: z.number().optional(), lineHeight: z.union([z.number(), z.literal("AUTO"), z.object({ percent: z.number() })]).optional(),
    letterSpacing: z.union([z.number(), z.object({ percent: z.number() })]).optional(),
    textAlignHorizontal: z.enum(["LEFT", "CENTER", "RIGHT", "JUSTIFIED"]).optional(), textAlignVertical: z.enum(["TOP", "CENTER", "BOTTOM"]).optional(),
    textAutoResize: z.enum(["NONE", "WIDTH_AND_HEIGHT", "HEIGHT", "TRUNCATE"]).optional(), textCase: z.enum(["ORIGINAL", "UPPER", "LOWER", "TITLE"]).optional(),
    textDecoration: z.enum(["NONE", "UNDERLINE", "STRIKETHROUGH"]).optional(), color: Hex.optional(), width: z.number().optional(),
});
export const ApplyStyleParamsSchema = z.object({ id: Id, kind: z.enum(["text", "fill", "stroke", "effect", "grid"]), styleId: z.string().optional(), styleName: z.string().optional().describe("Exact local style name, e.g. SK/H1") });
export const BindVariableParamsSchema = z.object({
    id: Id, field: z.string().describe("fills | strokes | width | height | cornerRadius | topLeftRadius… | itemSpacing | paddingLeft… | strokeWeight | opacity | fontSize | characters | visible …"),
    variableId: z.string().optional(), variableName: z.string().optional().describe("Exact variable name, e.g. bg/brand"), collection: z.string().optional(),
    paintIndex: z.number().int().optional().describe("For fills/strokes (default 0)"), unbind: z.boolean().optional(),
});

// ---------- layer appearance & layout ----------
export const SetOpacityParamsSchema = z.object({ id: Id, opacity: z.number().min(0).max(1) });
export const SetVisibleParamsSchema = z.object({ id: Id, visible: z.boolean() });
export const SetLockedParamsSchema = z.object({ id: Id, locked: z.boolean() });
export const SetBlendModeParamsSchema = z.object({ id: Id, mode: z.string().describe("NORMAL, MULTIPLY, SCREEN, OVERLAY, DARKEN, LIGHTEN, …") });
export const SetStrokeParamsSchema = z.object({
    id: Id, color: Hex.optional(), weight: z.number().optional(), align: z.enum(["INSIDE", "OUTSIDE", "CENTER"]).optional(),
    dash: z.array(z.number()).optional(), cap: z.string().optional(), join: z.string().optional(),
    top: z.number().optional(), right: z.number().optional(), bottom: z.number().optional(), left: z.number().optional(), remove: z.boolean().optional(),
});
const PaintSpec = z.object({
    type: z.enum(["SOLID", "GRADIENT_LINEAR", "GRADIENT_RADIAL", "IMAGE"]), color: Hex.optional(), angle: z.number().optional(),
    stops: z.array(z.object({ position: z.number(), color: Hex })).optional(), imageHash: z.string().optional(),
    scaleMode: z.enum(["FILL", "FIT", "CROP", "TILE"]).optional(), opacity: z.number().optional(), visible: z.boolean().optional(),
});
export const SetFillsParamsSchema = z.object({ id: Id, fills: z.array(PaintSpec).describe("[] removes all fills") });
export const SetLayoutSizingParamsSchema = z.object({
    id: Id, horizontal: z.enum(["FIXED", "HUG", "FILL"]).optional(), vertical: z.enum(["FIXED", "HUG", "FILL"]).optional(),
    minWidth: z.number().nullable().optional(), maxWidth: z.number().nullable().optional(), minHeight: z.number().nullable().optional(), maxHeight: z.number().nullable().optional(),
    positioning: z.enum(["AUTO", "ABSOLUTE"]).optional(), grow: z.number().optional(), alignSelf: z.enum(["INHERIT", "STRETCH"]).optional(),
});
export const SetConstraintsParamsSchema = z.object({ id: Id, horizontal: z.enum(["MIN", "CENTER", "MAX", "STRETCH", "SCALE"]).optional(), vertical: z.enum(["MIN", "CENTER", "MAX", "STRETCH", "SCALE"]).optional() });
export const ReorderNodeParamsSchema = z.object({ id: Id, to: z.enum(["front", "back", "forward", "backward"]).optional(), index: z.number().int().optional() });

// ---------- structure, shapes, instances ----------
export const GroupNodesParamsSchema = z.object({ ids: Ids, name: z.string().optional() });
export const UngroupParamsSchema = z.object({ id: Id });
export const SetMaskParamsSchema = z.object({ id: Id, isMask: z.boolean() });
export const CreateEllipseParamsSchema = z.object({ ...ParentPos, width: z.number(), height: z.number(), color: Hex.optional(), arcStart: z.number().optional(), arcEnd: z.number().optional(), innerRadius: z.number().optional() });
export const CreateLineParamsSchema = z.object({ ...ParentPos, length: z.number(), rotation: z.number().optional(), color: Hex.optional(), weight: z.number().optional(), dash: z.array(z.number()).optional() });
export const CreateSvgParamsSchema = z.object({ ...ParentPos, svg: z.string().describe("SVG markup"), width: z.number().optional(), height: z.number().optional() });
export const BooleanOpParamsSchema = z.object({ ids: Ids, op: z.enum(["UNION", "SUBTRACT", "INTERSECT", "EXCLUDE"]), name: z.string().optional() });
export const FlattenParamsSchema = z.object({ ids: Ids, name: z.string().optional() });
export const DetachInstanceParamsSchema = z.object({ id: Id });
export const SwapComponentParamsSchema = z.object({ id: Id, componentId: Id });
export const ResetOverridesParamsSchema = z.object({ id: Id });
export const CloneToParamsSchema = z.object({ id: Id, ...ParentPos, index: z.number().int().optional() });

// ---------- pages, review, prototype ----------
export const SelectAndZoomParamsSchema = z.object({ ids: Ids, zoom: z.boolean().optional().describe("Scroll and zoom to them (default true)") });
export const SetCurrentPageParamsSchema = z.object({ id: Id });
export const SetThumbnailParamsSchema = z.object({ id: Id.describe("Top-level frame to use as the file cover") });
export const ReorderPageParamsSchema = z.object({ id: Id, index: z.number().int().min(0) });
export const RemoveReactionsParamsSchema = z.object({ id: Id, recursive: z.boolean().optional() });
export const SetFlowStartParamsSchema = z.object({ nodeId: Id, name: z.string().optional(), remove: z.boolean().optional() });

// ---------- images & batch ----------
export const UploadImageParamsSchema = z.object({
    path: z.string().describe("Local image file (PNG/JPG/GIF/WebP) on this machine"), ...ParentPos,
    width: z.number().optional(), height: z.number().optional(), targetId: Id.optional().describe("Put the image into this node's fill instead of a new rectangle"),
    scaleMode: z.enum(["FILL", "FIT", "CROP", "TILE"]).optional(), radius: z.number().optional(),
});
export const SetImageFillParamsSchema = z.object({ id: Id, imageBase64: z.string(), scaleMode: z.enum(["FILL", "FIT", "CROP", "TILE"]).optional() });
export const BatchParamsSchema = z.object({
    operations: z.array(z.object({ command: z.string().describe("Any tool name, e.g. create-rectangle"), args: z.any().optional() })).min(1).max(500)
        .describe('Run in order inside Figma. Use "$N.path" in a string arg to reuse an earlier result, e.g. "$0.id"'),
    stopOnError: z.boolean().optional().describe("Default true"),
});

// ---------- scripting ----------
export const RunScriptParamsSchema = z.object({
    code: z.string().max(5_000_000).optional().describe("JavaScript to run in the plugin (async function body; `figma`, `args` and `log` are in scope; `return` a JSON-able result)"),
    file: z.string().optional().describe("Path to a local .js file to run instead of `code` (~ allowed)"),
    args: z.any().optional().describe("Value passed to the script as `args`; `args.command` is also exposed as `figma.command`"),
    timeoutMs: z.number().int().min(1000).max(900000).optional().describe("Default 120000 (2 min), max 15 min"),
});

type I<T extends z.ZodTypeAny> = z.infer<T>;
export type GetOutlineParams = I<typeof GetOutlineParamsSchema>; export type FindNodesParams = I<typeof FindNodesParamsSchema>;
export type GetStylesParams = I<typeof GetStylesParamsSchema>; export type GetVariablesParams = I<typeof GetVariablesParamsSchema>;
export type GetComponentSetParams = I<typeof GetComponentSetParamsSchema>; export type ExportNodeParams = I<typeof ExportNodeParamsSchema>;
export type SetTextParams = I<typeof SetTextParamsSchema>; export type SetTextStyleParams = I<typeof SetTextStyleParamsSchema>;
export type ApplyStyleParams = I<typeof ApplyStyleParamsSchema>; export type BindVariableParams = I<typeof BindVariableParamsSchema>;
export type SetStrokeParams = I<typeof SetStrokeParamsSchema>; export type SetFillsParams = I<typeof SetFillsParamsSchema>;
export type SetLayoutSizingParams = I<typeof SetLayoutSizingParamsSchema>; export type CreateEllipseParams = I<typeof CreateEllipseParamsSchema>;
export type CreateLineParams = I<typeof CreateLineParamsSchema>; export type CreateSvgParams = I<typeof CreateSvgParamsSchema>;
export type CloneToParams = I<typeof CloneToParamsSchema>; export type UploadImageParams = I<typeof UploadImageParamsSchema>;
export type BatchParams = I<typeof BatchParamsSchema>;
export type RunScriptParams = I<typeof RunScriptParamsSchema>;
