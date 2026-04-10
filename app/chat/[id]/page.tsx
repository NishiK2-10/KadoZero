"use client";

import { use, useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { UsernamePrompt } from "@/components/UsernamePrompt";

interface ServerMessage {
  id: string;
  roomId: string;
  senderName: string;
  content: string;
  originalContent: string;
  wasAiSuggested: boolean;
  sentAt: string;
}

interface ChatPageProps {
  params: Promise<{ id: string }>;
}

export default function ChatPage({ params }: ChatPageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { userName, setUserName, drafts, setDraft, clearDraft } = useAppStore();

  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<ServerMessage[]>([]);
  const [roomTitle, setRoomTitle] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [roomMissing, setRoomMissing] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const lastSentAtRef = useRef<string | undefined>(undefined);

  // 初期ロード
  useEffect(() => {
    const mountTimer = window.setTimeout(() => {
      setMounted(true);
      setInputValue(drafts[id] ?? "");
    }, 0);

    // roomタイトル取得
    fetch("/api/rooms").then(async (res) => {
      if (!res.ok) return;
      const rooms = await res.json();
      const room = rooms.find((r: { id: string; title: string }) => r.id === id);
      if (room) {
        setRoomTitle(room.title);
        return;
      }
      setRoomMissing(true);
      router.replace("/");
    });
    return () => window.clearTimeout(mountTimer);
  }, [id, router]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchMessages = useCallback(async () => {
    if (roomMissing) return;
    const url = lastSentAtRef.current
      ? `/api/rooms/${id}/messages?after=${encodeURIComponent(lastSentAtRef.current)}`
      : `/api/rooms/${id}/messages`;
    try {
      const res = await fetch(url);
      if (res.status === 404) {
        setRoomMissing(true);
        router.replace("/");
        return;
      }
      if (!res.ok) return;
      const newMsgs: ServerMessage[] = await res.json();
      if (newMsgs.length === 0) return;
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        const toAdd = newMsgs.filter((m) => !existing.has(m.id));
        if (toAdd.length === 0) return prev;
        const merged = [...prev, ...toAdd].sort(
          (a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime()
        );
        lastSentAtRef.current = merged[merged.length - 1].sentAt;
        return merged;
      });
    } catch {
      // ignore
    }
  }, [id, roomMissing, router]);

  // ポーリング
  useEffect(() => {
    if (!mounted) return;
    const immediateTimer = window.setTimeout(() => {
      void fetchMessages();
    }, 0);
    const interval = setInterval(fetchMessages, 2000);
    return () => {
      window.clearTimeout(immediateTimer);
      clearInterval(interval);
    };
  }, [mounted, fetchMessages]);

  // 自動スクロール
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const buildContext = useCallback(() => {
    return messages
      .slice(-6)
      .map((m) => `${m.senderName}：${m.content}`)
      .join("\n");
  }, [messages]);

  const handleSend = useCallback(async () => {
    const raw = inputValue.trim();
    if (!raw || isSending || !userName || roomMissing) return;

    setIsSending(true);
    setInputValue("");
    clearDraft(id);

    let finalContent = raw;
    let wasAiSuggested = false;

    // AI softening
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "soften", draft: raw, context: buildContext() }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.needs_change && data.softer && data.softer.trim()) {
          finalContent = data.softer.trim();
          wasAiSuggested = true;
        }
      }
    } catch {
      // fallback to original
    }

    // サーバーに保存
    try {
      const res = await fetch(`/api/rooms/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: userName,
          content: finalContent,
          originalContent: raw,
          wasAiSuggested,
        }),
      });
      if (res.status === 404) {
        setRoomMissing(true);
        router.replace("/");
        return;
      }
      // すぐ取得してUIを更新
      await fetchMessages();
    } catch {
      // ignore
    }

    setIsSending(false);
    textareaRef.current?.focus();
  }, [id, inputValue, isSending, userName, roomMissing, buildContext, clearDraft, fetchMessages, router]);

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen" style={{ backgroundColor: "#FAFAF9" }}>
      {!userName && <UsernamePrompt onConfirm={setUserName} />}

      {/* ヘッダー */}
      <header className="shrink-0 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => router.push("/")}
            className="text-gray-400 hover:text-gray-600 p-1 -ml-1"
          >
            ←
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-medium text-gray-900 text-sm">{roomTitle || id}</div>
            <div className="text-xs text-gray-400">送信時に AI が自動で調整します</div>
          </div>
        </div>
      </header>

      {/* メッセージ一覧 */}
      <main className="flex-1 overflow-y-auto px-4 py-4 max-w-lg mx-auto w-full">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-3">
            <div className="text-3xl">✦</div>
            <div className="text-sm text-center leading-relaxed">
              メッセージを書いて送信してみましょう
              <br />
              <span className="text-xs text-gray-300">AI が自動でやわらかく調整します</span>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isSelf = msg.senderName === userName;
            return (
              <div
                key={msg.id}
                className={`flex mb-3 ${isSelf ? "justify-end" : "justify-start"}`}
              >
                {!isSelf && (
                  <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600 shrink-0 mr-2 mt-1">
                    {msg.senderName.slice(0, 1)}
                  </div>
                )}
                <div className={`max-w-[75%] ${isSelf ? "items-end" : "items-start"} flex flex-col`}>
                  {!isSelf && (
                    <span className="text-xs text-gray-400 mb-1 ml-1">{msg.senderName}</span>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isSelf
                        ? "bg-blue-500 text-white rounded-br-sm"
                        : "bg-white text-gray-800 border border-gray-100 rounded-bl-sm"
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.wasAiSuggested && (
                    <span className="text-[10px] text-gray-300 mt-0.5 mr-1 self-end">✦ AI調整済み</span>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* 送信中のインジケータ */}
        {isSending && (
          <div className="flex justify-end mb-3">
            <div className="bg-blue-100 rounded-2xl rounded-br-sm px-4 py-2.5 flex items-center gap-2">
              <div className="w-3 h-3 rounded-full border-2 border-blue-400 border-t-transparent animate-spin" />
              <span className="text-xs text-blue-500">AI が調整中…</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </main>

      {/* 入力エリア */}
      <div className="shrink-0 bg-white border-t border-gray-100 max-w-lg mx-auto w-full">
        <div className="px-4 py-3 flex items-end gap-2">
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setDraft(id, e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={isSending}
            placeholder="メッセージを書く… (Shift+Enter で送信)"
            rows={1}
            className="flex-1 resize-none rounded-2xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:border-blue-300 transition-colors bg-gray-50 disabled:opacity-50"
            style={{ maxHeight: "120px", overflowY: "auto" }}
            onInput={(e) => {
              const el = e.currentTarget;
              el.style.height = "auto";
              el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
            }}
          />
          <button
            onClick={handleSend}
            disabled={!inputValue.trim() || isSending}
            className="w-10 h-10 rounded-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 flex items-center justify-center text-white transition-colors shrink-0"
          >
            {isSending ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
