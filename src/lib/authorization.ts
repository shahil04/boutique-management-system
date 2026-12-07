import "server-only";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/auth";

export async function requireAuthenticatedPage(): Promise<void> {
  const session = await auth();
  if (!session?.user) redirect("/login");
}

export async function authenticateApiRequest(): Promise<NextResponse | null> {
  const session = await auth();
  if (session?.user) return null;
  return NextResponse.json(
    { error: "Authentication required" },
    { status: 401, headers: { "Cache-Control": "private, no-store" } }
  );
}

export function isSameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

export function rejectCrossOriginMutation(): NextResponse {
  return NextResponse.json(
    { error: "Cross-origin mutation is not allowed" },
    { status: 403, headers: { "Cache-Control": "private, no-store" } }
  );
}
