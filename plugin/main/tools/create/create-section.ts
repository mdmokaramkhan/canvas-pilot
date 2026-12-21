import { CreateSectionParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";

export async function createSection(args: CreateSectionParams): Promise<ToolResult> {
    const s = figma.createSection();
    s.name = args.name;
    if (args.parentId) {
        const p = await figma.getNodeByIdAsync(args.parentId);
        if (!p || !("appendChild" in p)) return { isError: true, content: "Parent not found" };
        (p as PageNode | SectionNode).appendChild(s);
    }
    s.x = args.x; s.y = args.y;
    s.resizeWithoutConstraints(args.width, args.height);
    return { isError: false, content: { id: s.id, name: s.name, x: s.x, y: s.y, width: s.width, height: s.height } };
}
