import express from "express";
import { generateUUID } from "./utils.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js"
import { createCore, buildServer } from "./server.js";
import { config, PORT } from "./config.js";
import { Server } from "socket.io";
import http from "http";

export async function startStreamableHTTP() { 
    const app = express();
    app.use(express.json());

    // Add CORS middleware for Express routes
    app.use((req, res, next) => {
        res.header('Access-Control-Allow-Origin', '*');
        res.header('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
        res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, mcp-session-id');
        if (req.method === 'OPTIONS') {
            res.sendStatus(200);
        } else {
            next();
        }
    });

    // Create HTTP server
    const httpServer = http.createServer(app);
    
    // Create Socket.IO server attached to HTTP server
    const io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST", "OPTIONS"],
            allowedHeaders: ["*"],
            credentials: false
        },
        // Allow both transports - Socket.IO needs polling for initial handshake
        transports: ['polling', 'websocket'],
        allowUpgrades: true, // Allow upgrade from polling to websocket
        // Disable secure connections
        cookie: false,
        serveClient: false,
        // Connection timeout
        pingTimeout: 60000,
        pingInterval: 25000
    });
    
    io.on('connection', (socket) => {
        try {
            console.log('plugin window connected:', socket.id);
            socket.on('disconnect', (reason) => {
                try {
                    console.log('plugin window disconnected:', socket.id, reason);
                } catch (error) {
                    console.error('Error in disconnect handler:', error);
                }
            });
            socket.on('error', (error) => {
                console.error('Socket error:', error);
            });
        } catch (error) {
            console.error('Error in connection handler:', error);
        }
    });
    
    io.engine.on('connection_error', (err) => {
        console.error('Socket.IO connection error:', err);
        console.error('Error details:', err.req?.headers, err.context);
    });

    // Map to store transports by session ID. Every session gets its own McpServer (the SDK allows one
    // transport per server), all sharing one task queue and one list of connected Figma files.
    const transports: { [sessionId: string]: StreamableHTTPServerTransport } = {};
    const lastSeen: { [sessionId: string]: number } = {};
    const core = createCore(io);
    const IDLE_MS = Number(process.env.CANVAS_PILOT_SESSION_IDLE_MS) || 30 * 60 * 1000;
    // close sessions nobody has used for a while, so a client that forgot to DELETE can't pile up
    setInterval(() => {
        const now = Date.now();
        for (const [id, t] of Object.entries(transports)) {
            if (now - (lastSeen[id] || 0) > IDLE_MS) { console.log('closing idle session', id); t.close().catch(() => { }); delete transports[id]; delete lastSeen[id]; }
        }
    }, 60 * 1000);

    app.post('/mcp', async (req: express.Request, res: express.Response) => {
        try {
            // Inspector adds "Bearer" to the authorization header, so we need to strip it 

            // Check for existing session ID
            const sessionId = req.headers['mcp-session-id'] as string | undefined;
            let transport: StreamableHTTPServerTransport;

            if (sessionId && transports[sessionId]) {
                // Reuse existing transport
                transport = transports[sessionId];
                lastSeen[sessionId] = Date.now();
            } else if (!sessionId && isInitializeRequest(req.body)) {
                // New initialization request
                transport = new StreamableHTTPServerTransport({
                    sessionIdGenerator: () => generateUUID(),
                    onsessioninitialized: (sessionId) => {
                        // Store the transport by session ID
                        transports[sessionId] = transport;
                        lastSeen[sessionId] = Date.now();
                    }
                });

                // Clean up transport when closed
                transport.onclose = () => {
                    if (transport.sessionId) {
                        delete transports[transport.sessionId];
                        delete lastSeen[transport.sessionId];
                    }
                };

                const server = buildServer(core);
                await server.connect(transport as Transport);
            } else {
                // Invalid request
                res.status(400).json({
                    jsonrpc: '2.0',
                    error: {
                        code: -32000,
                        message: 'Bad Request: No valid session ID provided',
                    },
                    id: null,
                });
                return;
            }

            // Handle the request
            await transport.handleRequest(req, res, req.body);
        } catch (error) {
            console.error('Error handling MCP POST request:', error);
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: {
                        code: -32603,
                        message: 'Internal server error',
                    },
                    id: null,
                });
            }
        }
    });

    // Reusable handler for GET and DELETE requests
    const handleSessionRequest = async (req: express.Request, res: express.Response) => {
        try {
            const sessionId = req.headers['mcp-session-id'] as string | undefined;
            if (!sessionId || !transports[sessionId]) {
                res.status(400).send('Invalid or missing session ID');
                return;
            }

            const transport = transports[sessionId];
            await transport.handleRequest(req, res);
        } catch (error) {
            console.error('Error handling session request:', error);
            if (!res.headersSent) {
                res.status(500).send('Internal server error');
            }
        }
    };

    // Handle GET requests for server-to-client notifications via SSE
    app.get('/mcp', handleSessionRequest);

    // Handle DELETE requests for session termination
    app.delete('/mcp', handleSessionRequest);

    // Start the HTTP server (Socket.IO will use this)
    httpServer.listen(PORT, () => {
        console.log(`Canvas Pilot is running · MCP endpoint http://localhost:${PORT}/mcp · waiting for the Canvas Pilot plugin`);
    });

    //async each 1 second, send a message to all connected clients
    setInterval(() => {
        const files = core.socketManager.listClients().map(c => `${c.fileName} [${c.id}]`);
        console.log('Connected Figma files:', files, '· MCP sessions:', Object.keys(transports).length);
    }, 30000);
}