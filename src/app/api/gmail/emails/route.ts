import { NextRequest, NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { getDetectedEmails } from "@/services/gmail.service";

export async function GET(request: NextRequest) {
  const userEmail = await resolveApiUserEmail(request);
  if (!userEmail) {
    return unauthorizedResponse();
  }

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status") as "pending" | "confirmed" | "dismissed" | null;
  const limitParam = searchParams.get("limit");

  const emails = await getDetectedEmails(userEmail, {
    status: statusParam || undefined,
    limit: limitParam ? parseInt(limitParam, 10) : 20,
  });

  return NextResponse.json({
    success: true,
    data: emails,
  });
}

