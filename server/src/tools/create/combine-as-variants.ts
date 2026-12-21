import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import { safeToolProcessor } from "../safe-tool-processor.js";
import { CombineAsVariantsParamsSchema, type CombineAsVariantsParams } from "../../shared/types/index.js";

export function combineAsVariants(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "combine-as-variants",
        "Combine components into a component set (variants). Component names like 'Active=1' become the variant property.",
        CombineAsVariantsParamsSchema.shape,
        async (params: CombineAsVariantsParams) => {
            return await safeToolProcessor<CombineAsVariantsParams>(
                taskManager.runTask("combine-as-variants", params)
            );
        }
    );
}
