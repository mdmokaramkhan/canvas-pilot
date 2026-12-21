import z from "zod";

export const RenameNodeParamsSchema = z.object({
    id: z.string().regex(/^\d*:\d*$/).describe("Node id (page:node). Pages can be renamed too."),
    name: z.string().min(1).describe("New name"),
    expectedName: z.string().optional().describe("Optional safety check: rename only if the node's current name equals this"),
});

export type RenameNodeParams = z.infer<typeof RenameNodeParamsSchema>;
