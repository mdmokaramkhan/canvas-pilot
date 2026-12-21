// Loaded first (before any module reads process.env or logs anything).
import "dotenv/config";

// In stdio mode stdout carries the MCP protocol, so every log line must go to stderr.
if ((process.env.TRANSPORT || "").toLowerCase() === "stdio") {
    console.log = console.error;
    console.info = console.error;
}
