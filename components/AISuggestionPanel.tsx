"use client";

import { useState } from "react";
import { DraftAnalysis, SuggestionMode } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface AISuggestionPanelProps {
  draft: string;
  intentCategory: string;
  conversationContext: string;
  coreGuardActive: boolean;
  onAdopt: (text: string) => void;
  onDismiss: () => void;
}

const MODE_LABELS: Record<SuggestionMode, string> = {
  neutral: "そのまま",
  softer: "やわらかく",
  coreGuard: "本音を守る",
};

const MODE_DESCRIPTIONS: Record<SuggestionMode, string> = {
  neutral: "表現を整えた候補",
  softer: "主旨を保ちながら受け取りやすく",
  coreGuard: "あなたの主張の核をそのままに",
};

export function AISuggestionPanel({
  draft,
  intentCategory,
  conversationContext,
  coreGuardActive,
  onAdopt,
  onDismiss,
}: AISuggestionPanelProps) {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<DraftAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<SuggestionMode>("neutral");
  const [started, setStarted] = useState(false);
  const [feedbackSent, setFeedbackSent] = useState(false);

  const runAnalysis = async () => {
    setLoading(true);
    setError(null);
    setStarted(true);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "analyze_draft",
          draft,
          intent: intentCategory,
          context: conversationContext,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        if (data.error === "ollama_unavailable") {
          setError("Ollama が起動していません。\n`ollama serve` を実行してください。");
        } else {
          setError("分析を取得できませんでした。");
        }
        return;
      }

      setAnalysis(data as DraftAnalysis);
      if (coreGuardActive) setSelectedMode("coreGuard");
    } catch {
      setError("通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  };

  const selectedText = analysis?.suggestions[selectedMode];

  if (!started) {
    return (
      <div className="border-t border-gray-100 px-4 py-3 bg-white">
        <button
          onClick={runAnalysis}
          className="w-full flex items-center justify-center gap-2 text-sm text-blue-500 hover:text-blue-600 py-1"
        >
          <span>✦</span>
          <span>AI に分析してもらう</span>
        </button>
      </div>
    );
  }

  return (
    <div className="border-t border-gray-100 bg-white animate-in slide-in-from-bottom-2 duration-200">
      {/* ヘッダー */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-50">
        <span className="text-xs font-medium text-gray-600">
          あなたの言葉の奥にあるもの
        </span>
        <button
          onClick={onDismiss}
          className="text-gray-300 hover:text-gray-500 text-xs"
        >
          ✕ 閉じる
        </button>
      </div>

      {loading && (
        <div className="px-4 py-4 space-y-3 animate-pulse">
          <div className="h-3 bg-gray-100 rounded w-2/3" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
          <div className="h-16 bg-gray-50 rounded-xl" />
        </div>
      )}

      {error && (
        <div className="px-4 py-4 text-sm text-gray-500 whitespace-pre-line">
          {error}
          <button
            onClick={runAnalysis}
            className="mt-2 block text-xs text-blue-500 underline"
          >
            再試行
          </button>
        </div>
      )}

      {analysis && !loading && (
        <div className="px-4 py-3 space-y-3">
          {/* 感情・ニーズ */}
          <div className="flex flex-wrap gap-2 items-start">
            <div>
              <span className="text-xs text-gray-400 mr-1">感情</span>
              {analysis.feelings.map((f, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="mr-1 text-xs bg-amber-50 text-amber-700 border-amber-200"
                >
                  {f}
                </Badge>
              ))}
            </div>
            <div>
              <span className="text-xs text-gray-400 mr-1">ニーズ</span>
              {analysis.needs.map((n, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="mr-1 text-xs bg-blue-50 text-blue-700 border-blue-200"
                >
                  {n}
                </Badge>
              ))}
            </div>
          </div>

          {/* リスク */}
          {analysis.riskLevel !== "low" && analysis.riskReason && (
            <div className="flex items-start gap-1.5 text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
              <span>⚠</span>
              <span>{analysis.riskReason}</span>
            </div>
          )}

          {/* 候補タブ */}
          <div>
            <div className="flex gap-1 mb-2">
              {(Object.keys(MODE_LABELS) as SuggestionMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setSelectedMode(mode)}
                  className={`flex-1 text-xs rounded-lg px-2 py-1.5 transition-all ${
                    selectedMode === mode
                      ? "bg-blue-500 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {MODE_LABELS[mode]}
                </button>
              ))}
            </div>

            <div className="text-xs text-gray-400 mb-1.5">
              {MODE_DESCRIPTIONS[selectedMode]}
            </div>

            {selectedMode === "coreGuard" && (
              <div className="text-xs text-green-600 bg-green-50 rounded-md px-2 py-1 mb-1.5">
                ✓ あなたの主張の核はこの候補でも保持されています
              </div>
            )}

            <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-800 leading-relaxed">
              {selectedText}
            </div>
          </div>

          {/* フィードバック */}
          {!feedbackSent && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">この提案は？</span>
              {["参考になった", "ちょっと違う"].map((label) => (
                <button
                  key={label}
                  onClick={() => setFeedbackSent(true)}
                  className="text-xs text-gray-400 hover:text-gray-600"
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* アクション */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 text-xs"
              onClick={onDismiss}
            >
              自分で書く
            </Button>
            <Button
              size="sm"
              className="flex-1 text-xs bg-blue-500 hover:bg-blue-600 text-white"
              onClick={() => selectedText && onAdopt(selectedText)}
              disabled={!selectedText}
            >
              採用する
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
