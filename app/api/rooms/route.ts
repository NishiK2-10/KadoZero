import { NextRequest, NextResponse } from "next/server";
import { getRoomsForUser } from "@/lib/server-store";

export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json([]);
  return NextResponse.json(await getRoomsForUser(userId));
}
