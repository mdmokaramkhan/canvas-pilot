import type { SetFillColorParams } from "../../shared/types/index.js";
import { safeToolProcessor } from "../safe-tool-processor.js";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { SetFillColorParamsSchema } from "../../shared/types/index.js";

export function setFillColor(server: McpServer, taskManager: TaskManager) {
    server.tool(    
        "set-fill-color",
        "Replace a layer's fills with one solid RGBA colour (see set-fills for gradients and images).",
        SetFillColorParamsSchema.shape, 
        async (params: SetFillColorParams) => {
            return await safeToolProcessor<SetFillColorParams>(
                taskManager.runTask("set-fill-color", params)
            );
        }
    );
} 