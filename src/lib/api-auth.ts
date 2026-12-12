import crypto from "crypto";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrimaryUserEmail } from "@/services/user.service";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Resolves the active user's email from either:
 * 1. NextAuth browser session cookie
 * 2. API Key (`x-api-key` header or `Authorization: Bearer <key>`), using:
 *    - `x-user-email` header / `?userEmail=` query param, OR
 *    - `EMPLOYDNT_DEFAULT_USER_EMAIL` env var, OR
 *    - The primary (first registered) user in MongoDB
 */
export async function resolveApiUserEmail(req?: Request): Promise<string | null> {
  // 1. Check API key first if provided on request
  if (req) {
    const configuredKey = process.env.EMPLOYDNT_API_KEY?.trim();
    const headerKey = req.headers.get("x-api-key")?.trim();
    const authHeader = req.headers.get("authorization")?.trim();
    const bearerKey =
      authHeader && authHeader.toLowerCase().startsWith("bearer ")
        ? authHeader.slice(7).trim()
        : undefined;
    const providedKey = headerKey || bearerKey;

    if (configuredKey && providedKey && safeEqual(providedKey, configuredKey)) {
      const headerEmail = req.headers.get("x-user-email")?.trim().toLowerCase();
      if (headerEmail) return headerEmail;

      try {
        const url = new URL(req.url);
        const queryEmail = url.searchParams.get("userEmail")?.trim().toLowerCase();
        if (queryEmail) return queryEmail;
      } catch {
        // ignore invalid URL
      }

      const envEmail = process.env.EMPLOYDNT_DEFAULT_USER_EMAIL?.trim().toLowerCase();
      if (envEmail) return envEmail;

      const primaryEmail = await getPrimaryUserEmail();
      if (primaryEmail) return primaryEmail.toLowerCase().trim();
    }
  }

  // 2. Fall back to browser NextAuth session
  const session = await auth();
  const sessionEmail = session?.user?.email?.toLowerCase().trim();
  return sessionEmail || null;
}

export function unauthorizedResponse() {
  return NextResponse.json(
    {
      success: false,
      error:
        "Unauthorized. Sign in via browser or pass x-api-key / Authorization Bearer token (with a registered user or x-user-email).",
    },
    { status: 401 }
  );
}
