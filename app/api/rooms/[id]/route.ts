import { NextRequest, NextResponse } from "next/server";
import { roomExists, deleteRoom } from "@/lib/server-store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  if (!(await roomExists(id))) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }
  await deleteRoom(id);
  return new NextResponse(null, { status: 204 });
}
