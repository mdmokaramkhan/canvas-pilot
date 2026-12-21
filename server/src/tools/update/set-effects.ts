import { safeToolProcessor } from "../safe-tool-processor.js";
import { SetEffectsParamsSchema, type SetEffectsParams } from "../../shared/types/index.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";

export function setEffects(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "set-effects",
        "Set a node's effects (drop/inner shadows, layer/background blur).",
        SetEffectsParamsSchema.shape,
        async (params: SetEffectsParams) => {
            return await safeToolProcessor<SetEffectsParams>(
                taskManager.runTask("set-effects", params)
            );
        }
    );
}
