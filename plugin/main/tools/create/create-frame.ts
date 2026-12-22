import { CreateFrameParams } from "@shared/types";
import { ToolResult } from "../tool-result";
import { serializeFrame } from "../../serialization/serialize-frame";
import { buildLayer, getParent } from "utils/build-layer";

export async function createFrame(args: CreateFrameParams): Promise<ToolResult> {
    return buildLayer(figma.createFrame(), async frame => {
        frame.x = args.x;
        frame.y = args.y;
        frame.resize(args.width, args.height);
        frame.name = args.name;

        if (args.parentId) (await getParent(args.parentId)).appendChild(frame);
        else figma.currentPage.appendChild(frame);

        return {
            isError: false,
            content: serializeFrame(frame)
        }
    });
}
