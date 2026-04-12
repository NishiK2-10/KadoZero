import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/server-store";

export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });
  const user = await getUser(userId);
  if (!user) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json({ id: user.id, displayName: user.displayName });
}
