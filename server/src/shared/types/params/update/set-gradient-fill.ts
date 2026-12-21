import z from "zod";

export const SetGradientFillParamsSchema = z.object({
    id: z.string().regex(/^\d*:\d*$/).describe("Node id (page:node)"),
    type: z.enum(["LINEAR", "RADIAL"]).optional().describe("Default LINEAR"),
    angle: z.number().optional().describe("LINEAR direction in degrees: 0 = left to right, 90 = top to bottom"),
    stops: z.array(z.object({ position: z.number().min(0).max(1), color: z.string().regex(/^#([0-9a-fA-F]{8})$/) })).min(2),
});

export type SetGradientFillParams = z.infer<typeof SetGradientFillParamsSchema>;
