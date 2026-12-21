import { safeToolProcessor } from "../safe-tool-processor.js";
import { RotateNodeParamsSchema, type RotateNodeParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function rotateNode(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "rotate-node",
        "Set a node's rotation in degrees (Figma's rotation field), keeping its centre in place by default.",
        RotateNodeParamsSchema.shape,
        async (params: RotateNodeParams) => {
            return await safeToolProcessor<RotateNodeParams>(
                taskManager.runTask("rotate-node", params)
            );
        }
    );
}
