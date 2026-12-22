import { CloneNodeParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";
import { serializeNode } from "serialization/serialization";
import { buildLayer, getParent } from "utils/build-layer";

// Figma puts node.clone() on the page the user is looking at; put the copy next to the original
// (or in parentId) so it never lands on the wrong page.
export async function cloneNode(args: CloneNodeParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);
    if (!node) {
        return { isError: true, content: "Node not found" };
    }
    const sceneNode = node as SceneNode;
    return buildLayer(sceneNode.clone(), async copy => {
        copy.name = args.name ?? sceneNode.name;
        const parent: any = args.parentId ? await getParent(args.parentId) : sceneNode.parent;
        const index = args.index ?? (parent === sceneNode.parent ? parent.children.indexOf(sceneNode) + 1 : parent.children.length);
        parent.insertChild(Math.min(index, parent.children.length), copy);
        if (args.x !== undefined) copy.x = args.x;
        if (args.y !== undefined) copy.y = args.y;
        return { isError: false, content: serializeNode(copy) };
    });
}
