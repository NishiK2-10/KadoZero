import { NextRequest, NextResponse } from "next/server";
import { getRooms, addRoom } from "@/lib/server-store";

export async function GET() {
  return NextResponse.json(await getRooms());
}

export async function POST(req: NextRequest) {
  const { title } = await req.json();
  if (!title) return NextResponse.json({ error: "title is required" }, { status: 400 });
  const room = await addRoom(title);
  return NextResponse.json(room, { status: 201 });
}
