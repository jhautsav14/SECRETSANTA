import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { participantService } from "@/services/participant.service";
import { handleApiError } from "@/lib/utils/api-response";

const verifySchema = z.object({
  joinCode: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 4, "Enter the 4-digit event code"),
});

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await ctx.params;
    const body = await req.json();
    const { joinCode } = verifySchema.parse(body);
    const valid = await participantService.verifyJoinCode(slug, joinCode);

    if (!valid) {
      return NextResponse.json(
        { error: "Incorrect 4-digit event code" },
        { status: 403 }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error) {
    return handleApiError(error);
  }
}
