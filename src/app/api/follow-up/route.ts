import { NextRequest, NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { getFollowUpOverview } from "@/services/follow-up.service";

export async function GET(request: NextRequest) {
  try {
    const userEmail = await resolveApiUserEmail(request);
    if (!userEmail) {
      return unauthorizedResponse();
    }

    const searchParams = request.nextUrl.searchParams;
    const clientDate = searchParams.get("clientDate") || undefined;

    const overview = await getFollowUpOverview(clientDate, userEmail);
    return NextResponse.json({ success: true, data: overview });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to fetch follow-ups";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
