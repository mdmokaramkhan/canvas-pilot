import z from "zod";

export const CreatePageParamsSchema = z.object({
    name: z.string().min(1).describe("Page name"),
    index: z.number().int().min(0).optional().describe("Position in the page list (0 = first). Omit to add at the end."),
});

export type CreatePageParams = z.infer<typeof CreatePageParamsSchema>;
