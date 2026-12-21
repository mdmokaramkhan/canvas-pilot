import { z } from "zod";

export const CombineAsVariantsParamsSchema = z.object({
    ids: z.array(z.string().regex(/^\d*:\d*$/)).min(1).describe("Component ids to combine. Name them like 'Active=1' to define the variant property."),
    name: z.string().describe("Component set name"),
    parentId: z.string().regex(/^\d*:\d*$/).optional().describe("Parent for the set (defaults to the first component's parent)"),
});

export type CombineAsVariantsParams = z.infer<typeof CombineAsVariantsParamsSchema>;
