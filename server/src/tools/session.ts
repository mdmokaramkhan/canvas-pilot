import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";
import type { SessionTasks } from "../task-manager.js";
import type { SocketManager } from "../socket-manager.js";

const text = (o: any, isError = false) => ({ content: [{ type: "text" as const, text: typeof o === 'string' ? o : JSON.stringify(o) }], isError });

/** list-files / select-file: pick which open Figma file this MCP session works on. */
export function registerSessionTools(server: McpServer, session: SessionTasks, sockets: SocketManager) {
    server.tool("list-files", "List the Figma files that have the Canvas Pilot plugin open, and which one this session targets.", {}, async () => {
        const files = sockets.listClients();
        return text({ files, selected: session.target ?? null, note: files.length > 1 && !session.target ? "Several files are open: call select-file before changing anything." : undefined });
    });
    server.tool("select-file", "Choose the Figma file this session sends commands to (by file name, part of it, or the id from list-files). Pass an empty string to clear.",
        { file: z.string().describe("File name, part of it, or plugin window id") },
        async ({ file }) => {
            if (!file) { session.target = undefined; return text({ selected: null }); }
            const m = sockets.findClients(file);
            if (m.length === 0) return text(`No connected file matches "${file}". Connected: ${sockets.listClients().map(c => c.fileName).join(', ') || 'none'}`, true);
            if (m.length > 1) return text(`"${file}" matches ${m.length} windows: ${m.map(c => `${c.fileName} [${c.id}]`).join(', ')}. Use the id.`, true);
            const pick = m[0]!;
            session.target = pick.id;
            return text({ selected: pick });
        });
}
