import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { AuthError, updateDisplayName } from "@/lib/users";

/** Signed-in users can update their preferred first name (greeting). */
export async function PATCH(req: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body: { displayName?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const displayName = body.displayName?.trim() ?? "";
  if (!displayName) {
    return NextResponse.json(
      { error: "Preferred first name is required" },
      { status: 400 },
    );
  }

  try {
    const user = await updateDisplayName({
      userId: session.id,
      displayName,
    });
    return NextResponse.json({ user });
  } catch (err) {
    if (err instanceof AuthError) {
      const status = err.code === "user_not_found" ? 404 : 400;
      return NextResponse.json({ error: err.message, code: err.code }, { status });
    }
    throw err;
  }
}
