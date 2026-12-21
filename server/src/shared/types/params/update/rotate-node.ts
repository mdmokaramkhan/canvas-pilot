import z from "zod";

export const RotateNodeParamsSchema = z.object({
    id: z.string().regex(/^\d*:\d*$/).describe("Node id (page:node)"),
    angle: z.number().describe("Rotation in degrees, counter-clockwise like Figma's rotation field (e.g. -12 tilts it clockwise)"),
    aroundCenter: z.boolean().optional().describe("Keep the node's centre in place (default true). False rotates around the top-left like setting .rotation"),
});

export type RotateNodeParams = z.infer<typeof RotateNodeParamsSchema>;
