import { CombineAsVariantsParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";

export async function combineAsVariants(args: CombineAsVariantsParams): Promise<ToolResult> {
    const nodes: ComponentNode[] = [];
    for (const id of args.ids) {
        const n = await figma.getNodeByIdAsync(id);
        if (!n || n.type !== "COMPONENT") return { isError: true, content: `Not a component: ${id}` };
        nodes.push(n as ComponentNode);
    }
    const parent = (args.parentId ? await figma.getNodeByIdAsync(args.parentId) : nodes[0].parent) as (BaseNode & ChildrenMixin) | null;
    if (!parent) return { isError: true, content: "Parent node not found" };
    const set = figma.combineAsVariants(nodes, parent);
    set.name = args.name;
    return {
        isError: false,
        content: { id: set.id, name: set.name, type: set.type, x: set.x, y: set.y, width: set.width, height: set.height,
                   children: set.children.map(c => ({ id: c.id, name: c.name })) },
    };
}
