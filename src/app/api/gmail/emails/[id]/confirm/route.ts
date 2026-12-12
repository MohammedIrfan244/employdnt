import { NextRequest, NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { confirmEmailMatch } from "@/services/gmail.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const userEmail = await resolveApiUserEmail(request);
  if (!userEmail) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const { applySuggestedStatus, applicationId } = body;

  const result = await confirmEmailMatch(id, userEmail, {
    applySuggestedStatus: Boolean(applySuggestedStatus),
    applicationId,
  });

  if (!result) {
    return NextResponse.json({ success: false, error: "Email record not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: result,
  });
}

