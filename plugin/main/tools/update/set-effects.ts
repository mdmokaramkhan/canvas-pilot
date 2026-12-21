import { SetEffectsParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";
import { convertToRGBA } from "utils/color-conversion";

export async function setEffects(args: SetEffectsParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);
    if (!node || !("effects" in node)) return { isError: true, content: "Node not found or has no effects" };
    const effects: Effect[] = args.effects.map(e => {
        if (e.type === "LAYER_BLUR" || e.type === "BACKGROUND_BLUR") return { type: e.type, radius: e.blur, visible: true } as Effect;
        const c = convertToRGBA((e.color || "#00000040") as any);
        return { type: e.type, color: { r: c.r, g: c.g, b: c.b, a: c.a ?? 1 }, offset: { x: e.x || 0, y: e.y || 0 }, radius: e.blur, spread: e.spread || 0, visible: true, blendMode: "NORMAL" } as Effect;
    });
    (node as BlendMixin).effects = effects;
    return { isError: false, content: { id: node.id, effects: effects.length } };
}
