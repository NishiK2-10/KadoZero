import { NextRequest, NextResponse } from "next/server";
import { getUser, isFriend, createGroupRoom } from "@/lib/server-store";

export async function POST(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });

  const body = await req.json();
  const { title, memberUserIds } = body;
  if (typeof title !== "string" || !title.trim() || !Array.isArray(memberUserIds)) {
    return NextResponse.json({ error: "title and memberUserIds are required" }, { status: 400 });
  }

  // 重複排除 + 自分を必ず含める
  const allIds = Array.from(new Set([userId, ...memberUserIds]));
  if (allIds.length < 3) {
    return NextResponse.json({ error: "グループは自分を含め3人以上必要です" }, { status: 400 });
  }

  // 自分以外の全員が友達であることを確認
  for (const memberId of allIds.filter((id) => id !== userId)) {
    const user = await getUser(memberId);
    if (!user) return NextResponse.json({ error: `user ${memberId} not found` }, { status: 400 });
    if (!(await isFriend(userId, memberId))) {
      return NextResponse.json({ error: `${user.displayName} はあなたの友達ではありません` }, { status: 400 });
    }
  }

  const room = await createGroupRoom(title.trim(), allIds);
  return NextResponse.json(room, { status: 201 });
}
