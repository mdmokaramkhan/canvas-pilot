import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import { safeToolProcessor } from "../safe-tool-processor.js";
import { ScaleNodeParamsSchema, type ScaleNodeParams } from "../../shared/types/index.js";

export function scaleNode(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "scale-node",
        "Scale a node and its contents proportionally (like Figma's K scale tool).",
        ScaleNodeParamsSchema.shape,
        async (params: ScaleNodeParams) => {
            return await safeToolProcessor<ScaleNodeParams>(
                taskManager.runTask("scale-node", params)
            );
        }
    );
}
