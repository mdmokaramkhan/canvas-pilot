import { z } from "zod";

export const envStartSchema = z.object({
    // "streamable-http" (default): HTTP server at http://localhost:<PORT>/mcp, many clients at once.
    // "stdio": the MCP client starts this process itself and talks over stdin/stdout.
    TRANSPORT: z.string().optional().transform((val) => (val?.toLowerCase() === "stdio" ? "stdio" : "streamable-http")),
});

/** Port for both the MCP endpoint and the plugin's socket connection. The plugin expects 38450. */
export const PORT = Number(process.env.CANVAS_PILOT_PORT) || 38450;

export type EnvStartConfig = z.infer<typeof envStartSchema>;

export const config = { ...envStartSchema.parse(process.env) };

export type Config = z.infer<typeof envStartSchema>;
