import { safeToolProcessor } from "../safe-tool-processor.js";
import { CreateSectionParamsSchema, type CreateSectionParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function createSection(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "create-section",
        "Create a canvas section. Move frames into it with set-parent-id; colour it with set-fill-color or set-gradient-fill.",
        CreateSectionParamsSchema.shape,
        async (params: CreateSectionParams) => {
            return await safeToolProcessor<CreateSectionParams>(
                taskManager.runTask("create-section", params)
            );
        }
    );
}
