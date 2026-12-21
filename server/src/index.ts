#!/usr/bin/env node
import "./preflight.js";
import { envStartSchema, type EnvStartConfig } from "./config.js";
import { startSTDIO } from "./stdio.js";
import { startStreamableHTTP } from "./streamable-http.js";

const ENV: EnvStartConfig = envStartSchema.parse(process.env);

try {
    if (ENV.TRANSPORT === "stdio") {
        await startSTDIO();
    } else {
        await startStreamableHTTP();
    }
} catch (error) {
    console.error("Canvas Pilot failed to start:", error);
    process.exit(1);
}
