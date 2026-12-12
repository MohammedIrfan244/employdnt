import { NextRequest, NextResponse } from "next/server";
import { resolveApiUserEmail, unauthorizedResponse } from "@/lib/api-auth";
import { getUserByEmail } from "@/services/user.service";

export async function GET(req: NextRequest) {
  const userEmail = await resolveApiUserEmail(req);
  if (!userEmail) {
    return unauthorizedResponse();
  }

  const user = await getUserByEmail(userEmail);

  return NextResponse.json({
    success: true,
    data: {
      connected: Boolean(user?.gmailConnected),
      gmailEmail: user?.gmailEmail || null,
      lastSyncedAt: user?.gmailLastSyncedAt || null,
    },
  });
}

