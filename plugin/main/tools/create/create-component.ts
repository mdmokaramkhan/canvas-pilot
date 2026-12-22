import { CreateComponentParams } from "@shared/types";
import { serializeComponent } from "serialization/serialize-component";
import { ToolResult } from "tools/tool-result";
import { buildLayer, getParent } from "utils/build-layer";

export async function createComponent(args: CreateComponentParams): Promise<ToolResult> {
    return buildLayer(figma.createComponent(), async component => {
        component.name = args.name;

        if (args.parentId) (await getParent(args.parentId)).appendChild(component);
        return { isError: false, content: serializeComponent(component) };
    });
}
