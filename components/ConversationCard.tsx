"use client";

import { useRouter } from "next/navigation";
import { Conversation } from "@/lib/types";
import { getToneColor, getToneLabel } from "@/lib/tone";

interface ConversationCardProps {
  conversation: Conversation;
}

function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const hours = diff / (1000 * 60 * 60);
  const days = diff / (1000 * 60 * 60 * 24);

  if (hours < 1) return "今";
  if (hours < 24) return `${Math.floor(hours)}時間前`;
  if (days < 7) return `${Math.floor(days)}日前`;
  return new Date(iso).toLocaleDateString("ja-JP", { month: "short", day: "numeric" });
}

export function ConversationCard({ conversation }: ConversationCardProps) {
  const router = useRouter();
  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const other = conversation.participants.find((p) => p.role === "other");
  const toneColor = getToneColor(conversation.health.toneScore);

  return (
    <button
      className="w-full text-left bg-white rounded-2xl border border-gray-100 overflow-hidden hover:border-gray-200 hover:shadow-sm transition-all duration-150 active:scale-[0.99]"
      onClick={() => router.push(`/chat/${conversation.id}`)}
    >
      {/* トーンバー */}
      <div
        className="h-1 w-full transition-colors duration-700"
        style={{ backgroundColor: toneColor }}
      />

      <div className="px-4 py-3">
        <div className="flex items-start gap-3">
          {/* アバター */}
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium text-white shrink-0"
            style={{ backgroundColor: toneColor }}
          >
            {other?.avatarInitial ?? "?"}
          </div>

          <div className="flex-1 min-w-0">
            {/* 名前・時刻 */}
            <div className="flex items-center justify-between mb-0.5">
              <span className="font-medium text-gray-800 text-sm">
                {conversation.title}
              </span>
              <span className="text-xs text-gray-400 shrink-0 ml-2">
                {formatRelativeTime(conversation.lastMessageAt)}
              </span>
            </div>

            {/* 最後のメッセージ */}
            <div className="text-xs text-gray-500 truncate">
              {lastMessage?.content ?? "会話はまだありません"}
            </div>

            {/* 目的 & 温度 */}
            <div className="flex items-center gap-2 mt-1.5">
              {conversation.intent && (
                <span className="text-xs text-gray-400 bg-gray-50 rounded-full px-2 py-0.5">
                  {conversation.intent.category}
                </span>
              )}
              <span className="text-xs" style={{ color: toneColor }}>
                {getToneLabel(conversation.health.toneScore)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
