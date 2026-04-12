"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { AuthModal } from "@/components/AuthModal";

interface Friend {
  id: string;
  displayName: string;
}

interface Room {
  id: string;
  title: string;
  type: "dm" | "group";
  lastMessageAt: string;
  lastMessagePreview: string;
}

export default function HomePage() {
  const router = useRouter();
  const { userName, userId, setUserName, setUserId, setLoginId, logout } = useAppStore();

  const [mounted, setMounted] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [friendInput, setFriendInput] = useState("");
  const [friendError, setFriendError] = useState("");
  const [isAddingFriend, setIsAddingFriend] = useState(false);
  const [showGroupForm, setShowGroupForm] = useState(false);
  const [groupTitle, setGroupTitle] = useState("");
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);

  const fetchRooms = useCallback(async () => {
    if (!userId) return;
    const res = await fetch("/api/rooms", { headers: { "x-user-id": userId } }).catch(() => null);
    if (res?.ok) setRooms(await res.json());
  }, [userId]);

  const fetchFriends = useCallback(async () => {
    if (!userId) return;
    const res = await fetch("/api/friends", { headers: { "x-user-id": userId } }).catch(() => null);
    if (res?.ok) setFriends(await res.json());
  }, [userId]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!userId) return;
    fetchRooms();
    fetchFriends();
    const interval = setInterval(fetchRooms, 3000);
    return () => clearInterval(interval);
  }, [userId, fetchRooms, fetchFriends]);

  const handleAuth = ({ userId: uid, loginId, displayName }: { userId: string; loginId: string; displayName: string }) => {
    setUserId(uid);
    setLoginId(loginId);
    setUserName(displayName);
  };

  const handleAddFriend = async (e: React.BaseSyntheticEvent) => {
    e.preventDefault();
    const friendLoginId = friendInput.trim();
    if (!friendLoginId || isAddingFriend || !userId) return;
    setIsAddingFriend(true);
    setFriendError("");
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ friendLoginId }),
      });
      if (res.ok) {
        setFriendInput("");
        await fetchFriends();
        await fetchRooms();
      } else {
        const data = await res.json();
        setFriendError(data.error ?? "追加に失敗しました");
      }
    } catch {
      setFriendError("通信エラー");
    } finally {
      setIsAddingFriend(false);
    }
  };

  const handleCreateGroup = async (e: React.BaseSyntheticEvent) => {
    e.preventDefault();
    if (!groupTitle.trim() || selectedFriendIds.length < 2 || isCreatingGroup || !userId) return;
    setIsCreatingGroup(true);
    try {
      const res = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": userId },
        body: JSON.stringify({ title: groupTitle.trim(), memberUserIds: selectedFriendIds }),
      });
      if (res.ok) {
        const room: Room = await res.json();
        setShowGroupForm(false);
        setGroupTitle("");
        setSelectedFriendIds([]);
        router.push(`/chat/${room.id}`);
      }
    } catch {
      // ignore
    } finally {
      setIsCreatingGroup(false);
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    if (deletingRoomId || !userId) return;
    if (!window.confirm(`「${room.title}」を削除しますか？`)) return;
    setDeletingRoomId(room.id);
    try {
      const res = await fetch(`/api/rooms/${room.id}`, {
        method: "DELETE",
        headers: { "x-user-id": userId },
      });
      if (res.status === 204) setRooms((prev) => prev.filter((r) => r.id !== room.id));
    } catch {
      // ignore
    } finally {
      setDeletingRoomId(null);
    }
  };

  const toggleFriendSelect = (id: string) =>
    setSelectedFriendIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#FAFAF9" }}>
      {!userId && <AuthModal onAuth={handleAuth} />}

      {/* ヘッダー */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-gray-100 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-gray-900">KadoZero</h1>
            <p className="text-xs text-gray-400 mt-0.5">世界一やさしいチャット</p>
          </div>
          {userName && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1">{userName}</span>
              <button
                onClick={logout}
                className="text-xs text-gray-300 hover:text-gray-500 transition-colors"
              >
                ログアウト
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-5">
        {userId && (
          <>
            {/* 友達追加 */}
            <section>
              <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">友達追加</h2>
              <form onSubmit={handleAddFriend} className="flex gap-2">
                <input
                  type="text"
                  value={friendInput}
                  onChange={(e) => { setFriendInput(e.target.value); setFriendError(""); }}
                  placeholder="相手のユーザーIDを入力…"
                  className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-white"
                />
                <button
                  type="submit"
                  disabled={!friendInput.trim() || isAddingFriend}
                  className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white text-sm font-medium transition-colors shrink-0"
                >
                  {isAddingFriend ? "…" : "追加"}
                </button>
              </form>
              {friendError && <p className="text-xs text-red-500 mt-1 ml-1">{friendError}</p>}
              {friends.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {friends.map((f) => (
                    <span key={f.id} className="text-xs bg-blue-50 text-blue-600 rounded-full px-2.5 py-1">
                      {f.displayName}
                    </span>
                  ))}
                </div>
              )}
            </section>

            {/* グループ作成 */}
            {friends.length >= 2 && (
              <section>
                {!showGroupForm ? (
                  <button
                    onClick={() => setShowGroupForm(true)}
                    className="w-full text-left text-xs text-gray-400 bg-white border border-dashed border-gray-200 rounded-xl px-4 py-3 hover:border-blue-300 transition-colors"
                  >
                    ＋ グループを作成…
                  </button>
                ) : (
                  <form
                    onSubmit={handleCreateGroup}
                    className="bg-white border border-gray-100 rounded-2xl p-4 space-y-3"
                  >
                    <h3 className="text-sm font-medium text-gray-900">グループを作成</h3>
                    <input
                      type="text"
                      value={groupTitle}
                      onChange={(e) => setGroupTitle(e.target.value)}
                      placeholder="グループ名"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-300"
                    />
                    <div className="space-y-1">
                      <p className="text-xs text-gray-400 mb-1">メンバーを選択（2人以上）</p>
                      {friends.map((f) => (
                        <label key={f.id} className="flex items-center gap-2 py-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedFriendIds.includes(f.id)}
                            onChange={() => toggleFriendSelect(f.id)}
                            className="rounded"
                          />
                          <span className="text-sm text-gray-800">{f.displayName}</span>
                        </label>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => { setShowGroupForm(false); setSelectedFriendIds([]); setGroupTitle(""); }}
                        className="flex-1 py-2 rounded-xl border border-gray-200 text-sm text-gray-500"
                      >
                        キャンセル
                      </button>
                      <button
                        type="submit"
                        disabled={!groupTitle.trim() || selectedFriendIds.length < 2 || isCreatingGroup}
                        className="flex-1 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white text-sm font-medium transition-colors"
                      >
                        {isCreatingGroup ? "作成中…" : "作成"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            )}

            {/* ルーム一覧 */}
            <section>
              <h2 className="text-xs font-medium text-gray-400 uppercase tracking-wide mb-2">チャット</h2>
              {rooms.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <div className="text-3xl mb-3">💬</div>
                  <div className="text-sm">友達を追加するとDMが始まります</div>
                </div>
              ) : (
                <div className="space-y-2">
                  {rooms.map((room) => (
                    <div
                      key={room.id}
                      className="bg-white rounded-2xl border border-gray-100 px-4 py-3.5 hover:border-blue-200 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => router.push(`/chat/${room.id}`)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <div className="flex items-center gap-2 mb-0.5">
                            <span
                              className={`text-[10px] font-medium rounded-full px-1.5 py-0.5 shrink-0 ${
                                room.type === "dm"
                                  ? "bg-blue-50 text-blue-500"
                                  : "bg-purple-50 text-purple-500"
                              }`}
                            >
                              {room.type === "dm" ? "DM" : "グループ"}
                            </span>
                            <span className="font-medium text-sm text-gray-900 truncate">{room.title}</span>
                            <span className="ml-auto text-xs text-gray-400 shrink-0">
                              {new Date(room.lastMessageAt).toLocaleTimeString("ja-JP", {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                          {room.lastMessagePreview && (
                            <p className="text-xs text-gray-400 truncate">{room.lastMessagePreview}</p>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(room)}
                          disabled={deletingRoomId === room.id}
                          className="shrink-0 text-xs rounded-lg border border-red-200 px-2.5 py-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50"
                          aria-label={`${room.title} を削除`}
                        >
                          {deletingRoomId === room.id ? "…" : "削除"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
