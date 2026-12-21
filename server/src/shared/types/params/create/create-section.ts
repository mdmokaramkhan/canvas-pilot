import z from "zod";

export const CreateSectionParamsSchema = z.object({
    name: z.string().min(1).describe("Section name (shown as its title on the canvas)"),
    x: z.number(), y: z.number(), width: z.number().positive(), height: z.number().positive(),
    parentId: z.string().regex(/^\d*:\d*$/).optional().describe("Page or section to put it in (default: current page)"),
});

export type CreateSectionParams = z.infer<typeof CreateSectionParamsSchema>;
