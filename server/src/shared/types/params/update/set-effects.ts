import z from "zod";

const EffectSchema = z.object({
    type: z.enum(["DROP_SHADOW", "INNER_SHADOW", "LAYER_BLUR", "BACKGROUND_BLUR"]),
    color: z.string().regex(/^#([0-9a-fA-F]{8})$/).optional().describe("RGBA hex for shadows, e.g. #00000040"),
    x: z.number().optional(), y: z.number().optional(),
    blur: z.number().min(0).describe("Blur radius"),
    spread: z.number().optional(),
});

export const SetEffectsParamsSchema = z.object({
    id: z.string().regex(/^\d*:\d*$/).describe("Node id (page:node)"),
    effects: z.array(EffectSchema).describe("Replaces the node's effects; [] clears them"),
});

export type SetEffectsParams = z.infer<typeof SetEffectsParamsSchema>;
