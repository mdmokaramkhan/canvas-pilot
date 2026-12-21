import z from "zod";

export const CloneNodeParamsSchema = z.object({
    id: z.string().regex(/^[\w-]*:[\w;:-]*$/).describe("Node id (page:node)"),
    parentId: z.string().regex(/^[\w-]*:[\w;:-]*$/).optional().describe("Where to put the copy (default: next to the original, same parent)"),
    x: z.number().optional(), y: z.number().optional(),
    index: z.number().int().optional().describe("Position among the parent's children"),
    name: z.string().optional(),
});

export type CloneNodeParams = z.infer<typeof CloneNodeParamsSchema>;
