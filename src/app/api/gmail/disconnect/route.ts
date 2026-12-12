import { NextRequest, NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { disconnectGmail } from "@/services/user.service";

export async function POST(req: NextRequest) {
  const userEmail = await resolveApiUserEmail(req);
  if (!userEmail) {
    return unauthorizedResponse();
  }

  await disconnectGmail(userEmail);

  return NextResponse.json({
    success: true,
    message: "Gmail account disconnected successfully",
  });
}

