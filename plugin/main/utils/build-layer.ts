import { ToolResult } from "tools/tool-result";

/** Runs the steps that set up a new layer. If any step throws, the layer is removed so failed calls leave nothing on the page. */
export async function buildLayer<T extends SceneNode>(layer: T, build: (layer: T) => Promise<ToolResult>): Promise<ToolResult> {
    try {
        return await build(layer);
    } catch (error) {
        layer.remove();
        throw error;
    }
}

export async function getParent(id: string): Promise<BaseNode & ChildrenMixin> {
    const parent = await figma.getNodeByIdAsync(id);
    if (!parent) throw new Error("Parent node not found");
    if (!("appendChild" in parent)) throw new Error(`Parent ${id} is a ${parent.type}, which can't hold layers`);
    return parent as BaseNode & ChildrenMixin;
}
