import { safeToolProcessor } from "../safe-tool-processor.js";
import { CreatePageParamsSchema, type CreatePageParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function createPage(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "create-page",
        "Create a new page, optionally at a position in the page list.",
        CreatePageParamsSchema.shape,
        async (params: CreatePageParams) => {
            return await safeToolProcessor<CreatePageParams>(
                taskManager.runTask("create-page", params)
            );
        }
    );
}
