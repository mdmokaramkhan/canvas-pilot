import { safeToolProcessor } from "../safe-tool-processor.js";
import { RenameNodeParamsSchema, type RenameNodeParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function renameNode(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "rename-node",
        "Rename a node or a page. Pass expectedName to rename only if the current name matches.",
        RenameNodeParamsSchema.shape,
        async (params: RenameNodeParams) => {
            return await safeToolProcessor<RenameNodeParams>(
                taskManager.runTask("rename-node", params)
            );
        }
    );
}
