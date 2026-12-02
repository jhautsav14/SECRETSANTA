import { NextResponse } from "next/server";
import { connection } from "next/server";
import { userService } from "@/services/user.service";
import { handleApiError } from "@/lib/utils/api-response";

export async function GET() {
  try {
    await connection();
    const user = await userService.getCurrentUser();
    if (!user) {
      return NextResponse.json({ user: null, events: [] });
    }
    const events = await userService.listMyEvents(user.id);
    return NextResponse.json({ user, events });
  } catch (error) {
    return handleApiError(error);
  }
}
