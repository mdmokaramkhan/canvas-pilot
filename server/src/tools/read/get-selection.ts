import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import type { TaskRunner as TaskManager, TaskResult } from "../../task-manager.js";
import { generateUUID } from "../../utils.js";

export function getSelection(server: McpServer, taskManager: TaskManager) {
    server.tool(
        "get-selection",
        "The layers the user has selected right now.",
        {},
        async () => {
            const result = await taskManager.runTask<TaskResult, {}>("get-selection", {});
            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(result)
                }],
                isError: result.isError
            }  as CallToolResult;
        }
    );
}