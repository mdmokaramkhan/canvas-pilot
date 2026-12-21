import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import { safeToolProcessor } from "../safe-tool-processor.js";
import { CloneNodeParamsSchema, type CloneNodeParams } from "../../shared/types/index.js";

export function cloneNode(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "clone-node",
        "Duplicate a layer. The copy goes next to the original, or into parentId at x/y/index.",
        CloneNodeParamsSchema.shape,
        async (params: CloneNodeParams) => {
            return await safeToolProcessor<CloneNodeParams>(
                taskManager.runTask("clone-node", params)
            );
        }
    );
}