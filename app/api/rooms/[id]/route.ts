import { NextResponse } from "next/server";
import { deleteRoom } from "@/lib/server-store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function DELETE(_: Request, { params }: RouteContext) {
  const { id } = await params;
  const deleted = deleteRoom(id);

  if (!deleted) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }

  return new NextResponse(null, { status: 204 });
}
