import { DeleteComponentPropertyParamsSchema, type DeleteComponentPropertyParams } from "../../shared/types/params/delete/delete-component-property.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import type { TaskRunner as TaskManager } from "../../task-manager.js";
import { safeToolProcessor } from "../safe-tool-processor.js";

export function deleteComponentProperty(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "delete-component-property",
        "Remove a property from a component or component set.",
        DeleteComponentPropertyParamsSchema.shape,
        async (params: DeleteComponentPropertyParams) => {
            return await safeToolProcessor<DeleteComponentPropertyParams>(
                taskManager.runTask("delete-component-property", params)
            );
        }
    );
}