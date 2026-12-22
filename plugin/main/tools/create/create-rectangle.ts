import { CreateRectangleParams } from "@shared/types";
import { ToolResult } from "../tool-result";
import { serializeRectangle } from "../../serialization/serialize-rectangle";
import { buildLayer, getParent } from "utils/build-layer";

export async function createRectangle(args: CreateRectangleParams): Promise<ToolResult> {
    return buildLayer(figma.createRectangle(), async rectangle => {
        rectangle.x = args.x;
        rectangle.y = args.y;
        rectangle.resize(args.width, args.height);
        rectangle.name = args.name;

        if (args.parentId) (await getParent(args.parentId)).appendChild(rectangle);
        else figma.currentPage.appendChild(rectangle);

        return {
            isError: false,
            content: serializeRectangle(rectangle)
        }
    });
}
