import z from "zod";

export const ScaleNodeParamsSchema = z.object({
    id: z.string().describe("Node id"),
    scale: z.number().positive().describe("Scale factor, e.g. 0.85 for 85%. Scales the node and all its children (Figma rescale), unlike resize-node which only changes the bounding box."),
});

export type ScaleNodeParams = z.infer<typeof ScaleNodeParamsSchema>;
