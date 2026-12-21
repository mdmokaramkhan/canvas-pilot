import { SetLayoutParamsSchema, type SetLayoutParams } from "../../shared/types/index.js";
import { safeToolProcessor } from "../safe-tool-processor.js";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";

export function setLayout(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "set-layout",
        "Turn auto layout on/off and set direction, wrap, gap, padding, alignment and clipping.",
        SetLayoutParamsSchema.shape,
        async (params: SetLayoutParams) => {
            return await safeToolProcessor<SetLayoutParams>(
                taskManager.runTask("set-layout", params)
            );
        }
    );
}