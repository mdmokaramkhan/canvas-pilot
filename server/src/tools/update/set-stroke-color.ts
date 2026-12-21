import { safeToolProcessor } from "../safe-tool-processor.js";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { SetStrokeColorParamsSchema } from "../../shared/types/index.js";
import type { SetStrokeColorParams } from "../../shared/types/index.js";

export function setStrokeColor(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "set-stroke-color",
        "Set a single solid stroke colour (see set-stroke for weight, dashes and sides).",
        SetStrokeColorParamsSchema.shape,
        async (params: SetStrokeColorParams) => {
            return await safeToolProcessor<SetStrokeColorParams>(
                taskManager.runTask("set-stroke-color", params)
            );
        }
    );
}