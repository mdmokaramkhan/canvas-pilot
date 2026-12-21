import { CreatePageParams } from "@shared/types";
import { ToolResult } from "tools/tool-result";

export async function createPage(args: CreatePageParams): Promise<ToolResult> {
    let page: PageNode;
    try {
        page = figma.createPage();
    } catch (e) {
        return { isError: true, content: `Couldn't add a page (plan page limit?): ${e instanceof Error ? e.message : String(e)}` };
    }
    page.name = args.name;
    if (args.index !== undefined) {
        figma.root.insertChild(Math.min(args.index, figma.root.children.length - 1), page);
    }
    return { isError: false, content: { id: page.id, name: page.name, index: figma.root.children.indexOf(page) } };
}
