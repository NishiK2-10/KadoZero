"use client";

import { useState } from "react";
import { Message, Participant, ReframeResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { ReframePanel } from "./ReframePanel";

interface MessageBubbleProps {
  message: Message;
  participant: Participant;
  conversationContext: string;
  isSelf: boolean;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("ja-JP", { hour: "2-digit", minute: "2-digit" });
}

export function MessageBubble({
  message,
  participant,
  conversationContext,
  isSelf,
}: MessageBubbleProps) {
  const [showReframe, setShowReframe] = useState(false);
  const [reframeResult, setReframeResult] = useState<ReframeResult | null>(
    null
  );
  const [reframeLoading, setReframeLoading] = useState(false);
  const [reframeError, setReframeError] = useState(false);

  const handleReframe = async () => {
    if (reframeResult) {
      setShowReframe(true);
      return;
    }
    setShowReframe(true);
    setReframeLoading(true);
    setReframeError(false);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "reframe_received",
          message: message.content,
          context: conversationContext,
        }),
      });
      if (!res.ok) throw new Error("API error");
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setReframeResult(data as ReframeResult);
    } catch {
      setReframeError(true);
    } finally {
      setReframeLoading(false);
    }
  };

  return (
    <div className={`flex flex-col ${isSelf ? "items-end" : "items-start"} mb-3`}>
      {/* 送信者名（相手のみ） */}
      {!isSelf && (
        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium text-gray-600">
            {participant.avatarInitial}
          </div>
          <span className="text-xs text-gray-500">{participant.displayName}</span>
        </div>
      )}

      <div className={`flex items-end gap-1 ${isSelf ? "flex-row-reverse" : "flex-row"}`}>
        {/* バブル本体 */}
        <div
          className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isSelf
              ? "bg-blue-500 text-white rounded-br-sm"
              : "bg-white border border-gray-100 text-gray-800 rounded-bl-sm shadow-sm"
          }`}
        >
          {message.content}
          {message.wasAiSuggested && (
            <div
              className={`text-xs mt-1 ${isSelf ? "text-blue-200" : "text-gray-400"}`}
            >
              ✦ AI の提案を参考にしました
            </div>
          )}
        </div>

        {/* 時刻 */}
        <span className="text-xs text-gray-400 shrink-0">
          {formatTime(message.sentAt)}
        </span>
      </div>

      {/* 受け取り直しボタン（相手のメッセージのみ） */}
      {!isSelf && (
        <button
          onClick={handleReframe}
          className="mt-1 ml-8 text-xs text-gray-400 hover:text-blue-500 transition-colors"
        >
          受け取り直す →
        </button>
      )}

      {/* ふりかえり選択（自分のメッセージのみ） */}
      {isSelf && message.reflectionChoice && (
        <div className="mt-1 text-xs text-gray-400">
          {message.reflectionChoice === "good" && "✓ 言えてよかった"}
          {message.reflectionChoice === "too_much" && "少し言いすぎた"}
          {message.reflectionChoice === "not_enough" && "まだ言い足りない"}
        </div>
      )}

      {/* 受け取り直しパネル */}
      {showReframe && (
        <div className="mt-2 ml-8 w-full max-w-xs">
          <ReframePanel
            loading={reframeLoading}
            error={reframeError}
            result={reframeResult}
            onClose={() => setShowReframe(false)}
          />
        </div>
      )}
    </div>
  );
}
