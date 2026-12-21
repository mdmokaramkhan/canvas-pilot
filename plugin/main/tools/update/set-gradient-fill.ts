import { SetGradientFillParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";
import { convertToRGBA } from "utils/color-conversion";

export async function setGradientFill(args: SetGradientFillParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);
    if (!node || !("fills" in node)) return { isError: true, content: "Node not found or has no fills" };
    const r = ((args.angle ?? 0) * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
    // rotate the unit gradient around the centre of the box
    const t: Transform = [[cos, sin, 0.5 - 0.5 * cos - 0.5 * sin], [-sin, cos, 0.5 + 0.5 * sin - 0.5 * cos]];
    const stops = args.stops.map(s => { const c = convertToRGBA(s.color as any); return { position: s.position, color: { r: c.r, g: c.g, b: c.b, a: c.a ?? 1 } }; });
    const paint = { type: args.type === "RADIAL" ? "GRADIENT_RADIAL" : "GRADIENT_LINEAR", gradientTransform: args.type === "RADIAL" ? [[1, 0, 0], [0, 1, 0]] : t, gradientStops: stops } as GradientPaint;
    (node as GeometryMixin).fills = [paint];
    return { isError: false, content: { id: node.id, type: paint.type } };
}
