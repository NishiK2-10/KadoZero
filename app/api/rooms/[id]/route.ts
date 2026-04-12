import { NextRequest, NextResponse } from "next/server";
import { isParticipant, deleteRoom } from "@/lib/server-store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });
  if (!(await isParticipant(id, userId))) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  await deleteRoom(id);
  return new NextResponse(null, { status: 204 });
}
