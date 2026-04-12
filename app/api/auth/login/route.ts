import { NextRequest, NextResponse } from "next/server";
import { loginUser } from "@/lib/server-store";
import { hashPassword } from "@/lib/hash";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!loginId || !password) {
    return NextResponse.json({ error: "loginId と password は必須です" }, { status: 400 });
  }

  const user = await loginUser(loginId);
  if (!user) {
    return NextResponse.json({ error: "ユーザーIDまたはパスワードが違います" }, { status: 401 });
  }

  const hash = hashPassword(loginId, password);
  if (hash !== user.passwordHash) {
    return NextResponse.json({ error: "ユーザーIDまたはパスワードが違います" }, { status: 401 });
  }

  return NextResponse.json({ id: user.id, loginId: user.loginId, displayName: user.displayName });
}
