"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { UsernamePrompt } from "@/components/UsernamePrompt";

interface Room {
  id: string;
  title: string;
  lastMessageAt: string;
  lastMessagePreview: string;
}

export default function HomePage() {
  const router = useRouter();
  const { userName, setUserName } = useAppStore();
  const [mounted, setMounted] = useState(false);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await fetch("/api/rooms");
      if (res.ok) setRooms(await res.json());
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    fetchRooms();
    const interval = setInterval(fetchRooms, 3000);
    return () => clearInterval(interval);
  }, [fetchRooms]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newRoomTitle.trim();
    if (!title || isCreating) return;
    setIsCreating(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });
      if (res.ok) {
        const room = await res.json();
        setNewRoomTitle("");
        router.push(`/chat/${room.id}`);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteRoom = async (room: Room) => {
    if (deletingRoomId) return;
    const confirmed = window.confirm(`「${room.title}」を削除しますか？\nこの操作は取り消せません。`);
    if (!confirmed) return;

    setDeletingRoomId(room.id);
    try {
      const res = await fetch(`/api/rooms/${room.id}`, { method: "DELETE" });
      if (res.status === 204) {
        setRooms((prev) => prev.filter((r) => r.id !== room.id));
        return;
      }
      alert("ルームの削除に失敗しました。");
    } catch {
      alert("通信エラーで削除できませんでした。");
    } finally {
      setDeletingRoomId(null);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#FAFAF9" }}>
      {!userName && <UsernamePrompt onConfirm={setUserName} />}

      {/* ヘッダー */}
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm border-b border-gray-100 px-4 py-4">
        <div className="max-w-lg mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-gray-900">KadoZero</h1>
            <p className="text-xs text-gray-400 mt-0.5">本音が届く，関係が壊れない</p>
          </div>
          {userName && (
            <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1">{userName}</span>
          )}
        </div>
      </header>

      {/* 新規ルーム作成 */}
      <div className="max-w-lg mx-auto px-4 pt-4">
        <form onSubmit={handleCreateRoom} className="flex gap-2">
          <input
            type="text"
            value={newRoomTitle}
            onChange={(e) => setNewRoomTitle(e.target.value)}
            placeholder="新しいルーム名を入力…"
            className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 bg-white"
          />
          <button
            type="submit"
            disabled={!newRoomTitle.trim() || isCreating}
            className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 flex items-center justify-center text-white text-lg font-light transition-colors shadow-sm shrink-0"
            aria-label="ルームを作成"
          >
            +
          </button>
        </form>
      </div>

      {/* ルーム一覧 */}
      <main className="max-w-lg mx-auto px-4 py-4 space-y-3">
        {rooms.length === 0 ? (
          <div className="text-center py-20 text-gray-400">
            <div className="text-4xl mb-4">💬</div>
            <div className="text-sm leading-relaxed">
              まだルームがありません
              <br />
              上のフォームから作成してみましょう
            </div>
          </div>
        ) : (
          rooms.map((room) => (
            <div
              key={room.id}
              className="w-full bg-white rounded-2xl border border-gray-100 px-4 py-3.5 hover:border-blue-200 hover:shadow-sm transition-all"
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => router.push(`/chat/${room.id}`)}
                  className="flex-1 min-w-0 text-left"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm text-gray-900">{room.title}</span>
                    <span className="text-xs text-gray-400">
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
                  className="shrink-0 text-xs rounded-lg border border-red-200 px-2.5 py-1.5 text-red-500 hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label={`${room.title} を削除`}
                >
                  {deletingRoomId === room.id ? "削除中" : "削除"}
                </button>
              </div>
            </div>
          ))
        )}
      </main>
    </div>
  );
}
