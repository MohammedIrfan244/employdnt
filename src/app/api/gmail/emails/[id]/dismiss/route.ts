import { NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { dismissDetectedEmail } from "@/services/gmail.service";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  const userEmail = await resolveApiUserEmail(request);
  if (!userEmail) {
    return unauthorizedResponse();
  }

  const { id } = await params;
  const result = await dismissDetectedEmail(id, userEmail);

  if (!result) {
    return NextResponse.json({ success: false, error: "Email record not found" }, { status: 404 });
  }

  return NextResponse.json({
    success: true,
    data: result,
  });
}

