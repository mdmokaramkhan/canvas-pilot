import type { FromPluginMessage } from "@shared/types";
import type { Server, Socket } from "socket.io";
import type { Task } from "./task-manager.js";

type SocketMessage = "start-task" | "task-finished" | "task-failed";

export interface PluginClient {
    id: string;            // socket id
    fileName: string;      // figma.root.name, "unknown" for older plugin builds
    fileKey?: string | null;
    page?: string;
    connectedAt: string;
}

// Socket manager is the abstraction layer on top of socket.io.
// It keeps a list of connected Figma plugin windows (one per open file) and sends each task to ONE of them.
export class SocketManager {
    private clients = new Map<string, PluginClient>();

    constructor(server: Server) {
        this.server = server;

        this.server.on('connection', (socket: Socket) => {
            this.clients.set(socket.id, { id: socket.id, fileName: 'unknown', connectedAt: new Date().toISOString() });

            socket.on('register', (info: Partial<PluginClient>) => {
                const c = this.clients.get(socket.id);
                if (c) Object.assign(c, { fileName: info.fileName || 'unknown', fileKey: info.fileKey ?? null, page: info.page });
                console.log('plugin registered:', socket.id, info.fileName);
            });
            socket.on('disconnect', () => { this.clients.delete(socket.id); });

            socket.on('task-finished', (data: FromPluginMessage) => {
                try { this._onTaskFinishedCallback?.(data); } catch (error) { console.error('Error in task-finished handler:', error); }
            });
            socket.on('task-failed', (data: FromPluginMessage) => {
                try { this._onTaskErrorCallback?.(data); } catch (error) { console.error('Error in task-failed handler:', error); }
            });
        });
    }

    public listClients(): PluginClient[] {
        return Array.from(this.clients.values());
    }

    /** Find clients whose file name matches (exact first, then case-insensitive contains), or by socket id. */
    public findClients(query: string): PluginClient[] {
        const all = this.listClients();
        const byId = all.filter(c => c.id === query);
        if (byId.length) return byId;
        const exact = all.filter(c => c.fileName === query);
        if (exact.length) return exact;
        const q = query.toLowerCase();
        return all.filter(c => c.fileName.toLowerCase().includes(q));
    }

    /** Send a task to exactly one plugin window. Returns an error message when it can't be routed safely. */
    public sendTask(task: Task): string | null {
        const all = this.listClients();
        let to: PluginClient | undefined;
        if (task.target) {
            to = this.clients.get(task.target);
            if (!to) return `The selected Figma file is no longer connected. Connected: ${this.describe(all)}. Call select-file again.`;
        } else if (all.length === 1) {
            to = all[0];
        } else if (all.length === 0) {
            return 'No Figma plugin is connected. Open the "Canvas Pilot" plugin in the file you want to work on.';
        } else {
            return `${all.length} Figma files are connected (${this.describe(all)}). Call select-file first so changes go to the right file.`;
        }
        if (!to) return 'No Figma plugin is connected.';
        this.server.to(to.id).emit('start-task', task);
        return null;
    }

    private describe(all: PluginClient[]) {
        return all.map(c => `"${c.fileName}" [${c.id}]`).join(', ') || 'none';
    }

    public sendMessage(message: SocketMessage, data: any) {
        this.server.emit(message, data);
    }

    private server: Server;

    private _onTaskFinishedCallback?: (task: FromPluginMessage) => void;
    public onTaskFinished(callback: (task: FromPluginMessage) => void) { this._onTaskFinishedCallback = callback; }

    private _onTaskErrorCallback?: (task: FromPluginMessage) => void;
    public onTaskError(callback: (task: FromPluginMessage) => void) { this._onTaskErrorCallback = callback; }
}
