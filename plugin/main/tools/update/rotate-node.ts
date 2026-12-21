import { RotateNodeParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";

export async function rotateNode(args: RotateNodeParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);
    if (!node || !("relativeTransform" in node) || !("width" in node)) {
        return { isError: true, content: "Node not found or can't be rotated" };
    }
    const n = node as SceneNode & LayoutMixin;
    const w = n.width, h = n.height;
    const [[a, b, tx], [c, d, ty]] = n.relativeTransform;
    // centre in parent coordinates before the change
    const cx = tx + a * w / 2 + b * h / 2, cy = ty + c * w / 2 + d * h / 2;
    const r = (args.angle * Math.PI) / 180, cos = Math.cos(r), sin = Math.sin(r);
    // Figma: rotation θ (counter-clockwise) = [[cos θ, sin θ, x], [-sin θ, cos θ, y]]
    const na = cos, nb = sin, nc = -sin, nd = cos;
    const keep = args.aroundCenter !== false;
    const ntx = keep ? cx - (na * w / 2 + nb * h / 2) : tx;
    const nty = keep ? cy - (nc * w / 2 + nd * h / 2) : ty;
    n.relativeTransform = [[na, nb, ntx], [nc, nd, nty]];
    return { isError: false, content: { id: n.id, name: n.name, rotation: n.rotation, x: n.x, y: n.y } };
}
