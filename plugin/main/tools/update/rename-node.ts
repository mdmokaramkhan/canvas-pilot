import { RenameNodeParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";

export async function renameNode(args: RenameNodeParams): Promise<ToolResult> {
    const node = await figma.getNodeByIdAsync(args.id);
    if (!node) {
        return { isError: true, content: "Node not found" };
    }
    if (node.type === "DOCUMENT") {
        return { isError: true, content: "The document itself can't be renamed" };
    }
    const oldName = node.name;
    if (args.expectedName !== undefined && oldName !== args.expectedName) {
        return { isError: true, content: `Not renamed: current name is "${oldName}", expected "${args.expectedName}"` };
    }
    node.name = args.name;
    return { isError: false, content: { id: node.id, type: node.type, oldName, name: node.name } };
}
