import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import { GetNodeInfoParamsSchema, type GetNodeInfoParams } from "../../shared/types/index.js";
import { safeToolProcessor } from "../safe-tool-processor.js";

export function getNodeInfo(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "get-node-info",
        "Every property of one layer, with its children's ids and names.",
        GetNodeInfoParamsSchema.shape,
        async (params: GetNodeInfoParams) => {
            return await safeToolProcessor<GetNodeInfoParams>(
                taskManager.runTask("get-node-info", params)
            );
        }
    )
}