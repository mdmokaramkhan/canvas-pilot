import { ToolResult } from "tools/tool-result";
import { CreateTextParams } from "@shared/types";
import { getFontStyle } from "utils/get-font-style";
import { getSolidHEXColorPaint } from "utils/get-solid-color-paint";
import { serializeText } from "serialization/serialize-text";
import { buildLayer, getParent } from "utils/build-layer";

export async function createText(args: CreateTextParams): Promise<ToolResult> {
    return buildLayer(figma.createText(), async text => {
        text.x = args.x;
        text.y = args.y;

        try {
            console.log("Setting font color", args.fontColor);
            console.log("getSolidHEXColorPaint", getSolidHEXColorPaint(args.fontColor));
            text.fills = [getSolidHEXColorPaint(args.fontColor)];
        } catch (error) {
            throw new Error(`Error setting font color: ${error instanceof Error ? error.message : JSON.stringify(error)}`);
        }

        try {
            await figma.loadFontAsync({
                family: args.fontName,
                style: getFontStyle(args.fontWeight),
            });
            text.fontName = { family: args.fontName, style: getFontStyle(args.fontWeight) };
        } catch (error) {
            throw new Error(`Error loading font "${args.fontName}" with style "${getFontStyle(args.fontWeight)}": ${error instanceof Error ? error.message : JSON.stringify(error)}`);
        }

        text.fontSize = args.fontSize;

        text.name = args.name;
        text.characters = args.text;

        if (args.parentId) (await getParent(args.parentId)).appendChild(text);

        return { isError: false, content: serializeText(text) };
    });
}
