import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { ZodError } from "zod";
import { ServiceError } from "@/services/errors";
import {
  getOrganiserTokenFromCookies,
  getParticipantTokenFromCookies,
} from "@/lib/security/tokens";
import { userService } from "@/services/user.service";

export function handleApiError(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof ServiceError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      { status: error.statusCode }
    );
  }
  if (error instanceof ZodError) {
    const firstIssue = error.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Invalid input data",
        code: "VALIDATION_ERROR",
        issues: error.issues,
      },
      { status: 400 }
    );
  }
  console.error("Unhandled API error:", error);
  return NextResponse.json(
    { error: "Something went wrong. Please try again.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}

export async function resolveOrganiserToken(
  req: NextRequest,
  eventId: string
): Promise<string | null> {
  const headerToken = req.headers.get("x-organiser-token");
  if (headerToken?.trim()) return headerToken.trim();
  return getOrganiserTokenFromCookies(eventId);
}

export async function resolveParticipantToken(
  req: NextRequest,
  eventId?: string
): Promise<string | null> {
  const headerToken = req.headers.get("x-participant-token");
  if (headerToken?.trim()) return headerToken.trim();
  return getParticipantTokenFromCookies(eventId);
}

export async function resolveCurrentUserId(): Promise<string | null> {
  const user = await userService.getCurrentUser();
  return user?.id ?? null;
}
