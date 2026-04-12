import { NextRequest, NextResponse } from "next/server";
import { getMessages, addMessage, isParticipant } from "@/lib/server-store";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });
  if (!(await isParticipant(id, userId))) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }
  const after = req.nextUrl.searchParams.get("after") ?? undefined;
  return NextResponse.json(await getMessages(id, after));
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });
  if (!(await isParticipant(id, userId))) {
    return NextResponse.json({ error: "room not found" }, { status: 404 });
  }
  const body = await req.json();
  const { senderName, content, originalContent, wasAiSuggested } = body;
  if (!senderName || !content) {
    return NextResponse.json({ error: "senderName and content are required" }, { status: 400 });
  }
  const message = await addMessage({
    roomId: id,
    senderName,
    content,
    originalContent: originalContent ?? content,
    wasAiSuggested: wasAiSuggested ?? false,
  });
  return NextResponse.json(message, { status: 201 });
}
