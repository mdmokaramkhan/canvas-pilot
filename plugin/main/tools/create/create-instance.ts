import { serializeInstance } from "serialization/serialize-instanse";
import { CreateInstanceParams } from "@shared/types";
import { ToolResult } from "../tool-result";
import { buildLayer, getParent } from "utils/build-layer";

export async function createInstance(args: CreateInstanceParams): Promise<ToolResult> {
    const component = await figma.getNodeByIdAsync(args.componentId) as ComponentNode;
    if (!component) {
        return {
            isError: true,
            content: "Component not found"
        }
    }

    return buildLayer(component.createInstance(), async instance => {
        instance.name = args.name;
        instance.x = args.x;
        instance.y = args.y;

        if (args.parentId) (await getParent(args.parentId)).appendChild(instance);
        else figma.currentPage.appendChild(instance);

        return {
            isError: false,
            content: serializeInstance(instance)
        }
    });
}
