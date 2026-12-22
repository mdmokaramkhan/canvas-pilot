import { CreateSectionParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";
import { buildLayer, getParent } from "utils/build-layer";

export async function createSection(args: CreateSectionParams): Promise<ToolResult> {
    return buildLayer(figma.createSection(), async s => {
        s.name = args.name;
        if (args.parentId) (await getParent(args.parentId)).appendChild(s);
        s.x = args.x; s.y = args.y;
        s.resizeWithoutConstraints(args.width, args.height);
        return { isError: false, content: { id: s.id, name: s.name, x: s.x, y: s.y, width: s.width, height: s.height } };
    });
}
