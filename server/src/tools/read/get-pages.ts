import type { TaskRunner as TaskManager } from "../../task-manager.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { GetPagesParamsSchema, type GetPagesParams } from "../../shared/types/index.js";
import { safeToolProcessor } from "../safe-tool-processor.js";

export function getPages(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "get-pages",
        "Every page with its top-level layers, fully serialized (slow on big files; prefer get-outline).",
        GetPagesParamsSchema.shape,
        async (params: GetPagesParams) => {
            return await safeToolProcessor<GetPagesParams>(
                taskManager.runTask("get-pages", params)
            );
        }
    )
}