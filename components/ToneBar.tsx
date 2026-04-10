"use client";

import { useState } from "react";
import { ConversationHealthSnapshot } from "@/lib/types";
import { getToneColor, getToneLabel, getMisalignmentLabel } from "@/lib/tone";

interface ToneBarProps {
  health: ConversationHealthSnapshot;
}

export function ToneBar({ health }: ToneBarProps) {
  const [expanded, setExpanded] = useState(false);
  const color = getToneColor(health.toneScore);
  const label = getToneLabel(health.toneScore);

  const selfRatio = Math.round(health.balanceScore);
  const balanceText =
    health.balanceScore >= 40 && health.balanceScore <= 60
      ? "バランス良好"
      : health.balanceScore < 40
        ? "あなたが多く話しています"
        : "相手が多く話しています";

  return (
    <div>
      {/* 細いバー */}
      <button
        className="w-full h-1 cursor-pointer focus:outline-none transition-all duration-700"
        style={{ backgroundColor: color }}
        onClick={() => setExpanded(!expanded)}
        aria-label="会話の状態を確認する"
      />

      {/* 展開パネル */}
      {expanded && (
        <div
          className="border-b px-4 py-3 text-sm animate-in slide-in-from-top-1 duration-200"
          style={{ backgroundColor: `${color}18`, borderColor: `${color}40` }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-medium text-gray-700">この会話の今の状態</span>
            <button
              onClick={() => setExpanded(false)}
              className="text-gray-400 hover:text-gray-600 text-xs"
            >
              閉じる
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="text-center">
              <div className="text-xs text-gray-500 mb-1">温度</div>
              <div
                className="text-base font-semibold"
                style={{ color: color }}
              >
                {health.toneScore}
              </div>
              <div className="text-xs text-gray-500">{label}</div>
            </div>

            <div className="text-center">
              <div className="text-xs text-gray-500 mb-1">誤解リスク</div>
              <div className="text-base font-semibold text-gray-700">
                {getMisalignmentLabel(health.misalignmentRisk)}
              </div>
            </div>

            <div className="text-center">
              <div className="text-xs text-gray-500 mb-1">バランス</div>
              <div className="text-xs text-gray-600">{balanceText}</div>
            </div>
          </div>

          {/* ミニグラフ */}
          {health.toneHistory.length > 1 && (
            <div className="mt-3">
              <div className="text-xs text-gray-400 mb-1">会話の流れ</div>
              <div className="flex items-end gap-0.5 h-8">
                {health.toneHistory.map((t, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-sm transition-all duration-300"
                    style={{
                      height: `${(t.score / 100) * 100}%`,
                      backgroundColor: getToneColor(t.score),
                      opacity: 0.8,
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          {health.toneScore < 50 && (
            <div
              className="mt-2 text-xs rounded-md px-2 py-1"
              style={{ backgroundColor: `${color}30`, color: "#92400e" }}
            >
              → 少し立ち止まって，相手の言葉を受け取り直してみませんか
            </div>
          )}
        </div>
      )}
    </div>
  );
}
