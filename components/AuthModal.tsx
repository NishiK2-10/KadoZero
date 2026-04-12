"use client";

import { useState } from "react";

interface AuthResult {
  userId: string;
  loginId: string;
  displayName: string;
}

interface AuthModalProps {
  onAuth: (result: AuthResult) => void;
}

export function AuthModal({ onAuth }: AuthModalProps) {
  const [tab, setTab] = useState<"register" | "login">("register");

  // 新規登録
  const [regLoginId, setRegLoginId] = useState("");
  const [regDisplayName, setRegDisplayName] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regError, setRegError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);

  // ログイン
  const [loginIdVal, setLoginIdVal] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleRegister = async (e: React.BaseSyntheticEvent) => {
    e.preventDefault();
    if (!regLoginId.trim() || !regDisplayName.trim() || !regPassword || isRegistering) return;
    setIsRegistering(true);
    setRegError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: regLoginId.trim(), displayName: regDisplayName.trim(), password: regPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        onAuth({ userId: data.id, loginId: data.loginId, displayName: data.displayName });
      } else {
        setRegError(data.error ?? "登録に失敗しました");
      }
    } catch {
      setRegError("通信エラー");
    } finally {
      setIsRegistering(false);
    }
  };

  const handleLogin = async (e: React.BaseSyntheticEvent) => {
    e.preventDefault();
    if (!loginIdVal.trim() || !loginPassword || isLoggingIn) return;
    setIsLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId: loginIdVal.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        onAuth({ userId: data.id, loginId: data.loginId, displayName: data.displayName });
      } else {
        setLoginError(data.error ?? "ログインに失敗しました");
      }
    } catch {
      setLoginError("通信エラー");
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        {/* ロゴ */}
        <div className="text-center mb-5">
          <div className="text-2xl mb-1">✦</div>
          <h2 className="text-lg font-semibold text-gray-900">KadoZero</h2>
          <p className="text-xs text-gray-400 mt-0.5">世界一やさしいチャット</p>
        </div>

        {/* タブ */}
        <div className="flex bg-gray-100 rounded-xl p-1 mb-5">
          <button
            className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              tab === "register" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400"
            }`}
            onClick={() => setTab("register")}
          >
            新規登録
          </button>
          <button
            className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              tab === "login" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400"
            }`}
            onClick={() => setTab("login")}
          >
            ログイン
          </button>
        </div>

        {tab === "register" ? (
          <form onSubmit={handleRegister} className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">
                ユーザーID <span className="text-gray-300">（英数字・_・- / 3〜20文字）</span>
              </label>
              <input
                type="text"
                value={regLoginId}
                onChange={(e) => { setRegLoginId(e.target.value); setRegError(""); }}
                placeholder="例: tanaka_yu"
                autoFocus
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
              />
              <p className="text-[10px] text-gray-300 mt-1 ml-1">ログインに使用します。友達には表示されません。</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">表示名</label>
              <input
                type="text"
                value={regDisplayName}
                onChange={(e) => { setRegDisplayName(e.target.value); setRegError(""); }}
                placeholder="例: 田中"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
              />
              <p className="text-[10px] text-gray-300 mt-1 ml-1">チャットで友達に表示される名前です。</p>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">パスワード</label>
              <input
                type="password"
                value={regPassword}
                onChange={(e) => { setRegPassword(e.target.value); setRegError(""); }}
                placeholder="パスワードを設定"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
              />
              <p className="text-[10px] text-gray-300 mt-1 ml-1">セキュリティ未対策のため、普段使用するパスワードは使用しないでください。</p>
            </div>
            {regError && <p className="text-xs text-red-500 ml-1">{regError}</p>}
            <button
              type="submit"
              disabled={!regLoginId.trim() || !regDisplayName.trim() || !regPassword || isRegistering}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white rounded-xl py-3 text-sm font-medium transition-colors mt-1"
            >
              {isRegistering ? "登録中…" : "登録してはじめる"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">ユーザーID</label>
              <input
                type="text"
                value={loginIdVal}
                onChange={(e) => { setLoginIdVal(e.target.value); setLoginError(""); }}
                placeholder="登録したユーザーID"
                autoFocus
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
              />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">パスワード</label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => { setLoginPassword(e.target.value); setLoginError(""); }}
                placeholder="パスワード"
                className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
              />
            </div>
            {loginError && <p className="text-xs text-red-500 ml-1">{loginError}</p>}
            <button
              type="submit"
              disabled={!loginIdVal.trim() || !loginPassword || isLoggingIn}
              className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white rounded-xl py-3 text-sm font-medium transition-colors mt-1"
            >
              {isLoggingIn ? "確認中…" : "ログイン"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
