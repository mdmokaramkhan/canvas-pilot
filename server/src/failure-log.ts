import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

// shortcut: the file is never rotated, add rotation if it grows past a few MB
export const FAILURE_LOG = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "logs", "failures.log");

interface Failure { tool: string; step?: number; command?: string; error: unknown; args: unknown; }

const parse = (t: string): any => { try { return JSON.parse(t); } catch { return t; } };

/** The failures in one tool result. A batch can report success while some of its steps failed. */
export function findFailures(tool: string, args: any, result: any): Failure[] {
    const content = parse(result?.content?.[0]?.text ?? "");
    if (tool === "batch" && Array.isArray(content?.results)) {
        return content.results.flatMap((r: any, step: number) => r?.isError
            ? [{ tool, step, command: args?.operations?.[step]?.command, error: r.content, args: args?.operations?.[step]?.args }]
            : []);
    }
    return result?.isError ? [{ tool, error: content?.error ?? content, args }] : [];
}

function write(failures: Failure[], ms: number, file: string | undefined) {
    if (!failures.length) return;
    const time = new Date().toISOString();
    // long strings (image bytes, scripts) are cut so each failure stays one readable line
    const lines = failures.map(f => JSON.stringify({ time, ...f, ms, file }, (_, v) =>
        typeof v === "string" && v.length > 500 ? `${v.slice(0, 500)}… (${v.length} chars)` : v) + "\n");
    try {
        fs.mkdirSync(path.dirname(FAILURE_LOG), { recursive: true });
        fs.appendFileSync(FAILURE_LOG, lines.join(""));
    } catch (error) {
        console.error("Could not write the failure log:", error);
    }
}

/** Log every failed tools/call, including invalid arguments the SDK rejects. Call before registering tools. */
export function logFailures(mcpServer: McpServer, fileName: () => string | undefined) {
    const server = mcpServer.server;
    const setRequestHandler = server.setRequestHandler.bind(server) as (schema: any, handler: any) => void;
    server.setRequestHandler = ((schema: any, handler: any) => setRequestHandler(schema, schema !== CallToolRequestSchema ? handler : async (req: any, extra: any) => {
        const { name, arguments: args } = req.params;
        const started = Date.now();
        const file = fileName();
        try {
            const result = await handler(req, extra);
            write(findFailures(name, args, result), Date.now() - started, file);
            return result;
        } catch (error) {
            write([{ tool: name, error: error instanceof Error ? error.message : error, args }], Date.now() - started, file);
            throw error;
        }
    })) as typeof server.setRequestHandler;
}
