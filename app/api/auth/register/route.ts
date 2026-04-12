import { NextRequest, NextResponse } from "next/server";
import { registerUser } from "@/lib/server-store";
import { hashPassword } from "@/lib/hash";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const loginId = typeof body?.loginId === "string" ? body.loginId.trim() : "";
  const displayName = typeof body?.displayName === "string" ? body.displayName.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!loginId || !displayName || !password) {
    return NextResponse.json({ error: "loginId・displayName・password は必須です" }, { status: 400 });
  }
  if (!/^[a-zA-Z0-9_-]{3,20}$/.test(loginId)) {
    return NextResponse.json(
      { error: "ユーザーIDは英数字・_・- のみ、3〜20文字で入力してください" },
      { status: 400 }
    );
  }

  const passwordHash = hashPassword(loginId, password);
  const user = await registerUser(loginId, displayName, passwordHash);
  if (!user) {
    return NextResponse.json({ error: "そのユーザーIDは既に使われています" }, { status: 409 });
  }

  return NextResponse.json({ id: user.id, loginId: user.loginId, displayName: user.displayName }, { status: 201 });
}
