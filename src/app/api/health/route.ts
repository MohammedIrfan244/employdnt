import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import { resolveApiUserEmail } from "@/lib/api-auth";
import mongoose from "mongoose";

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const dbState = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
    const resolvedUser = await resolveApiUserEmail(req);

    return NextResponse.json({
      success: true,
      status: "ok",
      db: dbState,
      authenticated: Boolean(resolvedUser),
      userEmail: resolvedUser,
      endpoints: {
        auth: ["/api/auth/register", "/api/auth/session"],
        freelance: [
          "/api/freelance/clients",
          "/api/freelance/clients/check",
          "/api/freelance/clients/[id]",
          "/api/freelance/clients/[id]/snooze",
          "/api/freelance/outreach",
          "/api/freelance/outreach/[id]",
          "/api/freelance/resources",
          "/api/freelance/resources/[id]",
        ],
        jobs: [
          "/api/applications",
          "/api/applications/[id]",
          "/api/categories",
          "/api/follow-up",
          "/api/follow-up/[id]/action",
          "/api/progress/today",
          "/api/resources",
          "/api/resources/[id]",
          "/api/resumes",
          "/api/resumes/[id]",
        ],
        account: ["/api/profile", "/api/user/preferences", "/api/upload"],
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Health check failed";
    return NextResponse.json({ success: false, status: "error", error: message }, { status: 500 });
  }
}
