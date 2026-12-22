import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TaskManager, SessionTasks } from "./task-manager.js";
import { registerSessionTools } from "./tools/session.js";
import { registerExtraTools } from "./tools/extra.js";
import type { Server } from "socket.io";
import { SocketManager } from "./socket-manager.js";
import { Orchestrator } from "./orchestrator.js";
import { logFailures } from "./failure-log.js";
import { getSelection } from "./tools/read/get-selection.js";
import { getNodeInfo } from "./tools/read/get-node-info.js";
import { createRectangle } from "./tools/create/create-rectangle.js";
import { moveNode } from "./tools/update/move-node.js";
import { resizeNode } from "./tools/update/resize-node.js";
import { scaleNode } from "./tools/update/scale-node.js";
import { renameNode } from "./tools/update/rename-node.js";
import { createPage } from "./tools/create/create-page.js";
import { createSection } from "./tools/create/create-section.js";
import { rotateNode } from "./tools/update/rotate-node.js";
import { setEffects } from "./tools/update/set-effects.js";
import { setGradientFill } from "./tools/update/set-gradient-fill.js";
import { deleteNode } from "./tools/delete/delete-node.js";
import { cloneNode } from "./tools/create/clone-node.js";
import { createFrame } from "./tools/create/create-frame.js";
import { createText } from "./tools/create/create-text.js";
import { setFillColor } from "./tools/update/set-fill-color.js";
import { setStrokeColor } from "./tools/update/set-stroke-color.js";
import { setCornerRadius } from "./tools/update/set-corner-radius.js";
import { setLayout } from "./tools/update/set-layout.js";
import { getAllComponents } from "./tools/read/get-all-components.js";
import { createInstance } from "./tools/create/create-instance.js";
import { addComponentProperty } from "./tools/create/add-component-property.js";
import { editComponentProperty } from "./tools/update/edit-component-property.js";
import { deleteComponentProperty } from "./tools/delete/delete-component-property.js";
import { setInstanceProperties } from "./tools/update/set-instance-properties.js";
import { createComponent } from "./tools/create/create-component.js";
import { combineAsVariants } from "./tools/create/combine-as-variants.js";
import { setParentId } from "./tools/update/set-parent-id.js";
import { setNodeComponentPropertyReferences } from "./tools/update/set-node-component-property-references.js";
import { getPages } from "./tools/read/get-pages.js";
import { createImage } from "./tools/create/create-image.js";
import { addPrototypeLink } from "./tools/create/add-prototype-link.js";

export interface Core { taskManager: TaskManager; socketManager: SocketManager; }

/** Shared by every MCP session: one task queue and one socket server for the Figma plugin windows. */
export function createCore(server: Server): Core {
    const taskManager = new TaskManager();
    const socketManager = new SocketManager(server);
    new Orchestrator(socketManager, taskManager);
    return { taskManager, socketManager };
}

/** Backwards-compatible: a core plus one MCP server (used by the stdio transport). */
export async function getServer(server: Server): Promise<McpServer> {
    return buildServer(createCore(server));
}

/** One McpServer per MCP session (the SDK binds a server to a single transport). */
export function buildServer(core: Core): McpServer {
    const session = new SessionTasks(core.taskManager);
    const taskManager = session;

    const mcpServer = new McpServer({
        name: `canvas-pilot`,
        description: "Canvas Pilot: read and build Figma designs from AI agents",
        version: "1.0.0",
    });
 
    logFailures(mcpServer, () => {
        const files = core.socketManager.listClients();
        return (session.target ? files.find(c => c.id === session.target) : files.length === 1 ? files[0] : undefined)?.fileName;
    });

    // Register tools

    // Create tools
    createRectangle(mcpServer, taskManager);
    cloneNode(mcpServer, taskManager);
    createFrame(mcpServer, taskManager);
    createText(mcpServer, taskManager);
    createInstance(mcpServer, taskManager);
    addComponentProperty(mcpServer, taskManager);
    createComponent(mcpServer, taskManager);
    combineAsVariants(mcpServer, taskManager);
    createImage(mcpServer, taskManager);
    addPrototypeLink(mcpServer, taskManager);
    createPage(mcpServer, taskManager);
    createSection(mcpServer, taskManager);
    // Read tools
    getSelection(mcpServer, taskManager);
    getNodeInfo(mcpServer, taskManager);
    getAllComponents(mcpServer, taskManager);
    getPages(mcpServer, taskManager);

    // Update tools
    moveNode(mcpServer, taskManager);
    resizeNode(mcpServer, taskManager);
    scaleNode(mcpServer, taskManager);
    renameNode(mcpServer, taskManager);
    rotateNode(mcpServer, taskManager);
    setEffects(mcpServer, taskManager);
    setGradientFill(mcpServer, taskManager);
    setFillColor(mcpServer, taskManager);
    setStrokeColor(mcpServer, taskManager);
    setCornerRadius(mcpServer, taskManager);
    setLayout(mcpServer, taskManager);
    editComponentProperty(mcpServer, taskManager);
    setInstanceProperties(mcpServer, taskManager);
    setParentId(mcpServer, taskManager);
    setNodeComponentPropertyReferences(mcpServer, taskManager);
    // Delete tools
    deleteNode(mcpServer, taskManager);
    deleteComponentProperty(mcpServer, taskManager);

    // Session, file targeting and the extended tool set
    registerSessionTools(mcpServer, session, core.socketManager);
    registerExtraTools(mcpServer, taskManager);

    return mcpServer;
}
