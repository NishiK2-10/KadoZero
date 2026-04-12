import { NextRequest, NextResponse } from "next/server";
import { getUser, getUserByLoginId, addFriend, getFriendIds, getOrCreateDmRoom } from "@/lib/server-store";

export async function GET(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json([]);
  const friendIds = await getFriendIds(userId);
  const friends = await Promise.all(friendIds.map((id) => getUser(id)));
  // loginId は返さない（非公開）
  return NextResponse.json(
    friends.filter(Boolean).map((f) => ({ id: f!.id, displayName: f!.displayName }))
  );
}

export async function POST(req: NextRequest) {
  const userId = req.headers.get("x-user-id");
  if (!userId) return NextResponse.json({ error: "x-user-id required" }, { status: 401 });

  const body = await req.json();
  const friendLoginId = typeof body?.friendLoginId === "string" ? body.friendLoginId.trim() : "";
  if (!friendLoginId) {
    return NextResponse.json({ error: "friendLoginId は必須です" }, { status: 400 });
  }

  const me = await getUser(userId);
  if (!me) return NextResponse.json({ error: "your user not found" }, { status: 404 });

  if (me.loginId.toLowerCase() === friendLoginId.toLowerCase()) {
    return NextResponse.json({ error: "自分を追加することはできません" }, { status: 400 });
  }

  const friend = await getUserByLoginId(friendLoginId);
  if (!friend) return NextResponse.json({ error: "ユーザーIDが見つかりません" }, { status: 404 });

  await addFriend(userId, friend.id);
  const room = await getOrCreateDmRoom(userId, friend.id);

  return NextResponse.json({ friend: { id: friend.id, displayName: friend.displayName }, room });
}
