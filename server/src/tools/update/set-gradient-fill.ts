import { safeToolProcessor } from "../safe-tool-processor.js";
import { SetGradientFillParamsSchema, type SetGradientFillParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function setGradientFill(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "set-gradient-fill",
        "Fill a node with a linear or radial gradient.",
        SetGradientFillParamsSchema.shape,
        async (params: SetGradientFillParams) => {
            return await safeToolProcessor<SetGradientFillParams>(
                taskManager.runTask("set-gradient-fill", params)
            );
        }
    );
}
