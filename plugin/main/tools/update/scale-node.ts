import { ScaleNodeParams } from "@shared/types";
import { serializeNode } from "serialization/serialization";
import { ToolResult } from "tools/tool-result";

export async function scaleNode(args: ScaleNodeParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);

    if (!node) {
        return { isError: true, content: "Node not found" };
    }
    if (!("rescale" in node)) {
        return { isError: true, content: "Node can't be scaled" };
    }

    (node as SceneNode & { rescale: (scale: number) => void }).rescale(args.scale);
    return { isError: false, content: serializeNode(node as SceneNode) };
}
